import type { FormInstance } from '..'
import { describe, expect, it } from 'vitest'
import { nextTick, reactive, ref, toRaw } from 'vue'
import Form, { FormItem } from '..'
import { RadioGroup } from '../../radio'
import { mount } from '/@tests/utils'

function createApple() {
  return { id: 1, name: 'Apple', color: 'red', tags: ['sweet', 'crisp'], meta: { origin: 'CN' } }
}

function createPear() {
  return { id: 2, name: 'Pear', tags: ['juicy'], meta: { season: 'fall' } }
}

describe('form setFieldsValue on object field values', () => {
  it('merges into a new object and never mutates the current or the payload value', async () => {
    const formRef = ref<FormInstance>()
    const apple = createApple()
    const pear = createPear()
    const model = reactive<{ fruit: Record<string, any> }>({ fruit: apple })
    const options = [
      { label: 'Apple', value: apple },
      { label: 'Pear', value: pear },
    ]

    mount(() => (
      <Form ref={formRef} model={model}>
        <FormItem name="fruit" label="Fruit">
          <RadioGroup
            value={model.fruit}
            options={options}
            onUpdate:value={(val: any) => {
              model.fruit = val
            }}
          />
        </FormItem>
      </Form>
    ))

    formRef.value!.setFieldsValue({ fruit: pear })
    await nextTick()

    expect(apple).toEqual(createApple())
    expect(pear).toEqual(createPear())
    // Same result as antd's merge: plain objects merge, arrays are replaced.
    expect(model.fruit).toEqual({
      id: 2,
      name: 'Pear',
      color: 'red',
      tags: ['juicy'],
      meta: { origin: 'CN', season: 'fall' },
    })
    expect(toRaw(model.fruit)).not.toBe(apple)
    expect(toRaw(model.fruit)).not.toBe(pear)
    expect(toRaw(model.fruit.meta)).not.toBe(apple.meta)
    expect(toRaw(model.fruit.meta)).not.toBe(pear.meta)
    expect(toRaw(model.fruit.tags)).not.toBe(pear.tags)
  })

  it('keeps sibling keys on a partial update of an object-valued field', async () => {
    const formRef = ref<FormInstance>()
    const address = { province: 'Zhejiang', city: 'Hangzhou' }
    const model = reactive<{ address: Record<string, any> }>({ address })

    mount(() => (
      <Form ref={formRef} model={model}>
        <FormItem name="address" label="Address">
          <input />
        </FormItem>
      </Form>
    ))

    formRef.value!.setFieldsValue({ address: { city: 'Ningbo' } })
    await nextTick()

    expect(model.address).toEqual({ province: 'Zhejiang', city: 'Ningbo' })
    expect(address).toEqual({ province: 'Zhejiang', city: 'Hangzhou' })
    expect(toRaw(model.address)).not.toBe(address)
  })

  it('keeps the identity of a container of fields while merging its field values', async () => {
    const formRef = ref<FormInstance>()
    const apple = createApple()
    const pear = createPear()
    const model = reactive({
      user: { name: 'A', age: 18, fruit: apple as Record<string, any> },
    })
    const user = model.user

    mount(() => (
      <Form ref={formRef} model={model}>
        <FormItem name={['user', 'name']} label="Name">
          <input />
        </FormItem>
        <FormItem name={['user', 'age']} label="Age">
          <input />
        </FormItem>
        <FormItem name={['user', 'fruit']} label="Fruit">
          <input />
        </FormItem>
      </Form>
    ))

    formRef.value!.setFieldsValue({ user: { name: 'x', fruit: pear } })
    await nextTick()

    expect(model.user).toBe(user)
    expect(model.user.name).toBe('x')
    expect(model.user.age).toBe(18)
    expect(model.user.fruit).toEqual({ ...createApple(), ...createPear(), meta: { origin: 'CN', season: 'fall' } })
    expect(apple).toEqual(createApple())
    expect(pear).toEqual(createPear())
  })

  it.each([
    { name: 'nested object', values: { order: { fruit: createPear() } } },
    { name: 'dotted field name', values: { 'order.fruit': createPear() } },
  ])('merges a nested object field set through a $name without mutating it', async ({ values }) => {
    const formRef = ref<FormInstance>()
    const apple = createApple()
    const order = { fruit: apple as Record<string, any>, note: 'keep' }
    const model = reactive({ order })
    const orderProxy = model.order

    mount(() => (
      <Form ref={formRef} model={model}>
        <FormItem name={['order', 'fruit']} label="Fruit">
          <input />
        </FormItem>
        <FormItem name={['order', 'note']} label="Note">
          <input />
        </FormItem>
      </Form>
    ))

    formRef.value!.setFieldsValue(values)
    await nextTick()

    expect(apple).toEqual(createApple())
    expect(values).toEqual(
      'order.fruit' in values ? { 'order.fruit': createPear() } : { order: { fruit: createPear() } },
    )
    expect(model.order).toBe(orderProxy)
    expect(model.order.note).toBe('keep')
    expect(model.order.fruit).toEqual({ ...createApple(), ...createPear(), meta: { origin: 'CN', season: 'fall' } })
    expect(toRaw(model.order.fruit)).not.toBe(apple)
  })

  it('clones an object field value whose parent does not exist yet', async () => {
    const formRef = ref<FormInstance>()
    const pear = createPear()
    const model = reactive<Record<string, any>>({})

    mount(() => (
      <Form ref={formRef} model={model}>
        <FormItem name={['order', 'fruit']} label="Fruit">
          <input />
        </FormItem>
      </Form>
    ))

    formRef.value!.setFieldsValue({ order: { fruit: pear } })
    await nextTick()

    expect(model.order.fruit).toEqual(createPear())
    expect(toRaw(model.order.fruit)).not.toBe(pear)

    model.order.fruit.meta.season = 'winter'
    expect(pear).toEqual(createPear())
  })

  it('replaces an array field with a clone of the payload, as antd does', async () => {
    const formRef = ref<FormInstance>()
    const apple = createApple()
    const pear = { id: 2, name: 'Pear' }
    const oldFruits = [apple]
    const nextFruits = [pear]
    const model = reactive<{ fruits: Record<string, any>[] }>({ fruits: oldFruits })

    mount(() => (
      <Form ref={formRef} model={model}>
        <FormItem name="fruits" label="Fruits">
          <input />
        </FormItem>
      </Form>
    ))

    formRef.value!.setFieldsValue({ fruits: nextFruits })
    await nextTick()

    // Arrays are not merged by index: the old item's extra keys are dropped.
    expect(model.fruits).toEqual([{ id: 2, name: 'Pear' }])
    expect(toRaw(model.fruits)).not.toBe(nextFruits)
    expect(toRaw(model.fruits[0])).not.toBe(pear)
    expect(oldFruits).toEqual([createApple()])
    expect(apple).toEqual(createApple())

    model.fruits[0]!.name = 'Changed'
    expect(pear).toEqual({ id: 2, name: 'Pear' })
  })

  it.each([
    { name: 'a field that is not mounted yet', items: () => null },
    {
      name: 'a value without a FormItem',
      items: () => <FormItem name="other" label="Other"><input /></FormItem>,
    },
    {
      name: 'a field that has a field below it',
      items: () => [
        <FormItem name="fruit" label="Fruit"><input /></FormItem>,
        <FormItem name={['fruit', 'meta', 'origin']} label="Origin"><input /></FormItem>,
      ],
    },
  ])('does not mutate the object of $name', async ({ items }) => {
    const formRef = ref<FormInstance>()
    const apple = createApple()
    const pear = createPear()
    const model = reactive<Record<string, any>>({ fruit: apple, other: 1 })

    mount(() => <Form ref={formRef} model={model}>{items()}</Form>)
    await nextTick()

    formRef.value!.setFieldsValue({ fruit: pear })
    await nextTick()

    expect(apple).toEqual(createApple())
    expect(pear).toEqual(createPear())
    expect(model.fruit).toEqual({ ...createApple(), ...createPear(), meta: { origin: 'CN', season: 'fall' } })
    expect(model.other).toBe(1)
  })

  it('skips a circular reference in the payload', async () => {
    const formRef = ref<FormInstance>()
    const model = reactive<Record<string, any>>({ node: { name: 'A', parent: { name: 'Root' } } })
    const node: Record<string, any> = { name: 'B' }
    node.parent = node

    mount(() => (
      <Form ref={formRef} model={model}>
        <FormItem name="node" label="Node">
          <input />
        </FormItem>
      </Form>
    ))

    formRef.value!.setFieldsValue({ node })
    await nextTick()

    expect(model.node).toEqual({ name: 'B', parent: { name: 'Root' } })
  })
})
