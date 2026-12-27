import type { FormInstance } from '..'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { nextTick, reactive, ref, watch } from 'vue'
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

describe('a form method in an event of the control that does not change the value of the field', () => {
  const calls: [string, (form: FormInstance, model: Record<string, any>) => void][] = [
    ['the same value', (form, model) => form.setFieldsValue({ user: { name: model.user.name } })],
    ['all values', form => form.setFieldsValue({ ...form.getFieldsValue(), other: 1 })],
    ['a sibling', form => form.setFieldsValue({ user: { full: 'F' } })],
    ['the container', (form, model) => form.setFieldValue('user', { ...model.user, full: 'F' })],
  ]

  it.each(calls.flatMap(call => (['blur', 'submit', false] as const).map(trigger => [call[0], trigger, call[1]] as const)))('keeps the result after %s with validateTrigger %s', async (_, validateTrigger, call) => {
    const { form, wrapper } = await setup({ user: { name: '' }, other: 0 }, model => [
      <FormItem name={['user', 'name']} validateTrigger={validateTrigger as any} rules={required}>
        <Input v-model:value={model.user.name} onChange={() => call(form, model)} />
      </FormItem>,
      <FormItem name="other"><i /></FormItem>,
    ])
    await form.validateFields().catch(() => {})
    await wrapper.find('input').setValue('x')
    await flush()
    expect(form.getFieldError(['user', 'name'])).toEqual(['REQ'])
  })
})

describe('resetFields in an event of the control', () => {
  it.each(['change', 'blur', 'submit', false] as const)('still reports that the user cleared the field (%s)', async (validateTrigger) => {
    const onValuesChange = vi.fn()
    const { model, form, wrapper } = await setup({ a: '' }, model => (
      <FormItem name="a" validateTrigger={validateTrigger as any} rules={required}>
        <Input v-model:value={model.a} onChange={() => model.a === '' && form.resetFields()} />
      </FormItem>
    ), { onValuesChange })
    model.a = 'x'
    await flush()
    onValuesChange.mockClear()
    await wrapper.find('input').setValue('')
    await flush()
    expect(onValuesChange.mock.calls.map(([changed]) => changed)).toEqual([{ a: '' }])
    expect(form.getFieldError('a')).toEqual([])
    expect(form.isFieldTouched('a')).toBe(false)
  })

  it.each([
    ['Input', (onBlur: any) => <Input onBlur={onBlur} />],
    ['Checkbox', (onBlur: any) => <Checkbox onBlur={onBlur} />],
    ['Radio.Group', (onBlur: any) => <RadioGroup options={['a']} onBlur={onBlur} />],
  ] as const)('leaves %s untouched after a reset on blur', async (_, render) => {
    const { form } = await setup({ a: undefined }, () => (
      <FormItem name="a" v-slots={{ default: () => render(() => form.resetFields()) }} />
    ))
    const input = document.querySelector('input')!
    input.focus()
    input.blur()
    await flush()
    expect(form.isFieldTouched('a')).toBe(false)
  })
})

describe('changes around a reset', () => {
  const setups: [string, (model: Record<string, any>, form: FormInstance, type: (value: string) => void) => void][] = [
    ['a write and a reset', (model, form) => {
      model.a = 'x'
      form.resetFields()
    }],
    ['a reset and an input', (_model, form, type) => {
      form.resetFields()
      type('x')
    }],
  ]

  async function setupField() {
    const seen: any[] = []
    const onValuesChange = vi.fn()
    const rules = [{
      validator: async (_: any, value: any) => {
        seen.push(value)
      },
    }]
    const context = await setup({ a: 'i' }, model => (
      <FormItem name="a" rules={rules}><Input v-model:value={model.a} /></FormItem>
    ), { onValuesChange })
    const type = (value: string) => {
      context.wrapper.find('input').setValue(value)
    }
    return { ...context, seen, onValuesChange, type }
  }

  it.each(setups)('does not validate a form method in the tick after %s', async (_, run) => {
    const { model, form, seen, type } = await setupField()
    run(model, form, type)
    await nextTick()
    seen.length = 0
    form.setFieldsValue({ a: '' })
    await flush()
    expect(seen).toEqual([])
  })

  it.each(['none', 'write', 'setFieldValue'])('validates the input after the reset in the same tick (initial value set before by: %s)', async (how) => {
    const { model, form, seen, onValuesChange, type } = await setupField()
    type('x')
    await flush()
    seen.length = 0
    onValuesChange.mockClear()
    if (how === 'write')
      model.a = 'i'
    else if (how === 'setFieldValue')
      form.setFieldValue('a', 'i')
    form.resetFields()
    type('y')
    await flush()
    expect(seen).toEqual(['y'])
    expect(onValuesChange).toHaveBeenLastCalledWith({ a: 'y' }, expect.anything())
    expect(form.isFieldTouched('a')).toBe(true)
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

  it.each([
    ['setFieldValue', (form: FormInstance) => form.setFieldValue(['list', 0], 'q'), ['q', 'b']],
    ['setFields', (form: FormInstance) => form.setFields([{ name: ['list', 0], value: 'q' }]), ['q', 'b']],
    ['another reset', (form: FormInstance) => form.resetFields([['list', 0]]), ['a', 'b']],
    ['a value next to the list', (form: FormInstance) => form.setFieldsValue({ other: 'q' }), ['a', 'b']],
  ] as const)('restores the other fields when %s follows the reset', async (_, write, expected) => {
    const { model, form } = await setup({ list: ['a', 'b'], other: '' }, renderSlots(2))
    model.list = []
    form.resetFields()
    write(form)
    await flush()
    expect(model.list).toEqual(expected)
  })

  it('restores a list when a sibling in the same container is set after the reset', async () => {
    const { model, form } = await setup({ user: { name: '', list: ['a', 'b'] } }, () => [
      <FormItem name={['user', 'name']}><i /></FormItem>,
      <FormItem name={['user', 'list', 0]}><i /></FormItem>,
      <FormItem name={['user', 'list', 1]}><i /></FormItem>,
    ])
    model.user.list = []
    form.resetFields()
    form.setFieldsValue({ user: { name: 'q' } })
    await flush()
    expect(model.user).toEqual({ name: 'q', list: ['a', 'b'] })
  })

  it('restores the rows when a sync watcher resets in the write', async () => {
    const { model, form } = await setup({ list: ['a', 'b'] }, renderSlots(2))
    const stop = watch(() => model.list.length, () => form.resetFields(), { flush: 'sync' })
    form.setFieldsValue({ list: [] })
    await flush()
    stop()
    expect(model.list).toEqual(['a', 'b'])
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

describe('rows that move in the tick of resetFields', () => {
  const validator = async (_: any, value: any) => {
    if (!value)
      throw new Error('REQ')
  }

  async function setupRows(names: string[]) {
    const context = await setup({ list: names.map((n, id) => ({ id, n, m: 'm' })) }, model => model.list.flatMap((row: any, index: number) => [
      <FormItem key={`${row.id}-n`} name={['list', index, 'n']} rules={[{ validator }]}><Input v-model:value={row.n} /></FormItem>,
      <FormItem key={`${row.id}-m`} name={['list', index, 'm']} rules={[{ validator }]}><i /></FormItem>,
    ]))
    const getErrors = (key = 'n') => context.model.list.map((_: any, index: number) => context.form.getFieldError(['list', index, key])[0] ?? '')
    return { ...context, getErrors }
  }

  type Rows = Awaited<ReturnType<typeof setupRows>>
  const added = { id: 9, n: 'k', m: 'm' }

  it.each<[string, (context: Rows) => void]>([
    ['splice and setFieldValue', ({ form, model }) => {
      model.list.splice(0, 1)
      form.setFieldValue(['list', 0, 'n'], '')
    }],
    ['splice and setFieldsValue', ({ form, model }) => {
      model.list.splice(0, 1)
      form.setFieldsValue({ list: [{ id: 1, n: '', m: 'm' }, { id: 2, n: 'c', m: 'm' }] })
    }],
    ['filter and setFields', ({ form, model }) => {
      model.list = model.list.filter((row: any) => row.id !== 0)
      form.setFields([{ name: ['list', 0, 'n'], value: '' }])
    }],
    ['unshift and setFieldValue', ({ form, model }) => {
      model.list.unshift({ ...added })
      form.setFieldValue(['list', 1, 'n'], '')
    }],
  ])('does not validate the value of a form method after %s', async (_, run) => {
    const context = await setupRows(['a', 'b', 'c'])
    context.form.resetFields()
    run(context)
    await flush()
    expect(context.model.list.some((row: any) => row.n === '')).toBe(true)
    expect(context.getErrors().every((error: string) => !error)).toBe(true)
  })

  it('does not validate a form method that follows another one and a splice', async () => {
    const { model, form, getErrors } = await setupRows(['a', 'b', 'c'])
    form.setFieldValue(['list', 0, 'n'], 'z')
    model.list.splice(0, 1)
    form.setFieldValue(['list', 0, 'n'], '')
    await flush()
    expect(getErrors()).toEqual(['', ''])
  })

  it.each<[string, string[], number, (context: Rows) => void, string[]]>([
    ['prepend', ['a', '', ''], 0, ({ model }) => { model.list = [{ ...added }, ...model.list] }, ['', 'REQ', '', '']],
    ['reverse', ['a', 'b', ''], 0, ({ model }) => { model.list = [...model.list].reverse() }, ['', '', 'REQ']],
    ['filter', ['', 'b'], 1, ({ model }) => { model.list = model.list.filter((row: any) => row.id !== 0) }, ['REQ']],
  ])('validates a cleared row after %s puts it at the path of an equal value', async (_, names, index, move, expected) => {
    const context = await setupRows(names)
    context.form.resetFields()
    context.model.list[index].n = ''
    move(context)
    await flush()
    expect(context.getErrors()).toEqual(expected)
  })

  it.each<[string, (model: Record<string, any>) => void]>([
    ['splice', (model) => { model.list.splice(0, 1) }],
    ['filter', (model) => { model.list = model.list.filter((row: any) => row.id !== 0) }],
    ['unshift', (model) => { model.list.unshift({ ...added }) }],
    ['reverse', (model) => { model.list = [...model.list].reverse() }],
  ])('handles a changed row that is reset, set and then moved by %s', async (_, move) => {
    for (const by of ['setFieldValue', 'model']) {
      const { model, form, getErrors } = await setupRows(['a', 'b', 'c'])
      model.list[2].n = 'x'
      await flush()
      form.resetFields()
      if (by === 'model')
        model.list[2].n = ''
      else
        form.setFieldValue(['list', 2, 'n'], '')
      move(model)
      await flush()
      expect(getErrors()).toEqual(model.list.map((row: any) => by === 'model' && row.id === 2 ? 'REQ' : ''))
      expect(form.isFieldTouched(['list', model.list.findIndex((row: any) => row.id === 2), 'n'])).toBe(true)
    }
  })

  it('does not validate the values of form methods in a row that moves afterwards', async () => {
    const { model, form, getErrors } = await setupRows(['a', 'b'])
    form.setFieldValue(['list', 0, 'n'], '')
    form.setFieldValue(['list', 0, 'm'], '')
    model.list = [...model.list].reverse()
    await flush()
    expect(model.list[1]).toMatchObject({ n: '', m: '' })
    expect(getErrors()).toEqual(['', ''])
    expect(getErrors('m')).toEqual(['', ''])
  })

  it('does not validate the value of a form method when all rows are copied', async () => {
    const { model, form, getErrors } = await setupRows(['a', 'b'])
    form.setFieldValue(['list', 0, 'n'], '')
    model.list = model.list.map((row: any) => ({ ...row }))
    await flush()
    expect(getErrors()).toEqual(['', ''])
  })
})

describe('a value that the user sets back one tick later', () => {
  it.each<[string, (form: FormInstance) => void]>([
    ['resetFields', form => form.resetFields()],
    ['setFieldsValue', form => form.setFieldsValue({ a: '' })],
  ])('is validated after %s, also when a form method sets it again', async (_, first) => {
    const { model, form } = await setup({ a: '' }, model => (
      <FormItem name="a" rules={required}><Input v-model:value={model.a} /></FormItem>
    ))
    first(form)
    model.a = 'x'
    await nextTick()
    model.a = ''
    form.setFieldsValue({ a: '' })
    await flush()
    expect(form.getFieldError('a')).toEqual(['REQ'])
  })
})

describe('a form method that sets a copy of the initial value after resetFields', () => {
  const calls: [string, (form: FormInstance, value: any) => void][] = [
    ['setFieldsValue', (form, value) => form.setFieldsValue({ a: value })],
    ['all values', form => form.setFieldsValue({ ...form.getFieldsValue(), b: 'q' })],
    ['setFields', (form, value) => form.setFields([{ name: 'a', value }])],
  ]

  it.each(calls.flatMap(([name, call]) => [[], ['x']].map(initial => [name, initial, call] as const)))('%s leaves the field with %j as it is in @change', async (_, initial, call) => {
    const onValuesChange = vi.fn()
    let form!: FormInstance
    const context = await setup({ a: [...initial], b: '' }, model => [
      <FormItem name="a" rules={bad}>
        <CheckboxGroup
          v-model:value={model.a}
          options={['x', 'y']}
          onChange={() => {
            form.resetFields()
            call(form, [...initial])
          }}
        />
      </FormItem>,
      <FormItem name="b"><i /></FormItem>,
    ], { onValuesChange })
    form = context.form
    await context.wrapper.findAll('input')[1]!.setValue(true)
    await flush()
    expect(context.model.a).toEqual(initial)
    expect(form.getFieldError('a')).toEqual([])
    expect(form.isFieldTouched('a')).toBe(false)
    expect(onValuesChange.mock.calls.filter(([changed]) => 'a' in changed)).toEqual([])
  })

  it('drops the result of another value that was validated in between', async () => {
    const { model, form } = await setup({ a: ['x'] }, () => <FormItem name="a" rules={bad}><i /></FormItem>)
    model.a = ['z']
    await flush()
    form.resetFields()
    form.setFieldsValue({ a: ['y'] })
    form.validateFields().catch(() => {})
    form.setFieldsValue({ a: ['x'] })
    await flush()
    expect(form.getFieldError('a')).toEqual([])
  })
})

describe('resetFields in @blur, with the value of the field put back', () => {
  const writes: [string, boolean, (form: FormInstance, model: Record<string, any>, value: any) => void][] = [
    ['setFieldsValue', true, (form, _model, value) => form.setFieldsValue({ a: value })],
    ['setFieldValue', true, (form, _model, value) => form.setFieldValue('a', value)],
    ['v-model', true, (_form, model, value) => { model.a = value }],
    ['nothing', false, () => {}],
    ['the initial value', false, form => form.setFieldsValue({ a: '' })],
  ]

  it.each(writes.flatMap(write => (['change', 'blur', 'submit'] as const).map(trigger => [write[0], trigger, write] as const)))('%s, validateTrigger %s', async (_name, validateTrigger, [, touched, write]) => {
    const { model, form, wrapper } = await setup({ a: '' }, model => (
      <FormItem name="a" validateTrigger={validateTrigger as any}>
        <Input
          v-model:value={model.a}
          onBlur={() => {
            const value = model.a
            form.resetFields()
            write(form, model, value)
          }}
        />
      </FormItem>
    ))
    await wrapper.find('input').setValue('hello')
    await flush()
    await wrapper.find('input').trigger('blur')
    await flush()
    expect(model.a).toBe(touched ? 'hello' : '')
    expect(form.isFieldTouched('a')).toBe(touched)
  })
})
