import type { FormInstance } from '..'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { nextTick, reactive, ref } from 'vue'
import Form, { FormItem } from '..'
import Checkbox, { CheckboxGroup } from '../../checkbox'
import Input from '../../input'
import { RadioGroup } from '../../radio'
import { mount } from '/@tests/utils'

// Cases in which the events of a control, the form methods and a reset meet

async function flush() {
  await nextTick()
  await vi.advanceTimersByTimeAsync(50)
}

/** `render` gives the content of the form. */
async function setup(model: Record<string, any>, render: (model: Record<string, any>) => any, formProps: any = {}) {
  const form = ref<FormInstance>()
  const state = reactive(model)
  const wrapper = mount(() => (
    <Form ref={form} model={state} {...formProps}>{render(state)}</Form>
  ), { attachTo: document.body })
  await flush()
  return { model: state, form: form.value!, wrapper }
}

const required = [{ required: true, message: 'REQ' }]
const bad = [{ validator: () => Promise.reject(new Error('BAD')) }]

beforeEach(() => {
  vi.useFakeTimers()
})

afterEach(() => {
  vi.useRealTimers()
  document.body.innerHTML = ''
})

describe('a value written in @blur is the one that the blur rules see', () => {
  const options = ['a', 'b']
  const controls: [string, any, any, (model: Record<string, any>, onBlur: () => void) => any][] = [
    ['Input', 'a', 'b', (model, onBlur) => <Input v-model:value={model.a} onBlur={onBlur} />],
    ['Checkbox', false, true, (model, onBlur) => <Checkbox v-model:checked={model.a} onBlur={onBlur} />],
    ['Checkbox in a div', false, true, (model, onBlur) => <div><Checkbox v-model:checked={model.a} onBlur={onBlur} /></div>],
    ['Checkbox in a group', [], ['a'], (model, onBlur) => (
      <CheckboxGroup v-model:value={model.a}><Checkbox value="a" onBlur={onBlur} /></CheckboxGroup>
    )],
    ['Radio.Group', 'a', 'b', (model, onBlur) => <RadioGroup options={options} v-model:value={model.a} onBlur={onBlur} />],
    ['Radio.Group in a div', 'a', 'b', (model, onBlur) => (
      <div><RadioGroup options={options} v-model:value={model.a} onBlur={onBlur} /></div>
    )],
  ]
  const writes: [string, (model: Record<string, any>, form: FormInstance, value: any) => void][] = [
    ['v-model', (model, _form, value) => { model.a = value }],
    ['setFieldValue', (_model, form, value) => form.setFieldValue('a', value)],
  ]

  it.each(controls.flatMap(control => writes.map(write => [control[0], write[0], control, write] as const)))('%s, %s', async (_control, _write, [, from, to, render], [, write]) => {
    const seen: any[] = []
    const rules = [{
      validator: async (_: any, value: any) => {
        seen.push(value)
        if (JSON.stringify(value) !== JSON.stringify(to))
          throw new Error('BAD')
      },
    }]
    let form!: FormInstance
    const context = await setup({ a: from }, model => (
      <FormItem name="a" validateTrigger="blur" rules={rules} v-slots={{ default: () => render(model, () => write(model, form, to)) }} />
    ))
    form = context.form
    const input = document.querySelector('input')!
    input.focus()
    input.blur()
    await flush()
    expect(seen).toEqual([to])
    expect(form.getFieldError('a')).toEqual([])
  })
})

describe('a form method in an event of the control, without a rule on change', () => {
  it.each(['submit', false] as const)('drops the old result with validateTrigger %s', async (validateTrigger) => {
    const { form, model } = await setup({ a: '' }, model => (
      <FormItem name="a" validateTrigger={validateTrigger as any} rules={required}>
        <Input value={model.a} onBlur={() => form.setFieldValue('a', 'x')} />
      </FormItem>
    ))
    await form.validateFields().catch(() => {})
    expect(form.getFieldError('a')).toEqual(['REQ'])
    const input = document.querySelector('input')!
    input.focus()
    input.blur()
    await flush()
    expect(model.a).toBe('x')
    expect(form.getFieldError('a')).toEqual([])
  })
})

describe('resetFields does not validate', () => {
  const renderInput = (model: Record<string, any>) => (
    <FormItem name="a" rules={required}><Input v-model:value={model.a} /></FormItem>
  )

  it.each(['write', 'setFieldValue'])('when the initial value was already set in the same tick by %s', async (how) => {
    const { model, form, wrapper } = await setup({ a: '' }, renderInput)
    await wrapper.find('input').setValue('x')
    await flush()
    if (how === 'write')
      model.a = ''
    else
      form.setFieldValue('a', '')
    form.resetFields()
    await flush()
    expect(form.getFieldError('a')).toEqual([])
    expect(form.isFieldsTouched()).toBe(false)

    await wrapper.find('input').setValue('y')
    await wrapper.find('input').setValue('')
    await flush()
    expect(form.getFieldError('a')).toEqual(['REQ'])
  })

  it('but the input after it in the same tick', async () => {
    const validator = vi.fn(async () => {})
    const { form, wrapper } = await setup({ a: '' }, model => (
      <FormItem name="a" rules={[{ validator }]}><Input v-model:value={model.a} /></FormItem>
    ))
    form.resetFields()
    wrapper.find('input').setValue('q')
    await flush()
    expect(validator).toHaveBeenCalledTimes(1)
  })

  it('the row that takes the place of a removed one', async () => {
    const { model, form } = await setup({ list: [1, 2, 3].map(id => ({ id, name: '' })) }, model => model.list.map((row: any, i: number) => (
      <FormItem key={row.id} name={['list', i, 'name']} rules={required}><Input v-model:value={row.name} /></FormItem>
    )))
    model.list[0].name = 'x'
    model.list[1].name = 'y'
    await flush()
    model.list.splice(0, 1)
    form.resetFields()
    await flush()
    expect(form.getFieldsError().map((item: any) => item.errors)).toEqual([[], []])
    expect(form.isFieldsTouched()).toBe(false)
  })

  it.each([['remove', (rows: any[]) => rows.slice(1)], ['reverse', (rows: any[]) => [...rows].reverse()]] as const)('a row by its name after %s', async (_, change) => {
    const { model, form } = await setup({ users: [{ id: 1, name: '' }, { id: 2, name: 'b' }] }, model => model.users.map((row: any, i: number) => (
      <FormItem key={row.id} name={['users', i, 'name']} rules={required}><Input v-model:value={row.name} /></FormItem>
    )))
    form.setFieldValue('users', change(model.users))
    form.resetFields([['users', 0, 'name']])
    await flush()
    expect(form.getFieldsError().flatMap((item: any) => item.errors)).toEqual([])
  })

  it.each([['u.n', 'u'], ['u', 'u.n']])('of %s the field %s', async (reset, other) => {
    const { model, form } = await setup({ u: { n: '' } }, () => [
      <FormItem name="u" rules={other === 'u' ? bad : undefined}><i /></FormItem>,
      <FormItem name={['u', 'n']} rules={other === 'u.n' ? bad : undefined}><i /></FormItem>,
    ])
    form.setFieldValue('u.n', 'x')
    await flush()
    form.resetFields([reset])
    await flush()
    expect(model.u.n).toBe('')
    expect(form.getFieldError(other)).toEqual([])
  })

  it.each([true, false])('nor does a form method in the tick after a reset that is undone (reset first: %s)', async (isResetFirst) => {
    const { model, form } = await setup({ a: '' }, model => (
      <FormItem name="a" rules={bad}><Input v-model:value={model.a} /></FormItem>
    ))
    if (isResetFirst) {
      model.a = 'x'
      await flush()
      form.clearValidate()
      form.resetFields()
      form.setFieldsValue({ a: 'x' })
    }
    else {
      form.setFieldsValue({ a: 'x' })
      form.resetFields()
    }
    await nextTick()
    form.setFieldsValue({ a: 'y' })
    await flush()
    expect(form.getFieldError('a')).toEqual([])
  })
})

describe('rows removed in the tick of resetFields, with fields that stay', () => {
  const renderSlots = (count: number, rules?: any, isObject = false) => (model: Record<string, any>) =>
    Array.from({ length: count }, (_, i) => (
      <FormItem key={i} name={isObject ? ['list', i, 'n'] : ['list', i]} rules={rules}>
        <Input
          value={isObject ? model.list[i]?.n : model.list[i]}
          onUpdate:value={(value) => { model.list[i] = value }}
        />
      </FormItem>
    ))

  it.each(['empty', 'splice', 'setFieldValue', 'object'])('gives all fields their initial value when one never had a row (%s)', async (how) => {
    const isObject = how === 'object'
    const { model, form, wrapper } = await setup({ list: isObject ? [{ n: 'a' }, { n: 'b' }] : ['a', 'b'] }, renderSlots(3, undefined, isObject))
    if (how === 'splice')
      model.list.splice(1, 1)
    else if (how === 'setFieldValue')
      form.setFieldValue('list', [])
    else
      model.list = []
    form.resetFields()
    await flush()
    expect(wrapper.findAll('input').map(input => input.element.value)).toEqual(['a', 'b', ''])
  })

  it.each([[[]], [['z']]])('keeps the list %j that a form method sets after the reset', async (list) => {
    const { model, form } = await setup({ list: ['a', 'b'] }, renderSlots(2))
    model.list = []
    form.resetFields()
    form.setFieldsValue({ list })
    await flush()
    expect(model.list).toEqual(list)
  })

  it.each([['typing', 1], ['model', 1], ['setFieldValue', 0]] as const)('handles %s behind the next tick', async (how, runs) => {
    const validator = vi.fn(async () => {})
    const onValuesChange = vi.fn()
    const { model, form, wrapper } = await setup({ list: ['a', 'b'] }, renderSlots(2, [{ validator }]), { onValuesChange })
    model.list.splice(1, 1)
    form.resetFields()
    await nextTick()
    if (how === 'typing')
      wrapper.findAll('input')[1]!.setValue('x')
    else if (how === 'model')
      model.list[1] = 'x'
    else
      form.setFieldValue(['list', 1], 'x')
    await flush()
    expect(model.list).toEqual(['a', 'x'])
    expect(validator).toHaveBeenCalledTimes(runs)
    expect(onValuesChange).toHaveBeenCalledTimes(1)
    expect(form.isFieldTouched(['list', 1])).toBe(true)
  })
})
