import type { FormInstance } from '..'
import { cloneDeep } from 'es-toolkit'
import { describe, expect, it, vi } from 'vitest'
import { computed, nextTick, reactive, ref, shallowReactive, toRaw, watch } from 'vue'
import Form, { FormItem } from '..'
import { setModelValue, setValue } from '../utils/valueUtil'
import { mount } from '/@tests/utils'

function createCountingModel(count: number) {
  const writes: PropertyKey[] = []
  const reads: PropertyKey[] = []
  const raw = Object.fromEntries(Array.from({ length: count }, (_, i) => [`f${i}`, 'init']))
  const model = reactive<Record<string, any>>(new Proxy(raw, {
    get(target, key, receiver) {
      if (key in target)
        reads.push(key)
      return Reflect.get(target, key, receiver)
    },
    set(target, key, value, receiver) {
      writes.push(key)
      return Reflect.set(target, key, value, receiver)
    },
  }))
  return { model, reads, writes }
}

function mountFields(model: Record<string, any>, names: (string | number)[][], onFieldsChange?: () => void) {
  const formRef = ref<FormInstance>()
  mount(() => (
    <Form ref={formRef} model={model} onFieldsChange={onFieldsChange}>
      {names.map(name => <FormItem key={name.join('.')} name={name}><input /></FormItem>)}
    </Form>
  ))
  return formRef
}

describe('form model writes', () => {
  it.each([10, 40])('writes every field once on reset and setFields (%i fields)', async (count) => {
    const { model, reads, writes } = createCountingModel(count)
    const names = Object.keys(model).map(name => [name])
    const formRef = mountFields(model, names)
    for (const [name] of names) {
      model[name!] = 'changed'
    }
    await nextTick()

    writes.length = 0
    reads.length = 0
    formRef.value!.resetFields()
    expect(writes).toHaveLength(count)
    expect(reads.length).toBeLessThanOrEqual(count * 4)
    expect(Object.values(model)).toEqual(Array.from({ length: count }, () => 'init'))
    await nextTick()

    writes.length = 0
    formRef.value!.setFields(names.map(name => ({ name, value: 'server', errors: ['bad'] })) as any)
    expect(writes).toHaveLength(count)
    expect(Object.values(model)).toEqual(Array.from({ length: count }, () => 'server'))
    expect(formRef.value!.getFieldsError()[count - 1]!.errors).toEqual(['bad'])
  })

  it('does not copy a list for each of its rows on reset', async () => {
    const model = reactive({ users: Array.from({ length: 10 }, (_, i) => ({ name: `n${i}`, age: i })) })
    const names = model.users.flatMap((_, i) => [['users', i, 'name'], ['users', i, 'age']])
    const formRef = mountFields(model, names)
    model.users.forEach((user) => {
      user.name = 'changed'
      user.age = -1
    })
    await nextTick()

    const lists = new Set<any>()
    watch(() => model.users, users => lists.add(toRaw(users)), { flush: 'sync' })
    formRef.value!.resetFields()

    expect(lists.size).toBe(2)
    expect(model.users).toEqual(Array.from({ length: 10 }, (_, i) => ({ name: `n${i}`, age: i })))
  })

  it('hands setters and sync watchers of a container all writes of a batch', () => {
    const names = [['user', 'name'], ['user', 'age'], ['user', 'address', 'city'], ['user', 'address', 'zip'], ['users', 0, 'name'], ['users', 1, 'name']]
    const createState = (value: string) => ({
      user: { name: value, age: value, address: { city: value, zip: value } },
      users: [{ name: value }, { name: value }],
    })
    const state = reactive<Record<string, any>>(createState('init'))
    const written: Record<string, any> = {}
    // A model whose keys are written by the user, e.g. to emit `update:xxx`
    const model = reactive<Record<string, any>>({})
    Object.keys(state).forEach((key) => {
      model[key] = computed({
        get: () => state[key],
        set: (value) => {
          written[key] = cloneDeep(value)
          state[key] = value
        },
      })
    })
    const watched: Record<string, any> = {}
    watch(() => state.user, value => watched.user = cloneDeep(value), { flush: 'sync' })
    watch(() => state.user.address, value => watched.address = cloneDeep(value), { flush: 'sync' })
    const formRef = mountFields(model, names)

    formRef.value!.setFields(names.map(name => ({ name, value: 'server' })) as any)
    expect(written).toEqual(createState('server'))
    expect(watched).toEqual({ user: createState('server').user, address: createState('server').user.address })

    formRef.value!.resetFields()
    expect(state).toEqual(createState('init'))
    expect(written).toEqual(createState('init'))
    expect(watched).toEqual({ user: createState('init').user, address: createState('init').user.address })
  })

  it('keeps named values written into an array container', async () => {
    // e.g. PHP encodes an empty object as `[]`
    const model = reactive<any>({ user: [] })
    const formRef = mountFields(model, [['user', 'name'], ['user', 'age']])
    formRef.value!.setFields([
      { name: ['user', 'name'], value: 'Jack' },
      { name: ['user', 'age'], value: 18 },
    ] as any)
    await nextTick()
    expect(model.user.age).toBe(18)
    expect(formRef.value!.getFieldValue(['user', 'age'])).toBe(18)
  })

  it('never writes into containers the user holds elsewhere', async () => {
    const jack = { name: 'Jack', age: 1 }
    const users = [jack, { name: 'Lucy', age: 2 }]
    const model = reactive({ users })
    const formRef = mountFields(model, [['users', 0, 'name'], ['users', 0, 'age'], ['users', 1, 'name']])
    await nextTick()

    formRef.value!.setFieldValue(['users', 0, 'name'], 'A')
    expect(model.users[0]!.name).toBe('A')
    formRef.value!.setFields([
      { name: ['users', 0, 'name'], value: 'B' },
      { name: ['users', 0, 'age'], value: 9 },
    ] as any)
    expect(model.users[0]).toEqual({ name: 'B', age: 9 })

    const held = toRaw(model.users)
    formRef.value!.resetFields()
    expect(model.users[0]).toEqual({ name: 'Jack', age: 1 })
    expect(held[0]).toEqual({ name: 'B', age: 9 })
    expect(users).toEqual([{ name: 'Jack', age: 1 }, { name: 'Lucy', age: 2 }])
    expect(jack).toEqual({ name: 'Jack', age: 1 })
  })

  it('does not write into a value adopted by an earlier item of setFields', () => {
    const user = { name: 'Jack' }
    const model = reactive<any>({ user: {} })
    const formRef = mountFields(model, [['user', 'name']])
    formRef.value!.setFields([
      { name: 'user', value: user },
      { name: ['user', 'name'], value: 'Lucy' },
    ] as any)
    expect(model.user.name).toBe('Lucy')
    expect(user).toEqual({ name: 'Jack' })
  })

  it('notifies non-deep watchers of the parent container', async () => {
    const model = reactive({ user: { name: 'Jack' } })
    const formRef = mountFields(model, [['user', 'name']])
    const onUser = vi.fn()
    const onModel = vi.fn()
    watch(() => model.user, onUser)
    watch(model, onModel)

    formRef.value!.setFieldValue(['user', 'name'], 'Lucy')
    await nextTick()
    expect(onUser).toHaveBeenCalledTimes(1)
    expect(onModel).toHaveBeenCalledTimes(1)

    formRef.value!.resetFields()
    await nextTick()
    expect(onUser).toHaveBeenCalledTimes(2)
    expect(onModel).toHaveBeenCalledTimes(2)
  })

  it('notifies readers of a shallow reactive model for every write of a batch', () => {
    const model = shallowReactive<any>({ user: { name: '', age: 0 } })
    const formRef = mountFields(model, [['user', 'name'], ['user', 'age']])
    const text = computed(() => `${model.user.name}-${model.user.age}`)
    const seen: string[] = []
    watch(text, value => seen.push(value), { flush: 'sync' })
    formRef.value!.setFields([
      { name: ['user', 'name'], value: 'Jack' },
      { name: ['user', 'age'], value: 18 },
    ] as any)
    expect(seen).toEqual(['Jack-0', 'Jack-18'])
  })

  it.each<[any, (string | number)[]]>([
    [{}, ['a']],
    [{}, ['a', 'b', 'c']],
    [{}, ['a', 0, 'c']],
    [{ a: null }, ['a', 1]],
    [{ a: [1, 2] }, ['a', 1]],
    [{ a: [{ b: 1 }], c: 1 }, ['a', 0, 'b']],
    [{ a: 1 }, ['a', 'b']],
  ])('creates containers like `setValue` (%j, %j)', (source, path) => {
    const model = reactive(structuredClone(source))
    setModelValue(model, path, 'x')
    expect(model).toEqual(setValue(source, path, 'x'))
  })
})
