import type { FormInstance } from '..'
import type { NamePath } from '../types'
import { describe, expect, it, vi } from 'vitest'
import { nextTick, reactive, ref } from 'vue'
import Form, { FormItem } from '..'
import { mount } from '/@tests/utils'

async function setup(initialModel: Record<string, any>, names: NamePath[], rules?: any[]) {
  const formRef = ref<FormInstance>()
  const model = reactive<Record<string, any>>(initialModel)
  // Snapshot the payload of every call: `values` is the live model
  const calls: [changedValues: any, values: any][] = []
  const onValuesChange = vi.fn((changedValues: any, values: any) => {
    calls.push(JSON.parse(JSON.stringify([changedValues, values])))
  })
  const onFieldsChange = vi.fn()

  const wrapper = mount(() => (
    <Form ref={formRef} model={model} onValuesChange={onValuesChange} onFieldsChange={onFieldsChange}>
      {names.map(name => (
        <FormItem key={String(name)} name={name} rules={rules}>
          <input />
        </FormItem>
      ))}
    </Form>
  ))

  // Let the flush of the mount finish, so that `setFieldValue` runs on a settled form
  await nextTick()

  return { form: formRef.value!, model, calls, onValuesChange, onFieldsChange, wrapper }
}

describe('form setFieldValue emits valuesChange', () => {
  describe('registered field', () => {
    it('emits once, before setFieldValue returns', async () => {
      const { form, calls } = await setup({ name: 'a', age: 1 }, ['name', 'age'])

      form.setFieldValue('name', 'b')
      expect(calls).toEqual([[{ name: 'b' }, { name: 'b', age: 1 }]])

      await nextTick()
      expect(calls).toHaveLength(1)
    })

    it.each<{ title: string, name: NamePath }>([
      { title: 'array path', name: ['users', 0, 'name'] },
      { title: 'dotted path', name: 'users.0.name' },
    ])('emits once for a nested field set by $title', async ({ name }) => {
      const { form, calls } = await setup({ users: [{ name: 'a', age: 1 }] }, [['users', 0, 'name'], ['users', 0, 'age']])

      form.setFieldValue(name, 'b')
      await nextTick()

      expect(calls).toHaveLength(1)
      expect(calls[0]![0].users[0]).toEqual({ name: 'b' })
      expect(calls[0]![1]).toEqual({ users: [{ name: 'b', age: 1 }] })
    })

    it.each([
      { title: 'object', value: { city: 'Ningbo' } },
      { title: 'array', value: ['x', 'y'] },
      { title: 'undefined', value: undefined },
      { title: 'NaN', value: Number.NaN },
    ])('emits once for a value of type $title', async ({ value }) => {
      const { form, onValuesChange } = await setup({ field: 'a' }, ['field'])

      form.setFieldValue('field', value)
      await nextTick()

      expect(onValuesChange).toHaveBeenCalledTimes(1)
      expect(onValuesChange.mock.calls[0]![0]).toEqual({ field: value })
    })

    it('emits once per call for several calls in the same tick', async () => {
      const { form, calls } = await setup({ name: 'a', age: 1 }, ['name', 'age'])

      form.setFieldValue('name', 'b')
      form.setFieldValue('name', 'c')
      form.setFieldValue('age', 2)
      await nextTick()

      expect(calls.map(([changed]) => changed)).toEqual([{ name: 'b' }, { name: 'c' }, { age: 2 }])
    })

    it('still marks the field as touched and emits fieldsChange, without validating it', async () => {
      const validator = vi.fn(() => Promise.resolve())
      const { form, onFieldsChange } = await setup({ name: 'a' }, ['name'], [{ validator }])

      form.setFieldValue('name', 'b')
      expect(onFieldsChange).toHaveBeenCalledTimes(1)

      await nextTick()
      expect(validator).not.toHaveBeenCalled()
      expect(form.isFieldTouched('name')).toBe(true)
      // The second one reports the touched state
      expect(onFieldsChange).toHaveBeenCalledTimes(2)
      expect(onFieldsChange.mock.calls[1]![0]).toMatchObject([{ name: ['name'], value: 'b', touched: true }])
    })
  })

  describe('other changes of the same field', () => {
    it('reports a different value assigned in the same tick', async () => {
      const { form, model, calls } = await setup({ name: 'a' }, ['name'])

      form.setFieldValue('name', 'b')
      model.name = 'c'
      await nextTick()

      expect(calls.map(([changed]) => changed)).toEqual([{ name: 'b' }, { name: 'c' }])
    })

    it('reports a value that a valuesChange listener writes back', async () => {
      const { form, model, onValuesChange } = await setup({ name: 'a' }, ['name'])
      onValuesChange.mockImplementation((changedValues: any) => {
        model.name = changedValues.name.trim()
      })

      form.setFieldValue('name', ' b ')
      await nextTick()

      expect(onValuesChange.mock.calls.map(([changed]) => changed)).toEqual([{ name: ' b ' }, { name: 'b' }])
    })

    it('reports the same value again when it is assigned in a later tick', async () => {
      const { form, model, calls } = await setup({ name: 'a' }, ['name'])

      // The watcher does not run in this tick, the value is back to the old one
      form.setFieldValue('name', 'b')
      model.name = 'a'
      await nextTick()
      expect(calls).toHaveLength(1)

      model.name = 'b'
      await nextTick()
      expect(calls).toHaveLength(2)
      expect(calls[1]).toEqual([{ name: 'b' }, { name: 'b' }])
    })

    it('does not change setFieldsValue and direct assignment', async () => {
      const { form, model, calls } = await setup({ name: 'a' }, ['name'])

      form.setFieldsValue({ name: 'b' })
      expect(calls).toHaveLength(0)
      await nextTick()
      expect(calls).toHaveLength(1)

      model.name = 'c'
      expect(calls).toHaveLength(1)
      await nextTick()
      expect(calls).toHaveLength(2)
    })
  })

  it('emits once for an equal value', async () => {
    const { form, calls } = await setup({ name: 'a' }, ['name'])

    form.setFieldValue('name', 'a')
    await nextTick()

    expect(calls).toEqual([[{ name: 'a' }, { name: 'a' }]])
  })

  it('emits once per call when an equal value is set before a new one in the same tick', async () => {
    const { form, calls } = await setup({ name: 'a', age: 1 }, ['name', 'age'])

    form.setFieldValue('name', 'a')
    form.setFieldValue('name', 'b')
    form.setFieldValue('age', 2)
    await nextTick()

    expect(calls.map(([changed]) => changed)).toEqual([{ name: 'a' }, { name: 'b' }, { age: 2 }])
  })

  describe('path without a FormItem of the same name', () => {
    it('emits once for an unregistered path', async () => {
      const { form, calls } = await setup({ name: 'a', extra: { id: 1 } }, ['name'])

      form.setFieldValue(['extra', 'id'], 2)
      await nextTick()

      expect(calls).toEqual([[{ extra: { id: 2 } }, { name: 'a', extra: { id: 2 } }]])
    })

    it('emits for a parent path and for each changed field below it', async () => {
      const { form, calls } = await setup(
        { user: { name: 'a', age: 1, id: 1 } },
        [['user', 'name'], ['user', 'age']],
      )

      form.setFieldValue('user', { name: 'b', age: 1, id: 2 })
      await nextTick()

      expect(calls.map(([changed]) => changed)).toEqual([
        // `id` has no FormItem, only this call reports it
        { user: { name: 'b', age: 1, id: 2 } },
        { user: { name: 'b' } },
      ])
    })

    it('emits for a child path and for the field above it', async () => {
      const { form, calls } = await setup({ address: { city: 'a', zip: 1 } }, ['address'])

      form.setFieldValue(['address', 'city'], 'b')
      await nextTick()

      expect(calls.map(([changed]) => changed)).toEqual([
        { address: { city: 'b' } },
        { address: { city: 'b', zip: 1 } },
      ])
    })
  })

  it('emits when a listener changes another value back to the reported one in the same flush', async () => {
    const { form, model, calls, onValuesChange } = await setup({ name: 'a' }, ['name'])
    onValuesChange.mockImplementation((changed: any) => {
      calls.push(JSON.parse(JSON.stringify([changed, model])))
      if (changed.name === 'c')
        model.name = 'b'
    })

    form.setFieldValue('name', 'b')
    model.name = 'c'
    await nextTick()

    expect(model.name).toBe('b')
    expect(calls.map(([changed]) => changed.name)).toEqual(['b', 'c', 'b'])
  })
})
