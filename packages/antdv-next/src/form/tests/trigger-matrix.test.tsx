import type { FormInstance } from '..'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { computed, defineComponent, KeepAlive, nextTick, onMounted, reactive, ref, shallowReactive, watch } from 'vue'
import Form, { FormItem, useForm, useFormInstance } from '..'
import Input from '../../input'
import Modal from '../../modal'
import Select from '../../select'
import { mount } from '/@tests/utils'

type Model = Record<string, any>
type Setter = (form: FormInstance, values: Model) => void

const setters: [string, Setter][] = [
  ['setFieldValue', (form, values) => Object.keys(values).forEach(name => form.setFieldValue(name, values[name]))],
  ['setFieldsValue', (form, values) => form.setFieldsValue(values)],
  ['setFields', (form, values) => form.setFields(Object.keys(values).map(name => ({ name, value: values[name] })))],
]

async function flush(ms = 50) {
  await nextTick()
  await vi.advanceTimersByTimeAsync(ms)
}

/** A control that emits any value: `emitValue(wrapper, name, value)` stands for the user */
const Control = defineComponent({
  props: { value: { type: null as any }, field: String },
  emits: ['update:value'],
  setup: (props, { emit }) => () => (
    <button class={`control-${props.field}`} onClick={(e: any) => emit('update:value', e.detail.value)}>{String(props.value)}</button>
  ),
})

function emitValue(wrapper: any, field: string, value: any) {
  wrapper.find(`.control-${field}`).element.dispatchEvent(new CustomEvent('click', { detail: { value } }))
}

const wrappers: { unmount: () => void }[] = []
function render(...args: Parameters<typeof mount>) {
  const wrapper = mount(...args)
  wrappers.push(wrapper)
  return wrapper
}

function createEvents() {
  return {
    onValuesChange: vi.fn(),
    onFieldsChange: vi.fn(),
    onValidate: vi.fn(),
    onFinish: vi.fn(),
    onFinishFailed: vi.fn(),
  }
}

function countEvents(events: ReturnType<typeof createEvents>) {
  return Object.values(events).map(listener => listener.mock.calls.length)
}

/** One Input per key of `initial`. A value is valid when it has at least three characters. */
function setup(initial: Model, { form: formProps = {}, item: itemProps = {}, input: inputProps = {}, rule = {} }: Record<'form' | 'item' | 'input' | 'rule', any> | any = {}) {
  const model = reactive<Model>(initial)
  const formRef = ref<FormInstance>()
  const validator = vi.fn(async (_: any, value: any) => {
    if (!value || value.length < 3)
      throw new Error(`BAD ${value}`)
  })
  const events = createEvents()
  const wrapper = render(() => (
    <Form ref={formRef} model={model} {...events} {...formProps}>
      {Object.keys(initial).map(name => (
        <FormItem key={name} name={name} rules={[{ validator, ...rule }]} {...itemProps}>
          <Input class={name} v-model:value={model[name]} {...inputProps} />
        </FormItem>
      ))}
    </Form>
  ))
  const type = (name: string, value: any) => wrapper.find(`input.${name}`).setValue(value)
  const validated = () => validator.mock.calls.map(([, value]) => value)
  return { model, form: formRef.value!, validator, validated, events, wrapper, type }
}

/** The messages that the user sees */
function shown(wrapper: any) {
  return wrapper.findAll('.ant-form-item-explain-error').map((node: any) => node.text())
}

beforeEach(() => {
  vi.useFakeTimers()
})

afterEach(() => {
  wrappers.splice(0).forEach(wrapper => wrapper.unmount())
  document.body.innerHTML = ''
  vi.useRealTimers()
})

type Context = ReturnType<typeof setup>
const actions: Record<string, (context: Context) => any> = {
  'user change': ({ type }) => type('a', 'n'),
  'focus': ({ wrapper }) => wrapper.find('input').trigger('focus'),
  'blur': ({ wrapper }) => wrapper.find('input').trigger('blur'),
  'setFieldValue': ({ form }) => form.setFieldValue('a', 'n'),
  'setFieldsValue': ({ form }) => form.setFieldsValue({ a: 'n' }),
  'setFields': ({ form }) => form.setFields([{ name: 'a', value: 'n' }]),
  'model write': ({ model }) => {
    model.a = 'n'
  },
  'validateFields': ({ form }) => form.validateFields().catch(() => {}),
  'submit': ({ form }) => form.submit(),
  'resetFields': ({ form }) => form.resetFields(),
  'clearValidate': ({ form }) => form.clearValidate(),
}

/** Every action starts with the value 'o' and its error, on a new form. The initial value is 'i'. */
async function runAction(action: string, options?: any) {
  const context = setup({ a: 'i' }, options)
  context.form.setFieldValue('a', 'o')
  await flush()
  await context.form.validateFields().catch(() => {})
  await flush()
  expect(context.form.getFieldError('a')).toEqual(['BAD o'])
  context.validator.mockClear()
  Object.values(context.events).forEach(listener => listener.mockClear())

  await actions[action]!(context)
  await flush()
  return context
}

describe('validateTrigger x action', () => {
  const form = (validateTrigger: any) => ({ form: { validateTrigger } })
  const item = (validateTrigger: any) => ({ item: { validateTrigger } })
  const rule = (validateTrigger: any) => ({ rule: { validateTrigger } })

  // Number of validator calls, in the order of `actions`
  it.each<[string, string, any]>([
    // user change
    // | focus
    // | | blur
    // | | |   setFieldValue
    // | | |   | setFieldsValue
    // | | |   | | setFields
    // | | |   | | |   model write
    // | | |   | | |   | validateFields
    // | | |   | | |   | | submit
    // | | |   | | |   | | |   resetFields
    // | | |   | | |   | | |   | clearValidate
    ['1 0 0   0 0 0   1 1 1   0 0', 'nothing', {}],
    ['1 0 0   0 0 0   1 1 1   0 0', 'Form change', form('change')],
    ['0 0 1   0 0 0   0 1 1   0 0', 'Form blur', form('blur')],
    ['0 1 0   0 0 0   0 1 1   0 0', 'Form focus', form('focus')],
    ['1 0 1   0 0 0   1 1 1   0 0', 'Form [change, blur]', form(['change', 'blur'])],
    ['0 0 0   0 0 0   0 1 1   0 0', 'Form false', form(false)],
    ['0 0 0   0 0 0   0 1 1   0 0', 'Form []', form([])],
    ['1 0 0   0 0 0   1 1 1   0 0', 'FormItem change', item('change')],
    ['0 0 1   0 0 0   0 1 1   0 0', 'FormItem blur', item('blur')],
    ['0 1 0   0 0 0   0 1 1   0 0', 'FormItem focus', item('focus')],
    ['1 1 1   0 0 0   1 1 1   0 0', 'FormItem all', item(['change', 'blur', 'focus'])],
    ['0 0 0   0 0 0   0 1 1   0 0', 'FormItem false', item(false)],
    ['1 0 0   0 0 0   1 1 1   0 0', 'rule change', rule('change')],
    ['0 0 1   0 0 0   0 1 1   0 0', 'rule blur', rule('blur')],
    ['0 1 0   0 0 0   0 1 1   0 0', 'rule focus', rule('focus')],
    ['1 0 1   0 0 0   1 1 1   0 0', 'rule [change, blur]', rule(['change', 'blur'])],
    ['0 0 0   0 0 0   0 1 1   0 0', 'rule false', rule(false)],
    ['1 0 0   0 0 0   1 1 1   0 0', 'Form blur, FormItem change', { ...form('blur'), ...item('change') }],
    ['0 0 1   0 0 0   0 1 1   0 0', 'Form change, FormItem blur', { ...form('change'), ...item('blur') }],
    ['1 0 0   0 0 0   1 1 1   0 0', 'Form false, FormItem change', { ...form(false), ...item('change') }],
    ['0 0 0   0 0 0   0 1 1   0 0', 'Form change, FormItem false', { ...form('change'), ...item(false) }],
    ['0 0 0   0 0 0   0 1 1   0 0', 'Form false, rule change', { ...form(false), ...rule('change') }],
    ['0 0 0   0 0 0   0 1 1   0 0', 'FormItem false, rule change', { ...item(false), ...rule('change') }],
    ['0 0 1   0 0 0   0 1 1   0 0', 'FormItem blur, rule blur', { ...item('blur'), ...rule('blur') }],
  ])('%s: %s', async (counts, _, options) => {
    const names = Object.keys(actions)
    const calls: number[] = []
    for (const name of names)
      calls.push((await runAction(name, options)).validator.mock.calls.length)
    // With names, so that a failure tells the action
    const expected = counts.split(/ +/).map(Number)
    expect(names.map((name, index) => `${name}: ${calls[index]}`)).toEqual(names.map((name, index) => `${name}: ${expected[index]}`))
  })

  // 'o' is the value before the action, 'n' the one after it, 'i' the initial one
  describe.each<[string, any, Record<string, string[]>]>([
    ['change', 'change', { 'user change': ['BAD n'], 'model write': ['BAD n'] }],
    // Like antd: the old error stays until the next blur
    ['blur', 'blur', { 'user change': ['BAD o'], 'model write': ['BAD o'] }],
    ['false', false, { 'user change': ['BAD o'], 'model write': ['BAD o'] }],
  ])('error, value and touched with the trigger %s', (_, trigger, changeErrors) => {
    it.each<[string, string[] | undefined, string, boolean]>([
      ['user change', undefined, 'n', true],
      ['focus', ['BAD o'], 'o', true],
      ['blur', ['BAD o'], 'o', true],
      ['setFieldValue', [], 'n', true],
      ['setFieldsValue', [], 'n', true],
      ['setFields', [], 'n', true],
      ['model write', undefined, 'n', true],
      ['validateFields', ['BAD o'], 'o', true],
      ['submit', ['BAD o'], 'o', true],
      ['resetFields', [], 'i', false],
      ['clearValidate', [], 'o', true],
    ])('%s', async (action, errors, value, touched) => {
      const { form, model, wrapper } = await runAction(action, item(trigger))
      const expected = errors ?? changeErrors[action]
      expect(form.getFieldError('a')).toEqual(expected)
      expect(wrapper.find('.ant-form-item').classes().includes('ant-form-item-has-error')).toBe(expected!.length > 0)
      expect(wrapper.find('input').attributes('aria-invalid')).toBe(expected!.length ? 'true' : undefined)
      expect(model.a).toBe(value)
      expect(wrapper.find('input').element.value).toBe(value)
      expect(form.isFieldTouched('a')).toBe(touched)
      expect(form.isFieldValidating('a')).toBe(false)
    })
  })

  // valuesChange, fieldsChange, validate, finish, finishFailed
  describe.each<[string, any, Record<string, number[]>]>([
    ['trigger change', {}, {
      'user change': [1, 2, 1, 0, 0],
      'focus': [0, 0, 0, 0, 0],
      'blur': [0, 0, 0, 0, 0],
      'setFieldValue': [1, 2, 0, 0, 0],
      'setFieldsValue': [1, 2, 0, 0, 0],
      'setFields': [1, 2, 0, 0, 0],
      'model write': [1, 2, 1, 0, 0],
      'validateFields': [0, 1, 1, 0, 0],
      'submit': [0, 1, 1, 0, 1],
      'resetFields': [0, 0, 0, 0, 0],
      'clearValidate': [0, 0, 0, 0, 0],
    }],
    ['trigger blur', form('blur'), {
      'user change': [1, 1, 0, 0, 0],
      'focus': [0, 0, 0, 0, 0],
      'blur': [0, 1, 1, 0, 0],
      'setFieldValue': [1, 2, 0, 0, 0],
      'setFieldsValue': [1, 2, 0, 0, 0],
      'setFields': [1, 2, 0, 0, 0],
      'model write': [1, 1, 0, 0, 0],
      'validateFields': [0, 1, 1, 0, 0],
      'submit': [0, 1, 1, 0, 1],
      'resetFields': [0, 0, 0, 0, 0],
      'clearValidate': [0, 0, 0, 0, 0],
    }],
    ['trigger false', form(false), {
      'user change': [1, 1, 0, 0, 0],
      'focus': [0, 0, 0, 0, 0],
      'blur': [0, 0, 0, 0, 0],
      'setFieldValue': [1, 2, 0, 0, 0],
      'setFieldsValue': [1, 2, 0, 0, 0],
      'setFields': [1, 2, 0, 0, 0],
      'model write': [1, 1, 0, 0, 0],
      'validateFields': [0, 1, 1, 0, 0],
      'submit': [0, 1, 1, 0, 1],
      'resetFields': [0, 0, 0, 0, 0],
      'clearValidate': [0, 0, 0, 0, 0],
    }],
  ])('number of events: %s', (_, options, expected) => {
    it.each(Object.keys(actions))('%s', async (action) => {
      const { events } = await runAction(action, options)
      expect(countEvents(events)).toEqual(expected[action])
    })
  })

  it.each<[string, number[]]>([
    ['user change', [1, 1, 0, 0, 0]],
    ['blur', [0, 0, 0, 0, 0]],
    ['setFieldValue', [1, 2, 0, 0, 0]],
    ['setFieldsValue', [1, 2, 0, 0, 0]],
    ['setFields', [1, 2, 0, 0, 0]],
    ['model write', [1, 1, 0, 0, 0]],
    ['validateFields', [0, 0, 0, 0, 0]],
    ['submit', [0, 0, 0, 1, 0]],
    ['resetFields', [0, 0, 0, 0, 0]],
  ])('number of events without rules: %s', async (action, expected) => {
    const context = setup({ a: 'i' }, { item: { rules: undefined } })
    context.form.setFieldValue('a', 'o')
    await flush()
    Object.values(context.events).forEach(listener => listener.mockClear())
    await actions[action]!(context)
    await flush()
    expect(countEvents(context.events)).toEqual(expected)
  })

  it('reports what changed', async () => {
    const { events, form, type } = setup({ a: '', b: '' })
    await type('a', 'n')
    await flush()
    expect(events.onValuesChange.mock.calls).toEqual([[{ a: 'n' }, { a: 'n', b: '' }]])
    expect(events.onValidate.mock.calls).toEqual([[['a'], false, ['BAD n']]])
    expect(events.onFieldsChange.mock.calls.map(([changed]) => changed.map((field: any) => [field.name, field.value, field.errors])))
      .toEqual([[[['a'], 'n', []]], [[['a'], 'n', ['BAD n']]]])

    events.onFieldsChange.mockClear()
    form.setFieldsValue({ a: 'nnn' })
    await flush()
    expect(events.onValuesChange.mock.lastCall).toEqual([{ a: 'nnn' }, { a: 'nnn', b: '' }])
    // The listener that shows errors from `fieldsChange` has to see that they are gone
    expect(events.onFieldsChange.mock.lastCall![0]).toMatchObject([{ name: ['a'], value: 'nnn', errors: [], touched: true }])
    expect(events.onValidate).toHaveBeenCalledTimes(1)

    form.submit()
    await flush()
    expect(events.onFinishFailed.mock.lastCall![0]).toMatchObject({ values: { a: 'nnn', b: '' }, errorFields: [{ name: ['b'], errors: ['BAD '] }] })
    form.setFieldsValue({ b: 'nnn' })
    form.submit()
    await flush()
    expect(events.onFinish.mock.calls).toEqual([[{ a: 'nnn', b: 'nnn' }]])
  })

  it('follows a trigger that changes later', async () => {
    const itemProps = reactive<any>({ validateTrigger: 'blur' })
    const { form, type, validated } = setup({ a: '' }, { item: itemProps })
    await type('a', '1')
    await flush()
    expect(validated()).toEqual([])
    itemProps.validateTrigger = 'change'
    form.setFieldValue('a', '2')
    await flush()
    expect(validated()).toEqual([])
    await type('a', '3')
    await flush()
    expect(validated()).toEqual(['3'])
  })

  it('runs only the rules of the trigger, and all rules by validateFields', async () => {
    const calls: string[] = []
    const rule = (name: string, validateTrigger?: any) => ({ validateTrigger, validator: async () => void calls.push(name) })
    const { form, type, wrapper } = setup({ a: '' }, {
      item: { rules: [rule('default'), rule('change', 'change'), rule('blur', 'blur'), rule('focus', 'focus'), rule('both', ['change', 'blur']), rule('none', false)] },
    })
    const run = async (action: () => any) => {
      calls.length = 0
      await action()
      await flush()
      return calls.join()
    }
    expect(await run(() => type('a', 'x'))).toBe('default,change,both')
    expect(await run(() => wrapper.find('input').trigger('blur'))).toBe('blur,both')
    expect(await run(() => wrapper.find('input').trigger('focus'))).toBe('focus')
    expect(await run(() => form.setFieldValue('a', 'y'))).toBe('')
    expect(await run(() => form.validateFields())).toBe('default,change,blur,focus,both,none')
  })
})

describe.each(setters)('rule options: %s', (_, setValues) => {
  describe.each<[string, any, number[], string[]]>([
    ['false', false, [1, 1, 1], ['SLOW', 'FAST']],
    ['true', true, [1, 1, 0], ['SLOW']],
    ['parallel', 'parallel', [1, 1, 1], ['FAST']],
  ])('validateFirst %s', (_, validateFirst, calls, errors) => {
    const pass = (ms: number) => vi.fn(() => new Promise<void>(resolve => setTimeout(resolve, ms)))
    const fail = (message: string, ms: number) => vi.fn(() => new Promise<void>((_, reject) => {
      setTimeout(() => reject(new Error(message)), ms)
    }))

    it('runs nothing for the setter and the same for a user change and validateFields', async () => {
      const validators = [vi.fn(async () => {}), fail('SLOW', 20), fail('FAST', 10)]
      const { form, type, events } = setup({ a: '' }, { item: { validateFirst, rules: validators.map(validator => ({ validator })) } })
      const counts = () => validators.map(validator => validator.mock.calls.length)

      setValues(form, { a: 'x' })
      await flush()
      expect(counts()).toEqual([0, 0, 0])

      await type('a', 'y')
      await flush()
      expect(counts()).toEqual(calls)
      expect(form.getFieldError('a')).toEqual(errors)

      setValues(form, { a: 'z' })
      await flush()
      expect(counts()).toEqual(calls)
      expect(form.getFieldError('a')).toEqual([])

      form.validateFields().catch(() => {})
      await flush()
      expect(counts()).toEqual(calls.map(count => count * 2))
      expect(form.getFieldError('a')).toEqual(errors)
      expect(events.onValidate).toHaveBeenCalledTimes(2)
    })

    it('drops the run when the setter comes between two rules', async () => {
      const validators = [pass(10), fail('SECOND', 20)]
      const { form, type, events } = setup({ a: '' }, { item: { validateFirst, rules: validators.map(validator => ({ validator })) } })
      const counts = () => validators.map(validator => validator.mock.calls.length)
      await type('a', 'y')
      await vi.advanceTimersByTimeAsync(5)
      expect(counts()).toEqual([1, validateFirst === true ? 0 : 1])
      // The first rule has passed after 10 ms, the second one has not answered yet
      await vi.advanceTimersByTimeAsync(10)
      expect(counts()).toEqual([1, 1])
      expect(form.isFieldValidating('a')).toBe(true)
      setValues(form, { a: 'z' })
      await flush()
      expect(counts()).toEqual([1, 1])
      expect(form.isFieldValidating('a')).toBe(false)
      expect(form.getFieldError('a')).toEqual([])
      expect(events.onValidate).not.toHaveBeenCalled()
    })
  })

  it('drops errors and warnings of warningOnly rules together', async () => {
    const { form, type, wrapper, events } = setup({ a: '' }, {
      item: { rules: [
        { warningOnly: true, min: 5, message: 'SHORT' },
        { pattern: /^(?!bad)/, message: 'BAD' },
      ] },
    })
    await type('a', 'bad')
    await flush()
    expect([form.getFieldError('a'), form.getFieldWarning('a')]).toEqual([['BAD'], ['SHORT']])

    setValues(form, { a: 'xy' })
    await flush()
    expect([form.getFieldError('a'), form.getFieldWarning('a')]).toEqual([[], []])
    expect(wrapper.find('.ant-form-item-has-warning').exists()).toBe(false)

    // Only a warning: the form can be sent
    form.submit()
    await flush()
    expect([form.getFieldError('a'), form.getFieldWarning('a')]).toEqual([[], ['SHORT']])
    expect(events.onFinish.mock.calls).toEqual([[{ a: 'xy' }]])

    setValues(form, { a: 'xyz' })
    await flush()
    expect(form.getFieldWarning('a')).toEqual([])
  })

  it('shows the error of an empty required field only after submit', async () => {
    const { form, wrapper } = setup({ a: 'x' }, { item: { label: 'A', rules: [{ required: true, message: 'REQUIRED' }] } })
    setValues(form, { a: '' })
    await flush()
    expect(wrapper.find('label').classes()).toContain('ant-form-item-required')
    expect(wrapper.find('input').attributes('aria-required')).toBe('true')
    expect(shown(wrapper)).toEqual([])
    form.submit()
    await flush()
    expect(shown(wrapper)).toEqual(['REQUIRED'])
    setValues(form, { a: 'y' })
    await flush()
    expect(form.getFieldError('a')).toEqual([])
    expect(wrapper.find('label').classes()).toContain('ant-form-item-required')
  })

  it('updates the required mark of a rule that reads the field, without validating', async () => {
    const validator = vi.fn(async () => {})
    const model = reactive({ type: 'person', company: '' })
    const formRef = ref<FormInstance>()
    const wrapper = render(() => (
      <Form ref={formRef} model={model}>
        <FormItem name="type"><Input v-model:value={model.type} /></FormItem>
        <FormItem
          name="company"
          label="Company"
          rules={[({ getFieldValue }: any) => ({ required: getFieldValue('type') === 'company', message: 'REQUIRED' }), { validator }]}
        >
          <Input v-model:value={model.company} />
        </FormItem>
      </Form>
    ))
    const isMarked = () => wrapper.find('label').classes().includes('ant-form-item-required')
    expect(isMarked()).toBe(false)
    await formRef.value!.validateFields()
    validator.mockClear()

    setValues(formRef.value!, { type: 'company' })
    await flush()
    expect(isMarked()).toBe(true)
    expect(validator).not.toHaveBeenCalled()
    expect(formRef.value!.getFieldError('company')).toEqual([])
    await expect(formRef.value!.validateFields()).rejects.toMatchObject({ errorFields: [{ name: ['company'], errors: ['REQUIRED'] }] })

    setValues(formRef.value!, { type: 'person' })
    await flush()
    expect(isMarked()).toBe(false)
    // As in antd without `dependencies`: only its own value drops the error
    expect(formRef.value!.getFieldError('company')).toEqual(['REQUIRED'])
    await expect(formRef.value!.validateFields()).resolves.toEqual({ type: 'person', company: '' })
  })

  describe('async rules', () => {
    /** The value tells the time and the result: '20 bad' */
    const rules = [{
      validator: (_: any, value: string) => new Promise<void>((resolve, reject) => {
        setTimeout(() => value.endsWith('bad') ? reject(new Error(value)) : resolve(), Number.parseInt(value))
      }),
    }]

    it.each<[string, string, string, string, string[]]>([
      ['the old answer is late and bad', '40 bad', '1 set', '10 ok', []],
      ['the old answer is late and good', '40 ok', '1 set', '10 bad', ['10 bad']],
      ['the old answer comes first', '10 bad', '1 set', '40 ok', []],
      ['the old answer comes first, the new one is bad', '10 ok', '1 set', '40 bad', ['40 bad']],
      ['the set value would be bad', '10 ok', '1 bad', '20 ok', []],
    ])('%s', async (_, first, set, second, errors) => {
      const { form, type, events } = setup({ a: '' }, { item: { rules } })
      await type('a', first)
      await vi.advanceTimersByTimeAsync(2)
      setValues(form, { a: set })
      await vi.advanceTimersByTimeAsync(2)
      expect(form.isFieldValidating('a')).toBe(false)
      await type('a', second)
      expect(form.isFieldValidating('a')).toBe(true)
      await flush(100)
      expect(form.getFieldError('a')).toEqual(errors)
      expect(form.isFieldValidating('a')).toBe(false)
      expect(events.onValidate.mock.calls).toEqual([[['a'], !errors.length, errors.length ? errors : null]])
    })

    it('a setter during submit: the result belongs to the old value, and nothing is shown', async () => {
      const { form, events } = setup({ a: '20 bad' }, { item: { rules } })
      form.submit()
      await vi.advanceTimersByTimeAsync(5)
      setValues(form, { a: '1 bad' })
      await flush(100)
      expect(events.onFinish).not.toHaveBeenCalled()
      expect(events.onFinishFailed).toHaveBeenCalledTimes(1)
      expect(events.onFinishFailed.mock.lastCall![0]).toMatchObject({ values: { a: '1 bad' }, errorFields: [{ name: ['a'], errors: ['20 bad'] }] })
      expect(form.getFieldError('a')).toEqual([])
    })
  })

  describe('validateDebounce', () => {
    it.each<[string, (context: Context) => Promise<any>, string[]]>([
      ['user, setter, user', async ({ type, form }) => {
        await type('a', '1')
        await vi.advanceTimersByTimeAsync(10)
        setValues(form, { a: '2' })
        await vi.advanceTimersByTimeAsync(10)
        await type('a', '3')
      }, ['3']],
      ['setter, user', async ({ type, form }) => {
        setValues(form, { a: '1' })
        await type('a', '2')
      }, ['2']],
      ['user, user, setter', async ({ type, form }) => {
        await type('a', '1')
        await type('a', '2')
        setValues(form, { a: '3' })
      }, []],
      ['user, setter back to the old value', async ({ type, form }) => {
        await type('a', '1')
        setValues(form, { a: '' })
      }, []],
      ['blur, setter', async ({ wrapper, form }) => {
        await wrapper.find('input').trigger('blur')
        setValues(form, { a: '1' })
      }, []],
      ['setter, blur', async ({ wrapper, form }) => {
        setValues(form, { a: '1' })
        await wrapper.find('input').trigger('blur')
      }, ['1']],
      ['user, validateFields, setter', async ({ type, form }) => {
        await type('a', '1')
        form.validateFields().catch(() => {})
        setValues(form, { a: '2' })
      }, ['1']],
    ])('%s', async (_, run, expected) => {
      const context = setup({ a: '' }, { item: { validateDebounce: 30, validateTrigger: ['change', 'blur'] } })
      await run(context)
      await flush(100)
      expect(context.validated()).toEqual(expected)
      expect(context.form.isFieldValidating('a')).toBe(false)
    })
  })
})

describe.each(setters)('fields that depend on each other: %s', (setterName, setValues) => {
  describe('password and confirm, validated by a watcher', () => {
    function setupPassword(flushMode: 'pre' | 'post' | 'sync') {
      const confirmValidator = vi.fn()
      const passwordValidator = vi.fn(async () => {})
      const model = reactive({ password: 'abc', confirm: 'abc' })
      const formRef = ref<FormInstance>()
      const wrapper = render(defineComponent(() => {
        watch(() => model.password, () => {
          formRef.value!.validateFields(['confirm']).catch(() => {})
        }, { flush: flushMode })
        return () => (
          <Form ref={formRef} model={model}>
            <FormItem name="password" rules={[{ validator: passwordValidator }]}><Input class="password" v-model:value={model.password} /></FormItem>
            <FormItem
              name="confirm"
              rules={[({ getFieldValue }: any) => ({
                validator: async (_: any, value: string) => {
                  confirmValidator(value)
                  if (value !== getFieldValue('password'))
                    throw new Error('DIFFERENT')
                },
              })]}
            >
              <Input class="confirm" v-model:value={model.confirm} />
            </FormItem>
          </Form>
        )
      }))
      return { form: formRef.value!, wrapper, passwordValidator, confirmValidator }
    }

    describe.each(['pre', 'post', 'sync'] as const)('flush %s', (flushMode) => {
      it('user changes the password', async () => {
        const { form, wrapper, passwordValidator, confirmValidator } = setupPassword(flushMode)
        await wrapper.find('.password').setValue('abcd')
        await flush()
        expect(passwordValidator).toHaveBeenCalledTimes(1)
        expect(confirmValidator.mock.calls).toEqual([['abc']])
        expect(form.getFieldError('confirm')).toEqual(['DIFFERENT'])
        await wrapper.find('.confirm').setValue('abcd')
        await flush()
        expect(form.getFieldError('confirm')).toEqual([])
      })

      it('the setter changes the password', async () => {
        const { form, passwordValidator, confirmValidator } = setupPassword(flushMode)
        setValues(form, { password: 'abcd' })
        await flush()
        // What the code asks for runs, but nothing else
        expect(passwordValidator).not.toHaveBeenCalled()
        expect(confirmValidator.mock.calls).toEqual([['abc']])
        expect(form.getFieldError('confirm')).toEqual(['DIFFERENT'])
        setValues(form, { confirm: 'abcd' })
        await flush()
        expect(confirmValidator).toHaveBeenCalledTimes(1)
        expect(form.getFieldError('confirm')).toEqual([])
      })
    })

    it.each<[string, string[]]>([['same', []], ['other', ['DIFFERENT']]])('the setter changes both, confirm: %s', async (confirm, errors) => {
      const { form, confirmValidator } = setupPassword('pre')
      setValues(form, { password: 'same', confirm })
      await flush()
      expect(confirmValidator.mock.calls).toEqual([[confirm]])
      expect(form.getFieldError('confirm')).toEqual(errors)
    })
  })

  describe('province and city', () => {
    function setupCity(clearCity: 'change' | 'watch') {
      const model = reactive<any>({ province: 'zj', city: 'hz' })
      const formRef = ref<FormInstance>()
      const events = createEvents()
      const wrapper = render(defineComponent(() => {
        const clear = () => setValues(formRef.value!, { city: undefined })
        watch(() => model.province, () => clearCity === 'watch' && clear())
        return () => (
          <Form ref={formRef} model={model} {...events}>
            <FormItem name="province" rules={[{ required: true, message: 'PROVINCE' }]}>
              <Select
                open
                class="province"
                v-model:value={model.province}
                options={[{ value: 'zj' }, { value: 'js' }]}
                onChange={() => clearCity === 'change' && clear()}
              />
            </FormItem>
            <FormItem name="city" rules={[{ required: true, message: 'CITY' }]}>
              <Select v-model:value={model.city} options={[{ value: 'hz' }, { value: 'nj' }]} />
            </FormItem>
          </Form>
        )
      }), { attachTo: document.body })
      const chooseProvince = async () => {
        document.querySelectorAll<HTMLElement>('.ant-select-item-option')[1]!.click()
        await flush()
      }
      return { form: formRef.value!, model, wrapper, events, chooseProvince }
    }

    it.each(['change', 'watch'] as const)('the city is cleared without an error: %s', async (clearCity) => {
      const { form, model, wrapper, events, chooseProvince } = setupCity(clearCity)
      await flush()
      await chooseProvince()
      expect(model).toEqual({ province: 'js', city: undefined })
      expect(shown(wrapper)).toEqual([])
      expect(events.onValidate.mock.calls).toEqual([[['province'], true, null]])
      // As entries, since `toEqual` takes `{ city: undefined }` for `{}`. `setFieldValue` reports at once,
      // so before the province, the other setters after it.
      const changes = events.onValuesChange.mock.calls.map(([changed]) => Object.entries(changed))
      const expected = [[['province', 'js']], [['city', undefined]]]
      expect(changes).toEqual(setterName === 'setFieldValue' ? expected.reverse() : expected)

      form.submit()
      await flush()
      expect(form.getFieldsError()).toEqual([
        { name: ['province'], errors: [], warnings: [] },
        { name: ['city'], errors: ['CITY'], warnings: [] },
      ])
      expect(events.onFinishFailed).toHaveBeenCalledTimes(1)
    })

    it('the old error of the city goes away, too', async () => {
      const { form, model, chooseProvince } = setupCity('change')
      model.city = undefined
      await flush()
      expect(form.getFieldError('city')).toEqual(['CITY'])
      model.city = 'old'
      form.setFields([{ name: 'city', errors: ['UNKNOWN CITY'] }])
      await flush()
      expect(form.getFieldError('city')).toEqual(['UNKNOWN CITY'])
      await chooseProvince()
      expect(form.getFieldError('city')).toEqual([])
    })
  })
})

describe.each(setters)('where the setter is called: %s', (_, setValues) => {
  /** The user changes `a`, then code sets `b` from it */
  it.each<[string, (set: () => void, context: Context) => void]>([
    ['valuesChange', (set, { events }) => events.onValuesChange.mockImplementation(changed => 'a' in changed && set())],
    // `setFieldsValue` and `setFields` report all fields as changed, so only the value can end the recursion
    ['fieldsChange', (set, { events, model }) => events.onFieldsChange.mockImplementation(() => model.a && !model.b && set())],
    ['validate', (set, { events }) => events.onValidate.mockImplementation(([name]) => name === 'a' && set())],
    ['validator', (set, { validator }) => validator.mockImplementation(async () => set())],
    ['watch, flush pre', (set, { model }) => watch(() => model.a, set)],
    ['watch, flush post', (set, { model }) => watch(() => model.a, set, { flush: 'post' })],
    ['watch, flush sync', (set, { model }) => watch(() => model.a, set, { flush: 'sync' })],
    ['nextTick', (set, { model }) => watch(() => model.a, () => nextTick(set))],
    ['a request', (set, { model }) => watch(() => model.a, () => setTimeout(set, 20))],
  ])('%s: validates the changed field once and the set one never', async (_, connect) => {
    const context = setup({ a: '', b: '' })
    const { form, model, validator, events, type } = context
    connect(() => setValues(form, { b: `${model.a}!` }), context)
    await type('a', 'x')
    await flush()
    expect(model).toEqual({ a: 'x', b: 'x!' })
    expect(validator.mock.calls.map(([rule, value]) => [rule.field, value])).toEqual([['a', 'x']])
    expect(form.getFieldError('b')).toEqual([])
    const valuesOfB = events.onValuesChange.mock.calls.filter(([changed]) => 'b' in changed)
    expect(valuesOfB).toEqual([[{ b: 'x!' }, { a: 'x', b: 'x!' }]])
    expect(events.onValuesChange.mock.calls.filter(([changed]) => 'a' in changed)).toHaveLength(1)
  })

  it.each(['finish', 'finishFailed'] as const)('%s: a form that is emptied after it was sent shows no error', async (event) => {
    const { form, model, validated, events, wrapper } = setup({ a: event === 'finish' ? 'aaa' : 'a' })
    events[event === 'finish' ? 'onFinish' : 'onFinishFailed'].mockImplementation(() => setValues(form, { a: '' }))
    await wrapper.find('form').trigger('submit')
    await flush()
    expect(model.a).toBe('')
    expect(validated()).toEqual([event === 'finish' ? 'aaa' : 'a'])
    expect(form.getFieldError('a')).toEqual([])
    expect(countEvents(events).slice(2)).toEqual([1, ...(event === 'finish' ? [1, 0] : [0, 1])])
  })

  it('errors of the server given in finish stay until the value changes', async () => {
    const { form, events, wrapper } = setup({ a: 'aaa' })
    events.onFinish.mockImplementation(() => form.setFields([{ name: 'a', errors: ['TAKEN'] }]))
    form.submit()
    await flush()
    expect(shown(wrapper)).toEqual(['TAKEN'])
    setValues(form, { a: 'a' })
    await flush()
    expect(form.getFieldError('a')).toEqual([])
  })

  it.each(['the parent', 'a child of the form'])('onMounted of %s', async (place) => {
    const validator = vi.fn(() => Promise.reject(new Error('BAD')))
    const model = reactive({ a: '' })
    const formRef = ref<FormInstance>()
    const events = createEvents()
    const Child = defineComponent(() => {
      const form = useFormInstance()
      onMounted(() => place !== 'the parent' && setValues(form, { a: 'x' }))
      return () => <i />
    })
    const wrapper = render(defineComponent(() => {
      onMounted(() => place === 'the parent' && setValues(formRef.value!, { a: 'x' }))
      return () => (
        <Form ref={formRef} model={model} {...events}>
          <FormItem name="a" rules={[{ validator }]}><Input v-model:value={model.a} /></FormItem>
          <Child />
        </Form>
      )
    }))
    await flush()
    expect(wrapper.find('input').element.value).toBe('x')
    expect(validator).not.toHaveBeenCalled()
    expect(events.onValuesChange).toHaveBeenCalledTimes(1)

    await wrapper.find('input').setValue('y')
    await flush()
    expect(validator).toHaveBeenCalledTimes(1)
  })

  it('setup of the control, for a default value', async () => {
    const validator = vi.fn(() => Promise.reject(new Error('BAD')))
    const model = reactive<any>({ a: undefined })
    const formRef = ref<FormInstance>()
    const DefaultControl = defineComponent({
      props: ['value'],
      setup(props) {
        const form = useFormInstance()
        if (props.value === undefined)
          setValues(form, { a: 'default' })
        return () => <i>{props.value}</i>
      },
    })
    const wrapper = render(() => (
      <Form ref={formRef} model={model}>
        <FormItem name="a" rules={[{ validator }]}><DefaultControl value={model.a} /></FormItem>
      </Form>
    ))
    await flush()
    expect(wrapper.find('i').text()).toBe('default')
    expect(validator).not.toHaveBeenCalled()
  })

  it('focus of the control is not a change by the user', async () => {
    const { form, model, validated, wrapper } = setup({ a: '' }, { input: { onFocus: () => setValues(form, { a: 'x' }) } })
    await wrapper.find('input').trigger('focus')
    await flush()
    expect(model.a).toBe('x')
    expect(validated()).toEqual([])
  })

  it('after the form is gone', async () => {
    const { form, model, validated, events, wrapper } = setup({ a: '' })
    setTimeout(() => setValues(form, { a: 'x' }), 20)
    wrapper.unmount()
    wrappers.length = 0
    await flush()
    expect(model.a).toBe('x')
    expect(validated()).toEqual([])
    expect(events.onValuesChange).not.toHaveBeenCalled()
  })
})

describe('several calls in one tick', () => {
  const [byField, byValues, byFields] = setters.map(([, setValues]) => setValues) as [Setter, Setter, Setter]

  it.each<[string, (context: Context) => any, Model, string[], Record<string, string[]>]>([
    ['all setters, other fields', ({ form }) => {
      byField(form, { a: '1' })
      byValues(form, { b: '2' })
      byFields(form, { c: '3' })
    }, { a: '1', b: '2', c: '3' }, [], {}],
    ['all setters, the same field', ({ form }) => {
      byField(form, { a: '1' })
      byValues(form, { a: '2' })
      byFields(form, { a: '3' })
    }, { a: '3', b: '', c: '' }, [], {}],
    ['a setter, then validateFields', ({ form }) => {
      byValues(form, { a: '1' })
      form.validateFields(['a']).catch(() => {})
    }, { a: '1', b: '', c: '' }, ['1'], { a: ['BAD 1'] }],
    ['validateFields, then a setter', ({ form }) => {
      form.validateFields(['a']).catch(() => {})
      byValues(form, { a: '1' })
    }, { a: '1', b: '', c: '' }, [''], {}],
    ['validateFields, a setter, validateFields', ({ form }) => {
      form.validateFields(['a']).catch(() => {})
      byField(form, { a: '1' })
      form.validateFields(['a']).catch(() => {})
    }, { a: '1', b: '', c: '' }, ['', '1'], { a: ['BAD 1'] }],
    ['a setter, validateFields, a setter', ({ form }) => {
      byField(form, { a: '1' })
      form.validateFields(['a']).catch(() => {})
      byFields(form, { a: '2' })
    }, { a: '2', b: '', c: '' }, ['1'], {}],
    ['a setter for another field after validateFields', ({ form }) => {
      form.validateFields().catch(() => {})
      byValues(form, { b: '1' })
    }, { a: '', b: '1', c: '' }, ['', '', ''], { a: ['BAD '], c: ['BAD '] }],
    ['a setter, then clearValidate', ({ form }) => {
      byField(form, { a: '1' })
      form.clearValidate()
    }, { a: '1', b: '', c: '' }, [], {}],
    ['a setter, then resetFields', ({ form }) => {
      byField(form, { a: '1' })
      form.resetFields()
    }, { a: '', b: '', c: '' }, [], {}],
    ['a setter, then a user change of another field', ({ form, type }) => {
      byValues(form, { a: '1', c: '3' })
      return type('b', '2')
    }, { a: '1', b: '2', c: '3' }, ['2'], { b: ['BAD 2'] }],
    ['a setter for one field, a model write for another', ({ form, model }) => {
      byValues(form, { a: '1' })
      model.b = '2'
    }, { a: '1', b: '2', c: '' }, ['2'], { b: ['BAD 2'] }],
    ['a setter that changes nothing for a field the user changed', ({ form, model }) => {
      model.a = '1'
      byValues(form, { a: '1', b: '2' })
    }, { a: '1', b: '2', c: '' }, ['1'], { a: ['BAD 1'] }],
  ])('%s', async (_, run, values, validated, errors) => {
    const context = setup({ a: '', b: '', c: '' })
    await run(context)
    await flush()
    expect(context.model).toEqual(values)
    expect(context.validated()).toEqual(validated)
    expect(Object.fromEntries(context.form.getFieldsError().map(({ name, errors }) => [name[0], errors])))
      .toEqual({ a: [], b: [], c: [], ...errors })
  })

  it.each(setters)('%s and submit send the new values once', async (_, setValues) => {
    const { form, events, validated } = setup({ a: '', b: 'bbb' })
    setValues(form, { a: 'aaa' })
    form.submit()
    await flush()
    expect(validated()).toEqual(['aaa', 'bbb'])
    expect(events.onFinish.mock.calls).toEqual([[{ a: 'aaa', b: 'bbb' }]])
    expect(events.onFinishFailed).not.toHaveBeenCalled()
  })

  it.each(setters)('%s and validateFields give the values and the errors of the new value', async (_, setValues) => {
    const { form } = setup({ a: '', b: 'bbb' })
    setValues(form, { a: 'aaa' })
    await expect(form.validateFields()).resolves.toEqual({ a: 'aaa', b: 'bbb' })
    setValues(form, { a: 'x' })
    await expect(form.validateFields()).rejects.toMatchObject({
      values: { a: 'x', b: 'bbb' },
      errorFields: [{ name: ['a'], errors: ['BAD x'] }],
      outOfDate: false,
    })
  })

  it.each(setters)('%s with validateOnly: the result is not shown', async (_, setValues) => {
    const { form, validated } = setup({ a: '' })
    setValues(form, { a: 'x' })
    await expect(form.validateFields({ validateOnly: true })).rejects.toMatchObject({ errorFields: [{ name: ['a'] }] })
    await flush()
    expect(validated()).toEqual(['x'])
    expect(form.getFieldError('a')).toEqual([])
  })

  it.each(setters)('%s with dirty: only the set field is validated', async (_, setValues) => {
    const model = reactive<any>({})
    const formRef = ref<FormInstance>()
    const validator = vi.fn(async (_: any, _value: any) => {})
    render(() => (
      <Form ref={formRef} model={model}>
        {['a', 'b'].map(name => <FormItem name={name} rules={[{ validator }]}><i /></FormItem>)}
      </Form>
    ))
    setValues(formRef.value!, { a: 'x' })
    await flush()
    await formRef.value!.validateFields({ dirty: true })
    expect(validator.mock.calls.map(([, value]) => value)).toEqual(['x'])
  })

  it.each(setters)('%s with new rules and validateOnRuleChange: validates the new value once', async (_, setValues) => {
    const model = reactive({ a: '' })
    const formRef = ref<FormInstance>()
    const oldValidator = vi.fn(async () => {})
    const validator = vi.fn(async (_: any, value: any) => {
      throw new Error(`NEW ${value}`)
    })
    const rules = ref<any>({ a: [{ validator: oldValidator }] })
    render(() => (
      <Form ref={formRef} model={model} rules={rules.value} validateOnRuleChange>
        <FormItem name="a"><Input v-model:value={model.a} /></FormItem>
      </Form>
    ))
    rules.value = { a: [{ validator }] }
    setValues(formRef.value!, { a: 'x' })
    await flush()
    expect(oldValidator).not.toHaveBeenCalled()
    expect(validator).toHaveBeenCalledTimes(1)
    expect(formRef.value!.getFieldError('a')).toEqual(['NEW x'])
  })
})

describe.each(setters)('fields that come and go: %s', (_, setValues) => {
  function setupConditional(initial: Model, formProps: any = {}) {
    const model = reactive<Model>(initial)
    const formRef = ref<FormInstance>()
    const events = createEvents()
    const validator = vi.fn(async (_: any, value: any) => {
      if (!value)
        throw new Error('REQUIRED')
    })
    const wrapper = render(() => (
      <Form ref={formRef} model={model} {...events} {...formProps}>
        <FormItem name="type"><Input class="type" v-model:value={model.type} /></FormItem>
        {model.type === 'other' && (
          <FormItem name="extra" rules={[{ validator }]}><Input class="extra" v-model:value={model.extra} /></FormItem>
        )}
      </Form>
    ))
    return { model, form: formRef.value!, events, validator, wrapper }
  }

  it.each([undefined, '', 'text'])('a field that mounts in the same tick is not validated: %j', async (extra) => {
    const { form, model, validator, wrapper } = setupConditional({ type: 'one', extra: 'old' })
    setValues(form, { type: 'other', extra })
    await flush()
    expect(model).toEqual({ type: 'other', extra })
    expect(wrapper.find<HTMLInputElement>('.extra').element.value).toBe(extra ?? '')
    expect(validator).not.toHaveBeenCalled()
    expect(form.isFieldTouched('extra')).toBe(false)

    await wrapper.find('.extra').setValue('x')
    await flush()
    await wrapper.find('.extra').setValue('')
    await flush()
    expect(validator).toHaveBeenCalledTimes(2)
    expect(form.getFieldError('extra')).toEqual(['REQUIRED'])
  })

  it('a field that comes back has no error, and submit checks it', async () => {
    const { form, events, validator } = setupConditional({ type: 'other', extra: '' })
    await form.validateFields().catch(() => {})
    await flush()
    expect(form.getFieldError('extra')).toEqual(['REQUIRED'])
    setValues(form, { type: 'one' })
    await flush()
    form.submit()
    await flush()
    // The hidden field does not stop the form
    expect(events.onFinish.mock.calls).toEqual([[{ type: 'one' }]])
    validator.mockClear()

    setValues(form, { type: 'other' })
    await flush()
    expect(form.getFieldError('extra')).toEqual([])
    expect(validator).not.toHaveBeenCalled()
    form.submit()
    await flush()
    expect(validator).toHaveBeenCalledTimes(1)
    expect(events.onFinishFailed).toHaveBeenCalledTimes(1)
  })

  it('preserve=false: the value goes with the field and a new one can be set with it', async () => {
    const { form, model, validator, events } = setupConditional({ type: 'other', extra: 'x' }, { preserve: false })
    setValues(form, { type: 'one', extra: 'y' })
    await flush()
    expect(model).toEqual({ type: 'one' })
    setValues(form, { type: 'other', extra: 'z' })
    await flush()
    expect(model).toEqual({ type: 'other', extra: 'z' })
    expect(validator).not.toHaveBeenCalled()
    form.submit()
    await flush()
    expect(events.onFinish.mock.calls).toEqual([[{ type: 'other', extra: 'z' }]])
  })

  it('an answer that comes after the field is gone changes nothing', async () => {
    const { form, validator, events, wrapper } = setupConditional({ type: 'other', extra: '' })
    validator.mockImplementation(() => new Promise((_, reject) => setTimeout(() => reject(new Error('LATE')), 20)))
    await wrapper.find('.extra').setValue('x')
    setValues(form, { type: 'one' })
    await flush(5)
    setValues(form, { type: 'other' })
    await flush()
    expect(validator).toHaveBeenCalledTimes(1)
    expect(form.getFieldError('extra')).toEqual([])
    expect(events.onValidate).not.toHaveBeenCalled()
  })

  it.each([
    ['kept in the DOM', {}],
    ['destroyed', { destroyOnHidden: true }],
  ])('a dialog that is %s: every record starts without errors', async (_, modalProps) => {
    const open = ref(false)
    const model = reactive({ name: '' })
    const formRef = ref<FormInstance>()
    const validator = vi.fn(async (_: any, value: any) => {
      if (!value)
        throw new Error('REQUIRED')
    })
    render(() => (
      <Modal open={open.value} {...modalProps}>
        <Form ref={formRef} model={model}>
          <FormItem name="name" rules={[{ validator }]}><Input v-model:value={model.name} /></FormItem>
        </Form>
      </Modal>
    ), { attachTo: document.body })
    const input = () => document.querySelector<HTMLInputElement>('#name')!
    const typeName = async (value: string) => {
      input().value = value
      input().dispatchEvent(new Event('input'))
      await flush(500)
    }
    const edit = async (record: Model) => {
      open.value = true
      await nextTick()
      formRef.value!.resetFields()
      setValues(formRef.value!, record)
      await flush(500)
    }

    for (const name of ['one', '', 'three']) {
      await edit({ name })
      expect(input().value).toBe(name)
      expect(validator).not.toHaveBeenCalled()
      expect(formRef.value!.getFieldError('name')).toEqual([])

      await typeName('x')
      await typeName('')
      expect(validator).toHaveBeenCalledTimes(2)
      expect(formRef.value!.getFieldError('name')).toEqual(['REQUIRED'])
      validator.mockClear()
      open.value = false
      await flush(500)
    }
  })

  it.each([0, 1])('a form inside of KeepAlive, set %i flushes after it was deactivated', async (flushes) => {
    const active = ref(true)
    const model = reactive({ a: 'aaa' })
    const formRef = ref<FormInstance>()
    const validator = vi.fn(() => Promise.reject(new Error('BAD')))
    const Page = defineComponent(() => () => (
      <Form ref={formRef} model={model}>
        <FormItem name="a" rules={[{ validator }]}><Input v-model:value={model.a} /></FormItem>
      </Form>
    ))
    const wrapper = render(() => <KeepAlive>{active.value ? <Page /> : null}</KeepAlive>)
    const form = formRef.value!
    await form.validateFields().catch(() => {})
    await flush()
    validator.mockClear()

    active.value = false
    for (let i = 0; i < flushes; i += 1)
      await flush()
    setValues(form, { a: 'x' })
    await flush()
    expect(wrapper.find('input').exists()).toBe(false)
    active.value = true
    await flush()
    expect(wrapper.find('input').element.value).toBe('x')
    expect(validator).not.toHaveBeenCalled()
    expect(shown(wrapper)).toEqual([])

    await wrapper.find('input').setValue('y')
    await flush()
    expect(validator).toHaveBeenCalledTimes(1)
  })
})

describe.each(setters)('several forms and items: %s', (_, setValues) => {
  it('useForm: only the form of the instance is changed', async () => {
    const models = { first: reactive({ a: '' }), second: reactive({ a: '' }) }
    const validator = vi.fn(async (_: any, value: any) => {
      throw new Error(`BAD ${value}`)
    })
    const forms: any = {}
    const events = { first: createEvents(), second: createEvents() }
    const wrapper = render(defineComponent(() => {
      forms.first = useForm('first')
      forms.second = useForm('second')
      return () => (['first', 'second'] as const).map(name => (
        <Form key={name} name={name} model={models[name]} {...events[name]}>
          <FormItem name="a" rules={[{ validator }]}><Input class={name} v-model:value={models[name].a} /></FormItem>
        </Form>
      ))
    }))
    await wrapper.find('input.first').setValue('1')
    await wrapper.find('input.second').setValue('2')
    await flush()
    expect(forms.first.getFieldError('a')).toEqual(['BAD 1'])
    expect(forms.second.getFieldError('a')).toEqual(['BAD 2'])

    setValues(forms.first, { a: '3' })
    await flush()
    expect([models.first.a, models.second.a]).toEqual(['3', '2'])
    expect(forms.first.getFieldError('a')).toEqual([])
    expect(forms.second.getFieldError('a')).toEqual(['BAD 2'])
    expect(validator).toHaveBeenCalledTimes(2)
    expect(events.first.onValuesChange).toHaveBeenCalledTimes(2)
    expect(events.second.onValuesChange).toHaveBeenCalledTimes(1)
  })

  it('a form inside of another form', async () => {
    const outer = reactive({ a: '' })
    const inner = reactive({ a: '' })
    const validator = vi.fn(async (_: any, _value: any) => {})
    const [outerRef, innerRef] = [ref<FormInstance>(), ref<FormInstance>()]
    render(() => (
      <Form ref={outerRef} model={outer}>
        <FormItem name="a" rules={[{ validator }]}><Input v-model:value={outer.a} /></FormItem>
        <Form ref={innerRef} model={inner}>
          <FormItem name="a" rules={[{ validator }]}><Input v-model:value={inner.a} /></FormItem>
        </Form>
      </Form>
    ))
    setValues(innerRef.value!, { a: 'x' })
    await flush()
    expect([outer.a, inner.a]).toEqual(['', 'x'])
    expect([outerRef.value!.isFieldTouched('a'), innerRef.value!.isFieldTouched('a')]).toEqual([false, true])
    expect(validator).not.toHaveBeenCalled()
  })

  it('items without a name, without rules, and without both', async () => {
    const model = reactive({ a: '', b: '', c: '' })
    const formRef = ref<FormInstance>()
    const events = createEvents()
    const validator = vi.fn(async () => {})
    const wrapper = render(() => (
      <Form ref={formRef} model={model} {...events}>
        <FormItem rules={[{ validator }]}><Input class="a" v-model:value={model.a} /></FormItem>
        <FormItem name="b"><Input class="b" v-model:value={model.b} /></FormItem>
        <FormItem><Input class="c" v-model:value={model.c} /></FormItem>
      </Form>
    ))
    setValues(formRef.value!, { a: '1', b: '1', c: '1' })
    await flush()
    expect(model).toEqual({ a: '1', b: '1', c: '1' })
    events.onValuesChange.mockClear()
    for (const name of ['a', 'b', 'c']) {
      await wrapper.find(`.${name}`).setValue('2')
      await wrapper.find(`.${name}`).trigger('blur')
    }
    await flush()
    // Only a named item is a field
    expect(events.onValuesChange.mock.calls).toEqual([[{ b: '2' }, model]])
    expect(validator).not.toHaveBeenCalled()
    expect(events.onValidate).not.toHaveBeenCalled()
  })

  it('two items with the same name', async () => {
    const model = reactive({ a: '' })
    const formRef = ref<FormInstance>()
    const validators = ['first', 'second'].map(name => vi.fn(async (_: any, value: any) => {
      throw new Error(`${name} ${value}`)
    }))
    const wrapper = render(() => (
      <Form ref={formRef} model={model}>
        {validators.map((validator, index) => (
          <FormItem key={index} name="a" rules={[{ validator }]}><Input v-model:value={model.a} /></FormItem>
        ))}
      </Form>
    ))
    await wrapper.find('input').setValue('x')
    await flush()
    expect(shown(wrapper)).toEqual(['first x', 'second x'])

    setValues(formRef.value!, { a: 'y' })
    await flush(500)
    expect(wrapper.findAll('input').map(input => input.element.value)).toEqual(['y', 'y'])
    expect(wrapper.findAll('.ant-form-item-has-error')).toHaveLength(0)
    expect(validators.map(validator => validator.mock.calls.length)).toEqual([1, 1])
  })
})

describe('names', () => {
  const itemNames: [string, any, string][] = [
    ['\'user.name\'', 'user.name', 'user'],
    ['[\'user\', \'name\']', ['user', 'name'], 'user'],
    ['[\'list\', 0]', ['list', 0], 'list'],
    ['[\'list\', \'0\']', ['list', '0'], 'list'],
    ['\'list.0\'', 'list.0', 'list'],
  ]
  const calls: [string, 'user' | 'list', (form: FormInstance) => void][] = [
    ['setFieldValue(\'user.name\')', 'user', form => form.setFieldValue('user.name', 'x')],
    ['setFieldValue([\'user\', \'name\'])', 'user', form => form.setFieldValue(['user', 'name'], 'x')],
    ['setFieldValue(\'user\')', 'user', form => form.setFieldValue('user', { name: 'x' })],
    ['setFieldsValue({ \'user.name\' })', 'user', form => form.setFieldsValue({ 'user.name': 'x' })],
    ['setFieldsValue({ user })', 'user', form => form.setFieldsValue({ user: { name: 'x' } })],
    ['setFields(\'user.name\')', 'user', form => form.setFields([{ name: 'user.name', value: 'x' }])],
    ['setFields([\'user\', \'name\'])', 'user', form => form.setFields([{ name: ['user', 'name'], value: 'x' }])],
    ['setFields(\'user\')', 'user', form => form.setFields([{ name: 'user', value: { name: 'x' } }])],
    ['setFieldValue(\'list.0\')', 'list', form => form.setFieldValue('list.0', 'x')],
    ['setFieldValue([\'list\', 0])', 'list', form => form.setFieldValue(['list', 0], 'x')],
    ['setFieldValue([\'list\', \'0\'])', 'list', form => form.setFieldValue(['list', '0'], 'x')],
    ['setFieldValue(\'list\')', 'list', form => form.setFieldValue('list', ['x'])],
    ['setFieldsValue({ list })', 'list', form => form.setFieldsValue({ list: ['x'] })],
    ['setFields([\'list\', 0])', 'list', form => form.setFields([{ name: ['list', 0], value: 'x' }])],
    ['setFields(\'list.0\')', 'list', form => form.setFields([{ name: 'list.0', value: 'x' }])],
  ]

  it.each(itemNames.flatMap(([title, name, root]) => calls
    .filter(call => call[1] === root)
    .map(([callTitle, , call]) => [title, callTitle, name, call] as const)))('item %s, %s', async (_title, _call, name, call) => {
    const model = reactive<any>({ user: { name: 'a' }, list: ['a'] })
    const formRef = ref<FormInstance>()
    const validator = vi.fn(async (_: any, value: any) => {
      throw new Error(`BAD ${value}`)
    })
    const wrapper = render(() => (
      <Form ref={formRef} model={model}><FormItem name={name} rules={[{ validator }]}><i /></FormItem></Form>
    ))
    await formRef.value!.validateFields().catch(() => {})
    expect(formRef.value!.getFieldsError()[0]!.errors).toEqual(['BAD a'])

    call(formRef.value!)
    await flush()
    expect(formRef.value!.getFieldValue(name)).toBe('x')
    expect(validator).toHaveBeenCalledTimes(1)
    expect(formRef.value!.getFieldsError()[0]!.errors).toEqual([])
    expect(wrapper.find('.ant-form-item-has-error').exists()).toBe(false)
  })
})

describe('empty and unusual values', () => {
  const values: [string, any][] = [
    ['undefined', undefined],
    ['null', null],
    ['NaN', Number.NaN],
    ['0', 0],
    ['false', false],
    ['an empty string', ''],
    ['[]', []],
    ['{}', {}],
  ]
  const pairs = values.flatMap(([from, a]) => values.map(([to, b]) => [from, to, a, b] as const))

  function setupValue(value: any) {
    const model = reactive<any>({ a: structuredClone(value) })
    const formRef = ref<FormInstance>()
    const events = createEvents()
    const validator = vi.fn(async (_: any, _value: any) => {
      throw new Error('BAD')
    })
    const wrapper = render(() => (
      <Form ref={formRef} model={model} {...events}>
        <FormItem name="a" rules={[{ validator }]}><Control field="a" v-model:value={model.a} /></FormItem>
      </Form>
    ))
    return { model, form: formRef.value!, events, validator, wrapper }
  }

  it.each(pairs.filter(([from, to]) => from !== to))('from %s to %s', async (_from, _to, from, to) => {
    for (const [, setValues] of setters) {
      const { model, form, events, validator, wrapper } = setupValue(from)
      await form.validateFields().catch(() => {})
      setValues(form, { a: structuredClone(to) })
      await flush()
      expect(model.a).toEqual(to)
      expect(validator).toHaveBeenCalledTimes(1)
      expect(form.getFieldError('a')).toEqual([])
      expect(events.onValuesChange.mock.calls).toEqual([[{ a: to }, { a: to }]])

      emitValue(wrapper, 'a', structuredClone(from))
      await flush()
      expect(validator).toHaveBeenCalledTimes(2)
      expect(validator.mock.lastCall![1]).toEqual(from)
      expect(events.onValuesChange).toHaveBeenCalledTimes(2)
    }
  })

  // Without `setFields`: an entry without `errors` clears the errors by definition, also for the same value
  it.each(values)('the same value again keeps the result: %s', async (_, value) => {
    for (const [name, setValues] of setters.slice(0, 2)) {
      const { form, validator } = setupValue(value)
      await form.validateFields().catch(() => {})
      setValues(form, { a: structuredClone(value) })
      await flush()
      expect(validator, name).toHaveBeenCalledTimes(1)
      expect(form.getFieldError('a'), name).toEqual(['BAD'])
    }
  })
})

describe('kinds of models', () => {
  function setupModel(getModel: () => any, write: (name: string, value: any) => void) {
    const formRef = ref<FormInstance>()
    const events = createEvents()
    const validator = vi.fn(async (_: any, value: any) => {
      throw new Error(`BAD ${value}`)
    })
    const wrapper = render(() => (
      <Form ref={formRef} model={getModel()} {...events}>
        {['a', 'b'].map(name => (
          <FormItem name={name} rules={[{ validator }]}>
            <Input class={name} value={getModel()[name]} {...{ 'onUpdate:value': (value: any) => write(name, value) }} />
          </FormItem>
        ))}
      </Form>
    ))
    const calls = () => validator.mock.calls.map(([, value]) => value)
    return { form: formRef.value!, events, calls, wrapper }
  }

  describe.each<[string, () => { get: () => any, replace: (values: any) => void }]>([
    ['reactive', () => {
      const model = reactive<any>({ a: '', b: '' })
      return { get: () => model, replace: values => Object.assign(model, values) }
    }],
    ['shallowReactive', () => {
      const model = shallowReactive<any>({ a: '', b: '' })
      return { get: () => model, replace: values => Object.assign(model, values) }
    }],
    ['ref', () => {
      const model = ref<any>({ a: '', b: '' })
      return { get: () => model.value, replace: values => model.value = values }
    }],
    ['computed of a store', () => {
      const store = reactive<any>({ page: { form: { a: '', b: '' } } })
      const model = computed(() => store.page.form)
      return { get: () => model.value, replace: values => store.page = { form: values } }
    }],
  ])('%s', (_, create) => {
    it.each(setters)('%s does not validate, the user and a new model do', async (_, setValues) => {
      const { get, replace } = create()
      const { form, events, calls, wrapper } = setupModel(get, (name, value) => get()[name] = value)
      setValues(form, { a: '1' })
      await flush()
      expect(wrapper.find<HTMLInputElement>('.a').element.value).toBe('1')
      expect(calls()).toEqual([])

      await wrapper.find('.a').setValue('2')
      await flush()
      expect(calls()).toEqual(['2'])

      // Only the changed field, as `b` keeps its value
      replace({ a: '3', b: '' })
      await flush()
      expect(calls()).toEqual(['2', '3'])
      expect(form.getFieldsError().map(({ errors }) => errors)).toEqual([['BAD 3'], []])

      // The setters go on with the new model
      setValues(form, { a: '4', b: '4' })
      await flush()
      expect(get()).toEqual({ a: '4', b: '4' })
      expect(calls()).toEqual(['2', '3'])
      expect(form.getFieldsError().map(({ errors }) => errors)).toEqual([[], []])
      expect(events.onValuesChange).toHaveBeenCalledTimes(5)
    })

    it('a new model with equal values does nothing', async () => {
      const { get, replace } = create()
      const { form, events, calls } = setupModel(get, () => {})
      form.setFields([{ name: 'a', errors: ['GIVEN'] }])
      replace({ a: '', b: '' })
      await flush()
      expect(calls()).toEqual([])
      expect(form.getFieldError('a')).toEqual(['GIVEN'])
      expect(events.onValuesChange).not.toHaveBeenCalled()
    })
  })
})
