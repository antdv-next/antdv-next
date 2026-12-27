import type { FormInstance } from '..'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { nextTick, reactive, ref, shallowReactive, shallowRef, watch, watchEffect, withMemo } from 'vue'
import Form, { FormItem } from '..'
import { Col, Row } from '../../grid'
import Input from '../../input'
import InputNumber from '../../input-number'
import Select from '../../select'
import Space from '../../space'
import Tooltip from '../../tooltip'
import { mount } from '/@tests/utils'

async function flush() {
  await nextTick()
  await vi.advanceTimersByTimeAsync(50)
}

type Setter = (form: FormInstance, name: any, value: any) => void
const setters: [string, Setter][] = [
  ['setFieldValue', (form, name, value) => form.setFieldValue(name, value)],
  ['setFieldsValue', (form, name, value) => form.setFieldsValue({ [name]: value })],
  ['setFields', (form, name, value) => form.setFields([{ name, value }])],
]

function setup(render: (model: any, set: (value: any) => void) => any, setValue: Setter = setters[0]![1], initial: any = 'aaa') {
  const model = reactive<any>({ a: initial })
  const formRef = ref<FormInstance>()
  const calls: any[] = []
  const validator = async (_: any, value: any) => {
    calls.push(value)
    if (value.length < 3)
      throw new Error('BAD')
  }
  const wrapper = mount(() => (
    <Form ref={formRef} model={model}>
      <FormItem name="a" rules={[{ validator }]}>
        {render(model, value => setValue(formRef.value!, 'a', value))}
      </FormItem>
    </Form>
  ))
  return { calls, model, form: formRef.value!, wrapper, error: () => formRef.value!.getFieldError('a').join() }
}

beforeEach(() => {
  vi.useFakeTimers()
})

afterEach(() => {
  vi.useRealTimers()
})

describe('a form method called in an event of the control counts as user input', () => {
  const layouts: [string, (control: any) => any][] = [
    ['as the only child', control => control],
    ['next to an icon', control => [control, <i />]],
    ['in a div', control => <div>{control}</div>],
    ['in nested elements with siblings', control => [<b />, <div><span>{[control, <i />]}</span></div>]],
    ['in a fragment', control => <>{[control]}</>],
    ['in a Space', control => <Space>{control}</Space>],
    ['in the slot of a slot', control => <Row><Col>{() => <Tooltip title="tip">{{ default: () => control }}</Tooltip>}</Col></Row>],
  ]

  describe.each(layouts)('%s', (_, layout) => {
    it.each(setters)('update:value: %s', async (_, setValue) => {
      const { calls, error, model, wrapper } = setup((model, set) => layout(<Input value={model.a} onUpdate:value={set} />), setValue)
      await wrapper.find('input').setValue('x')
      await flush()

      expect(model.a).toBe('x')
      expect(calls).toEqual(['x'])
      expect(error()).toBe('BAD')
    })

    it('still does not validate a value that is set outside of an event', async () => {
      const { calls, error, form, wrapper } = setup((model, set) => layout(<Input value={model.a} onUpdate:value={set} />))
      await wrapper.find('input').setValue('x')
      await flush()
      calls.length = 0
      form.setFieldValue('a', 'y')
      await flush()

      expect(calls).toEqual([])
      expect(error()).toBe('')
    })

    it('trims on blur', async () => {
      const { calls, error, wrapper } = setup((model, set) => layout(
        <Input v-model:value={model.a} onBlur={() => set(model.a.trim())} />,
      ))
      await wrapper.find('input').setValue('x  ')
      await flush()
      expect(error()).toBe('')
      await wrapper.find('input').trigger('blur')
      await flush()

      expect(calls).toEqual(['x  ', 'x'])
      expect(error()).toBe('BAD')
    })
  })

  it.each(setters)('native input with `input`: %s', async (_, setValue) => {
    const { calls, error, wrapper } = setup((model, set) => <input value={model.a} onInput={(e: any) => set(e.target.value)} />, setValue)
    await wrapper.find('input').setValue('x')
    await flush()

    expect(calls).toEqual(['x'])
    expect(error()).toBe('BAD')
  })

  it.each(setters)('Input with `input`: %s', async (_, setValue) => {
    const { calls, wrapper } = setup((model, set) => <Input value={model.a} onInput={(e: any) => set(e.target.value)} />, setValue)
    await wrapper.find('input').setValue('x')
    await flush()

    expect(calls).toEqual(['x'])
  })

  it.each(setters)('Input with `pressEnter`: %s', async (_, setValue) => {
    const { calls, wrapper } = setup((model, set) => <Input v-model:value={model.a} onPressEnter={() => set('x')} />, setValue)
    await wrapper.find('input').trigger('keydown', { key: 'Enter' })
    await flush()

    expect(calls).toEqual(['x'])
  })

  it.each(setters)('Select with `select`: %s', async (_, setValue) => {
    const { calls, wrapper } = setup((model, set) => (
      <Select value={model.a} open options={[{ value: 'x' }, { value: 'yyy' }]} getPopupContainer={(node: any) => node.parentNode} onSelect={set} />
    ), setValue)
    await flush()
    wrapper.findComponent(Select).vm.$emit('select', 'x', { value: 'x' })
    await flush()

    expect(calls).toEqual(['x'])
  })

  it.each(setters)('does not count the click on a button that fills the field: %s', async (_, setValue) => {
    const { calls, error, model, wrapper } = setup((model, set) => [
      <Input v-model:value={model.a} />,
      <button type="button" onClick={() => set('x')} />,
    ], setValue)
    await wrapper.find('button').trigger('click')
    await flush()

    expect(model.a).toBe('x')
    expect(calls).toEqual([])
    expect(error()).toBe('')
  })

  it('Select with `deselect` and InputNumber with `step`', async () => {
    const select = setup((model, set) => <Select mode="multiple" value={model.a} onDeselect={() => set([])} />, undefined, ['x', 'y', 'z'])
    select.wrapper.findComponent(Select).vm.$emit('deselect', 'x')
    await flush()
    expect(select.calls).toEqual([[]])

    const number = setup((model, set) => <InputNumber value={model.a.length} onStep={() => set('x')} />)
    await number.wrapper.find('.ant-input-number-action-up').trigger('mousedown')
    await flush()
    expect(number.calls).toEqual(['x'])
  })

  it('does not count a value set by code right after an event whose listener wrote nothing', async () => {
    const { calls, form, wrapper } = setup(model => <Input v-model:value={model.a} onBlur={() => {}} onKeydown={() => {}} />)
    wrapper.find('input').trigger('keydown', { key: 'a' })
    wrapper.find('input').trigger('blur')
    form.setFieldValue('a', 'x')
    await flush()

    expect(calls).toEqual([])
  })

  it('keeps several listeners of one event apart', async () => {
    const log: string[] = []
    const errorHandler = vi.fn()
    const listeners = [
      (event: Event) => {
        log.push('first')
        event.stopImmediatePropagation()
      },
      () => log.push('second'),
    ]
    const model = reactive({ a: 'aaa' })
    const updates = [() => {
      throw new Error('user')
    }, (value: string) => {
      model.a = value
    }]
    const wrapper = mount(() => (
      <Form model={model}>
        <FormItem name="a">
          <div><Input value={model.a} {...{ 'onUpdate:value': updates } as any} /></div>
        </FormItem>
        <FormItem name="a"><input class="native" {...{ onKeydown: listeners } as any} /></FormItem>
      </Form>
    ), { global: { config: { errorHandler } } })
    await wrapper.find('.native').trigger('keydown', { key: 'Enter' })
    expect(log).toEqual(['first'])

    await wrapper.find('input').setValue('x')
    expect(errorHandler).toHaveBeenCalledTimes(1)
    expect(model.a).toBe('x')
  })

  it('passes props that only look like listeners', () => {
    const Control = (props: any) => <i>{[typeof props.onSearchable, typeof props.onSelectOptions, typeof props.onKeyboard].join()}</i>
    Control.props = ['onSearchable', 'onSelectOptions', 'onKeyboard']
    const { wrapper } = setup(() => <Control onSearchable={true} onSelectOptions={{ a: 1 }} onKeyboard="qwerty" />)
    expect(wrapper.find('i').text()).toBe('boolean,object,string')
  })

  it('works for an item that gets its name later', async () => {
    const model = reactive({ a: 'aaa' })
    const name = ref<string>()
    const formRef = ref<FormInstance>()
    const validator = vi.fn(async () => {})
    // Like a template, which keeps the listener of the first render
    const onInput = (event: any) => formRef.value!.setFieldValue('a', event.target.value)
    const wrapper = mount(() => (
      <Form ref={formRef} model={model}>
        <FormItem name={name.value} rules={[{ validator }]}><div><input value={model.a} onInput={onInput} /></div></FormItem>
      </Form>
    ))
    name.value = 'a'
    await flush()
    validator.mockClear()
    await wrapper.find('input').setValue('x')
    await flush()
    expect(validator).toHaveBeenCalledTimes(1)
  })

  it('leaves a props object of the user alone and calls its listeners once', async () => {
    const onChange = vi.fn()
    const inputProps = { onChange, 'onUpdate:value': vi.fn() }
    const before = { ...inputProps }
    const { model, wrapper } = setup(model => <div title={model.a}><Input {...inputProps} /></div>)
    // Render a few times
    model.a = 'bbb'
    await flush()
    model.a = 'ccc'
    await flush()
    await wrapper.find('input').setValue('x')
    await flush()

    expect(inputProps).toEqual(before)
    expect(onChange).toHaveBeenCalledTimes(1)
    expect(inputProps['onUpdate:value']).toHaveBeenCalledTimes(1)
  })

  it('keeps the listeners when only the item renders again', async () => {
    const onBlur = vi.fn()
    const onFocus = vi.fn()
    const { form, wrapper } = setup(() => <Input value="a" onBlur={onBlur} onFocus={onFocus} />)
    for (let count = 1; count <= 3; count += 1) {
      form.setFields([{ name: 'a', errors: [`E${count}`] }])
      await flush()
      await wrapper.find('input').trigger('focus')
      await wrapper.find('input').trigger('blur')
      expect(onFocus).toHaveBeenCalledTimes(count)
      expect(onBlur).toHaveBeenCalledTimes(count)
    }
  })

  it('does not wrap the listeners of a cached node again', async () => {
    const onInput = vi.fn()
    const cache: any[] = []
    const { model, wrapper } = setup(model => [
      withMemo([], () => <input onInput={onInput} />, cache, 0),
      <b>{model.a}</b>,
    ])
    model.a = 'bbb'
    await flush()
    model.a = 'ccc'
    await flush()
    await wrapper.find('input').setValue('x')

    expect(onInput).toHaveBeenCalledTimes(1)
  })

  it('does not render the control again when only the item renders', async () => {
    const onRender = vi.fn()
    const Control = (props: any) => {
      onRender()
      return <input value={props.value} />
    }
    Control.props = ['value']
    const onChange = () => {}
    const tick = shallowRef(0)
    const { wrapper } = setup(() => [<Control value="a" onChange={onChange} />, <b>{tick.value}</b>])
    const count = onRender.mock.calls.length
    tick.value += 1
    await flush()

    expect(wrapper.find('b').text()).toBe('1')
    expect(onRender).toHaveBeenCalledTimes(count)
  })
})

describe('rows with a key', () => {
  interface Row { id: number, first: string, last: string }

  function setupRows(init: string[], parent: 'none' | 'one' = 'none') {
    const model = reactive<{ users: Row[] }>({ users: init.map((first, id) => ({ id, first, last: `last${id}` })) })
    const formRef = ref<FormInstance>()
    const calls: string[] = []
    const validator = async ({ field }: any, value: any) => {
      calls.push(`${field}=${value}`)
      if (!value || value.length < 3)
        throw new Error(`BAD ${value}`)
    }
    const renderRows = () => model.users.map((user, index) => (
      <div key={user.id}>
        <FormItem noStyle={parent === 'one'} name={['users', index, 'first']} rules={[{ validator }]}>
          <Input v-model:value={user.first} />
        </FormItem>
      </div>
    ))
    const wrapper = mount(() => (
      <Form ref={formRef} model={model}>
        {parent === 'one' ? <FormItem label="Users">{renderRows()}</FormItem> : renderRows()}
      </Form>
    ))
    const form = formRef.value!
    return {
      calls,
      model,
      form,
      wrapper,
      errors: () => model.users.map((_, index) => form.getFieldError(['users', index, 'first']).join()),
      shown: () => wrapper.findAll('.ant-form-item-explain-error').map(node => node.text()),
    }
  }

  type Set = (form: FormInstance, model: { users: Row[] }, index: number, value: string) => void
  const rowSetters: [string, Set][] = [
    ['setFieldValue', (form, _, index, value) => form.setFieldValue(['users', index, 'first'], value)],
    ['setFieldsValue', (form, model, index, value) => form.setFieldsValue({
      users: model.users.map((user, i) => (i === index ? { ...user, first: value } : user)),
    })],
    ['setFields', (form, _, index, value) => form.setFields([{ name: ['users', index, 'first'], value }])],
  ]
  const changes: [string, (users: Row[]) => void][] = [
    ['unshift', users => users.unshift({ id: 9, first: '', last: '' })],
    ['splice', users => users.splice(0, 1)],
    ['reverse', users => users.reverse()],
  ]

  describe.each(changes)('%s in the same tick as a form method', (_, change) => {
    it.each(rowSetters)('does not validate after %s of one row', async (_, set) => {
      const { calls, errors, form, model } = setupRows(['aaa', 'bbb', 'ccc', 'ddd'])
      set(form, model, 2, 'x')
      change(model.users)
      await flush()

      expect(model.users.map(user => user.first)).toContain('x')
      expect(calls).toEqual([])
      expect(errors().join('')).toBe('')
    })

    it.each(rowSetters)('does not validate before %s of all rows', async (_, set) => {
      const { calls, errors, form, model } = setupRows(['aaa', 'bbb', 'ccc', 'ddd'])
      change(model.users)
      model.users.forEach((_, index) => set(form, model, index, `x${index}`))
      await flush()

      expect(model.users.map(user => user.first)).toEqual(model.users.map((_, index) => `x${index}`))
      expect(calls).toEqual([])
      expect(errors().join('')).toBe('')
    })

    it.each(rowSetters)('still validates the row that the user changed before %s of another row', async (_, set) => {
      // Equal values: the row can only be told apart by its object
      const { calls, form, model, wrapper } = setupRows(['aaa', 'aaa', 'aaa', 'aaa'])
      const input = wrapper.findAll('input')[2]!
      const row = model.users[2]!
      input.setValue('u')
      change(model.users)
      set(form, model, model.users.findIndex(user => user.id === row.id) === 0 ? 1 : 0, 'zzz')
      await flush()

      const index = model.users.findIndex(user => user.id === 2)
      expect(model.users[index]!.first).toBe('u')
      expect(calls).toEqual([`users.${index}.first=u`])
    })
  })

  // The worst mistake: a value of the user that is taken for one of a form method
  it.each<[string, string[], (form: FormInstance, model: { users: Row[] }) => void, string[]]>([
    ['the value of the row that was there', ['a', ''], (form, model) => {
      form.setFieldValue('users', [...model.users].reverse())
      model.users[0]!.first = 'a'
    }, ['users.0.first=a']],
    ['after a row was inserted', ['a', 'b'], (form, model) => {
      form.setFieldValue('users', [{ id: 9, first: 'new', last: '' }, ...model.users])
      model.users[2]!.first = 'q'
    }, ['users.2.first=q']],
    ['between two form methods, the first moves the rows', ['a', 'b'], (form, model) => {
      form.setFieldValue('users', [...model.users].reverse())
      model.users[1]!.first = 'x'
      form.setFieldValue(['users', 0, 'first'], 'x')
    }, ['users.1.first=x']],
    ['before a form method, with a row removed in between', ['b', 'b', 'b'], (form, model) => {
      model.users[1]!.first = 'x'
      model.users.shift()
      form.setFieldValue('users', model.users.map(user => ({ ...user })))
    }, ['users.0.first=x']],
  ])('validates what the user enters in the same tick: %s', async (_, init, run, expected) => {
    const { calls, form, model } = setupRows(init)
    run(form, model)
    await flush()
    expect(calls).toEqual(expect.arrayContaining(expected))
  })

  it('validates the user input after the list was set in the tick before', async () => {
    const { calls, form, model } = setupRows(['aaa', 'bbb'])
    form.setFieldValue('users', model.users.map(user => ({ ...user })))
    await nextTick()
    model.users[1]!.first = 'q'
    form.setFieldValue(['users', 0, 'last'], 'z')
    await flush()
    expect(calls).toEqual(['users.1.first=q'])
  })

  it('one parent keeps the error of a row when another one is removed and the next one is changed', async () => {
    const { form, shown } = setupRows(['a', 'b', 'c'], 'one')
    form.validateFields().catch(() => {})
    await flush()
    form.setFieldValue('users', [{ id: 1, first: 'bb', last: '' }, { id: 2, first: 'c', last: '' }])
    await flush()
    expect(shown()).toEqual(['BAD c'])
  })

  it.each(changes)('one parent shows the errors of all rows that are left: %s', async (_, change) => {
    const { errors, form, model, shown } = setupRows(['a', 'b', 'c'], 'one')
    form.validateFields().catch(() => {})
    await flush()
    expect(shown()).toEqual(['BAD a', 'BAD b', 'BAD c'])
    change(model.users)
    await flush()

    const left = errors().filter(Boolean)
    expect(left).toHaveLength(model.users.filter(user => user.first).length)
    expect(shown().sort()).toEqual(left.sort())
  })

  it('one parent drops the error of the last row', async () => {
    const { form, model, shown } = setupRows(['a', 'b'], 'one')
    form.validateFields().catch(() => {})
    await flush()
    model.users.pop()
    await flush()
    expect(shown()).toEqual(['BAD a'])
    model.users.pop()
    await flush()
    expect(shown()).toEqual([])
  })
})

describe('a derived value of every row', () => {
  it.each<[string, (model: any) => any, boolean]>([
    ['a deep watcher', model => () => model.rows, true],
    ['a getter that returns an array', model => () => [model.rows[0].price, model.rows], false],
  ])('ends when it is set in %s', async (_, getSource, deep) => {
    const model = reactive({ rows: [{ price: 1, count: 2, total: 2 }, { price: 3, count: 4, total: 12 }] })
    const formRef = ref<FormInstance>()
    const validator = vi.fn(async () => {})
    mount(() => (
      <Form ref={formRef} model={model}>
        {model.rows.map((_, index) => <FormItem name={['rows', index, 'total']} rules={[{ validator }]}><i /></FormItem>)}
      </Form>
    ))
    let runs = 0
    const stop = watch(getSource(model), () => {
      runs += 1
      if (runs > 20)
        return
      model.rows.forEach((row, index) => formRef.value!.setFieldValue(['rows', index, 'total'], row.price * row.count))
    }, { deep })
    model.rows[0]!.price = 5
    await flush()
    stop()

    expect(model.rows.map(row => row.total)).toEqual([10, 12])
    expect(runs).toBeLessThan(5)
    expect(validator).not.toHaveBeenCalled()
  })

  it('does not depend on the value that an effect sets', async () => {
    const model = reactive({ user: { name: 'a' } })
    const source = ref('b')
    const formRef = ref<FormInstance>()
    mount(() => <Form ref={formRef} model={model}><FormItem name={['user', 'name']}><i /></FormItem></Form>)
    const run = vi.fn(() => formRef.value!.setFieldValue(['user', 'name'], source.value))
    const stop = watchEffect(run)
    model.user.name = 'c'
    await flush()
    stop()

    expect(run).toHaveBeenCalledTimes(1)
    expect(model.user.name).toBe('c')
  })

  it('still updates a view of a container that is not reactive', async () => {
    const model = shallowReactive({ user: { name: 'a' } })
    const formRef = ref<FormInstance>()
    const wrapper = mount(() => <Form ref={formRef} model={model}><FormItem name={['user', 'name']}><b>{model.user.name}</b></FormItem></Form>)
    model.user.name = 'c'
    formRef.value!.setFieldValue(['user', 'name'], 'c')
    await flush()
    expect(wrapper.find('b').text()).toBe('c')
  })

  it('does not stop a watcher that a listener creates', async () => {
    const model = reactive({ a: '' })
    const source = ref(0)
    const formRef = ref<FormInstance>()
    const run = vi.fn()
    let stop: (() => void) | undefined
    const onFieldsChange = () => {
      stop ??= watch(source, run)
    }
    mount(() => <Form ref={formRef} model={model} onFieldsChange={onFieldsChange}><FormItem name="a"><i /></FormItem></Form>)
    formRef.value!.setFieldValue('a', 'x')
    await flush()
    source.value += 1
    await flush()
    stop!()
    expect(run).toHaveBeenCalledTimes(1)
  })

  it('still creates a key for undefined', async () => {
    const model = reactive<any>({ user: {} })
    const formRef = ref<FormInstance>()
    mount(() => <Form ref={formRef} model={model}><FormItem name={['user', 'name']}><i /></FormItem></Form>)
    formRef.value!.setFieldValue(['user', 'name'], undefined)

    expect(Object.keys(model.user)).toEqual(['name'])
  })
})
