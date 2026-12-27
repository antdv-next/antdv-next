import type { FormInstance } from '..'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { nextTick, reactive, ref, toRaw } from 'vue'
import Form, { FormItem } from '..'
import Input from '../../input'
import { matchNamePath } from '../utils/valueUtil'
import { mount } from '/@tests/utils'

async function flush() {
  await nextTick()
  await vi.advanceTimersByTimeAsync(50)
}

type Name = string | number | (string | number)[]

function setup(initial: Record<string, any>, names: Name[], formProps: any = {}) {
  const model = reactive<Record<string, any>>(initial)
  const form = ref<FormInstance>()
  const validator = vi.fn(async () => {
    throw new Error('BAD')
  })
  const wrapper = mount(() => (
    <Form ref={form} model={model} {...formProps}>
      {names.map((name, index) => (
        <FormItem key={index} name={name} rules={[{ validator }]}><i /></FormItem>
      ))}
    </Form>
  ))
  return { model, form: form.value!, validator, wrapper }
}

const changedNames = (mock: any) => mock.mock.calls.map(([changed]: any) => changed.map((field: any) => field.name.join('.')))

beforeEach(() => {
  vi.useFakeTimers()
})

afterEach(() => {
  vi.useRealTimers()
})

describe('setFieldsValue with a dotted key', () => {
  const createUsers = () => [{ first: 'a', last: 'A' }, { first: 'b', last: 'B' }]
  const names = [['users', 0, 'first'], ['users', 0, 'last'], ['users', 1, 'first'], ['users', 1, 'last']]

  it.each<[string, Name[]]>([
    ['with fields', names],
    ['without fields', []],
    ['with a field of the whole list', [...names, 'users']],
  ])('writes into a list %s', async (_, fieldNames) => {
    const { form, model } = setup({ users: createUsers() }, fieldNames)
    form.setFieldsValue({ 'users.0.first': 'x', 'users.1.last': 'y' })
    await flush()
    expect(model.users).toEqual([{ first: 'x', last: 'A' }, { first: 'b', last: 'y' }])
  })

  it('writes an item of a list of primitives', async () => {
    const { form, model } = setup({ list: ['a', 'b'] }, [['list', 0], ['list', 1]])
    form.setFieldsValue({ 'list.1': 'x' })
    await flush()
    expect(model.list).toEqual(['a', 'x'])
  })

  it('does not write into a list that is no container of fields', () => {
    const users = createUsers()
    const { form, model } = setup({ users }, ['users'])
    form.setFieldsValue({ 'users.0.first': 'x' })
    expect(model.users[0]).toEqual({ first: 'x', last: 'A' })
    expect(users).toEqual(createUsers())
  })

  it('keeps the other values of a class instance', () => {
    class User {
      first = 'a'
      last = 'A'
    }
    const user = new User()
    const { form, model } = setup({ user }, ['user'])
    form.setFieldsValue({ 'user.first': 'x' })
    expect({ ...model.user }).toEqual({ first: 'x', last: 'A' })
    expect(user.first).toBe('a')
  })

  it('still replaces a list that is given as a whole, and applies a later key to it', () => {
    const payload = [{ first: 'n' }]
    const { form, model } = setup({ users: createUsers() }, names)
    form.setFieldsValue({ 'users': payload, 'users.0.last': 'N' })
    expect(model.users).toEqual([{ first: 'n', last: 'N' }])
    expect(payload).toEqual([{ first: 'n' }])
  })

  it('still replaces a list by a plain object', () => {
    const { form, model } = setup({ value: ['a'] }, ['value'])
    form.setFieldsValue({ value: { 0: 'x' } })
    expect(toRaw(model.value)).toEqual({ 0: 'x' })
  })

  it('creates the containers that are missing', () => {
    const { form, model } = setup({ user: null }, [['user', 'name']])
    form.setFieldsValue({ 'user.name': 'x', 'other.a.b': 1 })
    expect(model).toEqual({ user: { name: 'x' }, other: { a: { b: 1 } } })
  })
})

describe('a string index matches a numeric name', () => {
  it('compares path units as strings', () => {
    expect(matchNamePath(['list', 0], ['list', '0'])).toBe(true)
    expect(matchNamePath(['list', '0'], ['list', 0])).toBe(true)
    expect(matchNamePath(['list', 0, 'a'], ['list', '0'], true)).toBe(true)
    expect(matchNamePath(['list', 0], ['list', '1'])).toBe(false)
    // A path that ends earlier has no unit there
    expect(matchNamePath(['list'], ['list', 'undefined'], true)).toBe(false)
  })

  it.each<[Name, Name]>([
    [['list', 0], 'list.0'],
    ['list.0', ['list', 0]],
  ])('name %j, called with %j', async (name, given) => {
    const { form, model, validator } = setup({ list: ['a'] }, [name])
    form.setFields([{ name: given as any, errors: ['GIVEN'] }])
    await flush()
    expect(form.getFieldError(name as any)).toEqual(['GIVEN'])
    expect(form.getFieldError(given as any)).toEqual(['GIVEN'])

    form.clearValidate([given as any])
    expect(form.getFieldError(name as any)).toEqual([])

    const error = await form.validateFields([given as any]).catch(e => e)
    expect(validator).toHaveBeenCalledTimes(1)
    expect(error.errorFields).toHaveLength(1)
    expect(error.values.list[0]).toBe('a')

    model.list[0] = 'b'
    await flush()
    expect(form.isFieldTouched(given as any)).toBe(true)
    form.resetFields([given as any])
    expect(model.list).toEqual(['a'])
  })
})

describe('two items with the same name', () => {
  function setupTwice(formProps: any = {}, second = ref(true)) {
    const model = reactive({ a: 'init' })
    const form = ref<FormInstance>()
    const validators = [1, 2].map(id => vi.fn(async (_: any, value: any) => {
      if (value !== 'init')
        throw new Error(`BAD ${id}`)
    }))
    const wrapper = mount(() => (
      <Form ref={form} model={model} {...formProps}>
        <FormItem name="a" rules={[{ validator: validators[0] }]}><Input v-model:value={model.a} /></FormItem>
        {second.value && <FormItem name="a" rules={[{ validator: validators[1] }]}><Input v-model:value={model.a} /></FormItem>}
      </Form>
    ))
    const texts = () => wrapper.findAll('.ant-form-item').map(item => /BAD \d|GIVEN/.exec(item.text())?.[0])
    return { model, form: form.value!, validators, wrapper, texts, second }
  }

  it('validates, clears and resets both', async () => {
    const { model, form, validators, wrapper, texts } = setupTwice()
    await wrapper.find('input').setValue('x')
    await flush()
    form.clearValidate()
    await flush()
    expect(texts()).toEqual([undefined, undefined])
    validators.forEach(validator => validator.mockClear())

    const error = await form.validateFields().catch(e => e)
    await flush()
    expect(validators.map(validator => validator.mock.calls.length)).toEqual([1, 1])
    expect(error.errorFields.map((field: any) => field.errors)).toEqual([['BAD 1'], ['BAD 2']])
    expect(texts()).toEqual(['BAD 1', 'BAD 2'])

    form.resetFields()
    await flush()
    expect(model.a).toBe('init')
    expect(texts()).toEqual([undefined, undefined])
    expect(form.isFieldsTouched()).toBe(false)
    // The reset itself is not validated by the second item either
    expect(validators.map(validator => validator.mock.calls.length)).toEqual([1, 1])

    await wrapper.find('input').setValue('y')
    await flush()
    expect(texts()).toEqual(['BAD 1', 'BAD 2'])
  })

  it('sets errors of both', async () => {
    const { form, texts } = setupTwice()
    form.setFields([{ name: 'a', errors: ['GIVEN'] }])
    await flush()
    expect(texts()).toEqual(['GIVEN', 'GIVEN'])
  })

  it('resets to the value of the first item, not the one the second was mounted with', async () => {
    const { model, form, validators, texts, second } = setupTwice({}, ref(false))
    model.a = 'x'
    await flush()
    second.value = true
    await flush()
    validators.forEach(validator => validator.mockClear())

    form.resetFields()
    await flush()
    expect(model.a).toBe('init')
    expect(form.isFieldsTouched()).toBe(false)
    expect(validators[1]).not.toHaveBeenCalled()
    expect(texts()).toEqual([undefined, undefined])
  })

  it('reaches the first item after the second is gone, whose value stays', async () => {
    const { model, form, validators, second } = setupTwice({ preserve: false })
    second.value = false
    await flush()
    expect(model.a).toBe('init')
    await form.validateFields()
    expect(validators.map(validator => validator.mock.calls.length)).toEqual([1, 0])
  })
})

describe('fieldsChange of the form methods', () => {
  const initial = () => ({ a: 'a', user: { name: 'n', age: 1 }, list: ['x', 'y'] })
  const names = ['a', ['user', 'name'], ['user', 'age'], ['list', 0], ['list', 1]]

  it.each<[string, (form: FormInstance) => void, string[][]]>([
    ['setFieldsValue', form => form.setFieldsValue({ a: 'a' }), [['a']]],
    ['setFieldsValue, nested', form => form.setFieldsValue({ user: { name: 'n' } }), [['user.name']]],
    ['setFieldsValue, dotted key', form => form.setFieldsValue({ 'list.1': 'y' }), [['list.1']]],
    ['setFieldsValue, without a field', form => form.setFieldsValue({ other: 1 }), []],
    ['setFields', form => form.setFields([{ name: 'a', errors: ['E'] }, { name: ['list', 0], value: 'x' }]), [['a', 'list.0']]],
    ['setFields, container', form => form.setFields([{ name: 'user', errors: ['E'] }]), []],
    ['setFields, without a field', form => form.setFields([{ name: 'other', value: 1 }]), []],
  ])('%s reports what was written', (_, call, expected) => {
    const onFieldsChange = vi.fn()
    const { form } = setup(initial(), names, { onFieldsChange })
    call(form)
    expect(changedNames(onFieldsChange)).toEqual(expected)
    onFieldsChange.mock.calls.forEach(([, all]) => expect(all).toHaveLength(names.length))
  })

  it.each<[string, (form: FormInstance) => void]>([
    ['setFieldsValue', form => form.setFieldsValue({ list: ['1', '2'] })],
    ['setFields', form => form.setFields([{ name: 'list', value: ['1', '2'] }])],
  ])('%s of a container reports the fields inside', (_, call) => {
    const onFieldsChange = vi.fn()
    const { form } = setup(initial(), names, { onFieldsChange })
    call(form)
    expect(changedNames(onFieldsChange)).toEqual([['list.0', 'list.1']])
  })
})

describe('setFields with touched', () => {
  it.each([false, true])('keeps touched: %s when the value changes', async (touched) => {
    const { form, model } = setup({ a: '' }, ['a'])
    form.setFields([{ name: 'a', value: 'x', touched }])
    await flush()
    expect(model.a).toBe('x')
    expect(form.isFieldTouched('a')).toBe(touched)

    form.setFields([{ name: 'a', value: 'y', touched }])
    await flush()
    expect(form.isFieldTouched('a')).toBe(touched)

    model.a = 'z'
    await flush()
    expect(form.isFieldTouched('a')).toBe(true)
  })

  it('counts a change of the user in the same tick', async () => {
    const { form, model } = setup({ a: '' }, ['a'])
    form.setFields([{ name: 'a', value: 'x', touched: false }])
    model.a = 'y'
    await flush()
    expect(form.isFieldTouched('a')).toBe(true)
  })
})

describe('resetFields in the tick in which a row was removed', () => {
  function setupRows(initial: any[], getName: (index: number) => (string | number)[]) {
    let id = 0
    const model = reactive({ list: initial })
    const keys = ref(initial.map(() => id++))
    const form = ref<FormInstance>()
    mount(() => (
      <Form ref={form} model={model}>
        {keys.value.map((key, index) => <FormItem key={key} name={getName(index)}><i /></FormItem>)}
      </Form>
    ))
    const remove = (index: number) => {
      model.list.splice(index, 1)
      keys.value.splice(index, 1)
    }
    return { model, form: form.value!, remove }
  }

  it.each([0, 1, 2])('adds no row to a list of objects when row %i is removed', async (index) => {
    const { model, form, remove } = setupRows([0, 1, 2].map(id => ({ id, name: 'init' })), i => ['list', i, 'name'])
    model.list.forEach(row => row.name = 'changed')
    await flush()
    remove(index)
    form.resetFields()
    const expected = [0, 1, 2].filter(id => id !== index).map(id => ({ id, name: 'init' }))
    expect(model.list).toEqual(expected)
    await flush()
    expect(model.list).toEqual(expected)
  })

  it.each([['a', 'b'], [undefined, undefined]])('adds no row to a list of %s', async (...values) => {
    const { model, form, remove } = setupRows(values, i => ['list', i])
    remove(1)
    form.resetFields()
    await flush()
    expect(model.list).toHaveLength(1)
  })

  it('adds no row when all rows are removed, which had no values', async () => {
    const { model, form, remove } = setupRows([{}, {}], i => ['list', i, 'name'])
    remove(1)
    remove(0)
    form.resetFields()
    await flush()
    expect(model.list).toEqual([])
  })

  it('restores the values of fields that stay mounted', async () => {
    const { model, form } = setup({ range: ['a', 'b'] }, [['range', 0], ['range', 1]])
    model.range = []
    form.resetFields()
    await flush()
    expect(model.range).toEqual(['a', 'b'])
    expect(form.isFieldsTouched()).toBe(false)

    model.range = []
    await flush()
    form.resetFields()
    expect(model.range).toEqual(['a', 'b'])
  })
})
