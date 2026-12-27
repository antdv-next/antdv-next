import type { FormInstance } from '..'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { nextTick, reactive, ref, shallowRef, watch } from 'vue'
import Form, { FormItem } from '..'
import Input from '../../input'
import { mount } from '/@tests/utils'

async function flush() {
  await nextTick()
  await vi.advanceTimersByTimeAsync(50)
}

function setup(initial: any = '') {
  const model = reactive<Record<string, any>>({ a: initial })
  const form = ref<FormInstance>()
  const validator = vi.fn(async () => {
    throw new Error('BAD')
  })
  const onValuesChange = vi.fn()
  const wrapper = mount(() => (
    <Form ref={form} model={model} onValuesChange={onValuesChange}>
      <FormItem name="a" rules={[{ validator }]}><Input v-model:value={model.a} /></FormItem>
    </Form>
  ))
  const clear = () => {
    validator.mockClear()
    onValuesChange.mockClear()
  }
  return { model, form: form.value!, validator, onValuesChange, wrapper, clear }
}

/** The model is a plain object: only another object makes the form read it again. */
function setupPlainModel() {
  const model = shallowRef<Record<string, any>>({ a: '' })
  const form = ref<FormInstance>()
  const validator = vi.fn(async () => {})
  const onValuesChange = vi.fn()
  mount(() => (
    <Form ref={form} model={model.value} onValuesChange={onValuesChange}>
      <FormItem name="a" rules={[{ validator }]}><i /></FormItem>
    </Form>
  ))
  const change = async (value: any) => {
    model.value = { ...model.value, a: value }
    await flush()
  }
  return { model, form: form.value!, validator, onValuesChange, change }
}

type Setter = (form: FormInstance, value: any) => void
const setters: [string, Setter][] = [
  ['setFieldValue', (form, value) => form.setFieldValue('a', value)],
  ['setFieldsValue', (form, value) => form.setFieldsValue({ a: value })],
  ['setFields', (form, value) => form.setFields([{ name: 'a', value }])],
]

describe('a value that is the same again after resetFields', () => {
  beforeEach(() => {
    vi.useFakeTimers()
  })

  afterEach(() => {
    vi.useRealTimers()
  })

  describe.each(setters)('%s', (_, setValue) => {
    it('handles the next input when the value is restored after the reset', async () => {
      const { form, model, validator, onValuesChange, wrapper, clear } = setup()
      await wrapper.find('input').setValue('x')
      await flush()
      clear()

      // E.g. a dialog that is opened again for the same record
      form.resetFields()
      setValue(form, 'x')
      await flush()
      expect(model.a).toBe('x')
      expect(validator).not.toHaveBeenCalled()
      expect(form.getFieldError('a')).toEqual([])
      expect(form.isFieldTouched('a')).toBe(false)
      clear()

      await wrapper.find('input').setValue('xy')
      await flush()
      expect(validator).toHaveBeenCalledTimes(1)
      expect(form.getFieldError('a')).toEqual(['BAD'])
      expect(onValuesChange.mock.calls).toEqual([[{ a: 'xy' }, { a: 'xy' }]])
      expect(form.isFieldTouched('a')).toBe(true)
    })

    it('handles the next input when the reset undoes the write', async () => {
      const { form, model, validator, onValuesChange, wrapper, clear } = setup()
      setValue(form, 'x')
      form.resetFields()
      await flush()
      expect(model.a).toBe('')
      expect(validator).not.toHaveBeenCalled()
      expect(form.isFieldTouched('a')).toBe(false)
      clear()

      // Also the value that was undone
      await wrapper.find('input').setValue('x')
      await flush()
      expect(validator).toHaveBeenCalledTimes(1)
      expect(onValuesChange.mock.calls).toEqual([[{ a: 'x' }, { a: 'x' }]])
      expect(form.isFieldTouched('a')).toBe(true)
    })

    it('handles a change right after the flush', async () => {
      const { form, model, validator, onValuesChange, wrapper, clear } = setup()
      await wrapper.find('input').setValue('x')
      await flush()
      form.resetFields()
      setValue(form, 'x')
      await nextTick()
      clear()

      model.a = 'xy'
      await flush()
      expect(validator).toHaveBeenCalledTimes(1)
      expect(onValuesChange).toHaveBeenCalledTimes(1)
      expect(form.isFieldTouched('a')).toBe(true)
    })

    it('handles the next input when a watcher resets and restores', async () => {
      const { form, validator, onValuesChange, wrapper, clear } = setup()
      await wrapper.find('input').setValue('x')
      await flush()
      clear()

      const open = ref(false)
      const stop = watch(open, () => {
        form.resetFields()
        setValue(form, 'x')
      })
      open.value = true
      await flush()
      stop()
      expect(validator).not.toHaveBeenCalled()
      clear()

      await wrapper.find('input').setValue('xy')
      await flush()
      expect(validator).toHaveBeenCalledTimes(1)
      expect(onValuesChange).toHaveBeenCalledTimes(1)
      expect(form.isFieldTouched('a')).toBe(true)
    })

    it('handles the next change of a plain model', async () => {
      const { form, model, validator, onValuesChange, change } = setupPlainModel()
      await change('x')
      validator.mockClear()

      form.resetFields()
      setValue(form, 'x')
      await flush()
      expect(model.value.a).toBe('x')
      expect(validator).not.toHaveBeenCalled()
      onValuesChange.mockClear()

      await change('xy')
      expect(validator).toHaveBeenCalledTimes(1)
      expect(onValuesChange).toHaveBeenCalledTimes(1)
      expect(form.isFieldTouched('a')).toBe(true)
    })
  })

  it('handles the next change of a list', async () => {
    const { form, model, validator, onValuesChange, clear } = setup([])
    const list = ['x']
    model.a = list
    await flush()

    form.resetFields()
    form.setFieldsValue({ a: list })
    await flush()
    clear()

    model.a = ['x', 'y']
    await flush()
    expect(validator).toHaveBeenCalledTimes(1)
    expect(onValuesChange).toHaveBeenCalledTimes(1)
    expect(form.isFieldTouched('a')).toBe(true)
  })

  it('does not validate or emit for the reset itself', async () => {
    const { form, model, validator, onValuesChange, wrapper, clear } = setup()
    await wrapper.find('input').setValue('x')
    await flush()
    clear()

    form.resetFields()
    await flush()
    expect(model.a).toBe('')
    expect(validator).not.toHaveBeenCalled()
    expect(onValuesChange).not.toHaveBeenCalled()
    expect(form.isFieldTouched('a')).toBe(false)
  })

  it.each<[string, (form: FormInstance, model: any) => void, any, number]>([
    ['a reset', form => form.resetFields(), '', 0],
    ['a change', (_, model) => { model.a = 'xy' }, 'xy', 1],
  ])('handles %s between the flush and the end of an earlier reset', async (_, action, value, times) => {
    const { form, model, validator, onValuesChange, wrapper, clear } = setup()
    await wrapper.find('input').setValue('x')
    await flush()
    clear()

    const open = ref(false)
    const stop = watch(open, () => {
      // Runs behind the flush, before anything the reset adds there
      nextTick(() => action(form, model))
      form.resetFields()
      form.setFieldsValue({ a: 'x' })
    })
    open.value = true
    await flush()
    stop()
    expect(model.a).toBe(value)
    expect(validator).toHaveBeenCalledTimes(times)
    expect(onValuesChange).toHaveBeenCalledTimes(times)
    expect(form.isFieldTouched('a')).toBe(times > 0)
  })

  it('does not validate or emit when a plain model is replaced after the reset', async () => {
    const { form, model, validator, onValuesChange, change } = setupPlainModel()
    await change('x')
    // Leaves an untouched field, so the next reset has no state to clear
    form.resetFields()
    form.setFieldsValue({ a: 'x' })
    await flush()
    validator.mockClear()
    onValuesChange.mockClear()

    form.resetFields()
    model.value = { ...model.value }
    await flush()
    expect(form.getFieldValue('a')).toBe('')
    expect(validator).not.toHaveBeenCalled()
    expect(onValuesChange).not.toHaveBeenCalled()
    expect(form.isFieldTouched('a')).toBe(false)
  })
})
