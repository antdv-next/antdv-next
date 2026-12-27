import type { FormInstance } from '..'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { defineComponent, getCurrentScope, markRaw, nextTick, onMounted, reactive, ref, shallowRef, watch, watchEffect } from 'vue'
import Form, { FormItem } from '..'
import { CheckboxGroup } from '../../checkbox'
import Input from '../../input'
import Select from '../../select'
import Switch from '../../switch'
import { isSameContent, snapshotContent } from '../utils/valueUtil'
import { mount } from '/@tests/utils'

// In development every change reads all fields for `fieldsChange`, which hides
// what the setters themselves depend on.
vi.mock('../../_util/warning', async importOriginal => ({ ...await importOriginal<object>(), isDev: false }))

async function flush() {
  await nextTick()
  await vi.advanceTimersByTimeAsync(50)
}

function setup(initial: Record<string, any>, names: any[] = Object.keys(initial), itemProps: any = {}, formProps: any = {}, inputProps: any = {}) {
  const model = reactive<Record<string, any>>(initial)
  const form = ref<FormInstance>()
  // Valid values have at least three characters / items
  const validator = vi.fn(async (_: any, value: any) => {
    if (!value || value.length < 3)
      throw new Error('BAD')
  })
  const wrapper = mount(() => (
    <Form ref={form} model={model} {...formProps}>
      {names.map(name => (
        <FormItem key={String(name)} name={name} rules={[{ validator }]} {...itemProps}>
          {Array.isArray(name) ? <i /> : <Input v-model:value={model[name]} {...inputProps} />}
        </FormItem>
      ))}
    </Form>
  ))
  return { model, form: form.value!, validator, wrapper }
}

type Setter = (form: FormInstance, name: string, value: any) => void
const setters: [string, Setter][] = [
  ['setFieldValue', (form, name, value) => form.setFieldValue(name, value)],
  ['setFieldsValue', (form, name, value) => form.setFieldsValue({ [name]: value })],
  ['setFields', (form, name, value) => form.setFields([{ name, value }])],
]

describe('form setters do not validate', () => {
  beforeEach(() => {
    vi.useFakeTimers()
  })

  afterEach(() => {
    vi.useRealTimers()
  })

  describe.each(setters)('%s', (_, setValue) => {
    it('updates the value without validating it', async () => {
      const onValuesChange = vi.fn()
      const { form, model, validator, wrapper } = setup({ a: '' }, ['a'], {}, { onValuesChange })
      setValue(form, 'a', 'x')
      await flush()

      expect(model.a).toBe('x')
      expect(wrapper.find('input').element.value).toBe('x')
      expect(validator).not.toHaveBeenCalled()
      expect(form.getFieldError('a')).toEqual([])
      expect(form.isFieldTouched('a')).toBe(true)
      expect(onValuesChange).toHaveBeenCalledTimes(1)
    })

    it('clears the old result', async () => {
      const { form, wrapper } = setup({ a: '' })
      await wrapper.find('input').setValue('x')
      await flush()
      expect(form.getFieldError('a')).toEqual(['BAD'])

      setValue(form, 'a', '')
      await flush()
      expect(form.getFieldError('a')).toEqual([])
      expect(wrapper.text()).not.toContain('BAD')
    })

    it('drops a validation that is still running', async () => {
      const validator = async () => {
        await new Promise(resolve => setTimeout(resolve, 20))
        throw new Error('SLOW')
      }
      const { form, wrapper } = setup({ a: '' }, ['a'], { rules: [{ validator }] })
      await wrapper.find('input').setValue('x')
      expect(form.isFieldValidating('a')).toBe(true)

      setValue(form, 'a', 'y')
      await nextTick()
      expect(form.isFieldValidating('a')).toBe(false)
      await flush()
      expect(form.getFieldError('a')).toEqual([])
    })

    it('drops a validation that waits for validateDebounce', async () => {
      const { form, validator, wrapper } = setup({ a: '' }, ['a'], { validateDebounce: 30 })
      await wrapper.find('input').setValue('x')
      setValue(form, 'a', 'y')
      await flush()
      expect(validator).not.toHaveBeenCalled()
      expect(form.getFieldError('a')).toEqual([])
    })

    it('leaves the result of other fields alone', async () => {
      const { form, wrapper } = setup({ a: '', b: '' })
      await wrapper.findAll('input')[1]!.setValue('x')
      await flush()

      setValue(form, 'a', 'y')
      await flush()
      expect(form.getFieldError('b')).toEqual(['BAD'])
    })

    it('still validates what the user enters next', async () => {
      const { form, wrapper } = setup({ a: '' })
      setValue(form, 'a', 'x')
      await flush()
      await wrapper.find('input').setValue('xy')
      await flush()
      expect(form.getFieldError('a')).toEqual(['BAD'])
    })

    it('still validates the user input after a value that did not change', async () => {
      const { form, wrapper } = setup({ a: 'x' })
      setValue(form, 'a', 'x')
      await wrapper.find('input').setValue('xy')
      await flush()
      expect(form.getFieldError('a')).toEqual(['BAD'])
    })

    it('does not carry over when the value is changed back in the same tick', async () => {
      const { form, model, validator } = setup({ a: 'x' })
      setValue(form, 'a', 'y')
      model.a = 'x'
      await flush()
      expect(validator).not.toHaveBeenCalled()

      model.a = 'y'
      await flush()
      expect(validator).toHaveBeenCalledTimes(1)
    })

    it('validates another value that is assigned in the same tick', async () => {
      const { form, model, validator } = setup({ a: '' })
      setValue(form, 'a', 'x')
      model.a = 'z'
      await flush()
      expect(validator).toHaveBeenCalledTimes(1)
      expect(form.getFieldError('a')).toEqual(['BAD'])
    })

    it('does not validate the last of several values', async () => {
      const { form, model, validator } = setup({ a: '' })
      setValue(form, 'a', 'x')
      setValue(form, 'a', 'y')
      await flush()
      expect(model.a).toBe('y')
      expect(validator).not.toHaveBeenCalled()
    })

    it('works together with resetFields', async () => {
      const { form, model, validator, wrapper } = setup({ a: '' })
      await wrapper.find('input').setValue('x')
      await flush()
      validator.mockClear()

      // E.g. opening a dialog for the next record
      form.resetFields()
      setValue(form, 'a', 'y')
      await flush()
      expect(model.a).toBe('y')
      expect(validator).not.toHaveBeenCalled()

      await wrapper.find('input').setValue('yy')
      await flush()
      expect(validator).toHaveBeenCalledTimes(1)
    })

    it('is validated by validateFields', async () => {
      const { form } = setup({ a: '' })
      setValue(form, 'a', 'x')
      await expect(form.validateFields()).rejects.toMatchObject({ errorFields: [{ name: ['a'] }] })
      await flush()
      expect(form.getFieldError('a')).toEqual(['BAD'])
    })

    it('does not make the effect that calls it depend on other fields', async () => {
      const { form, model } = setup({ a: '', b: '', c: '' })
      const record = ref('x')
      const run = vi.fn(() => setValue(form, 'a', record.value))
      const stop = watchEffect(run)
      await flush()
      run.mockClear()

      model.b = 'user'
      await flush()
      expect(run).not.toHaveBeenCalled()

      record.value = 'y'
      await flush()
      expect(model.a).toBe('y')
      stop()
    })
  })

  it('does not validate the fields below and above a path', async () => {
    const { form, validator } = setup({ user: { name: '', tags: [] } }, [['user', 'name'], ['user']])
    form.setFieldValue('user', { name: 'x', tags: [] })
    await flush()
    form.setFieldValue(['user', 'name'], 'y')
    await flush()
    form.setFieldValue('user.name', 'z')
    await flush()
    expect(form.getFieldValue(['user', 'name'])).toBe('z')
    expect(validator).not.toHaveBeenCalled()
  })

  it('does not validate list items that are set by index', async () => {
    const { form, model, validator } = setup({ list: [{ name: 'a' }, { name: 'b' }] }, [['list', 0, 'name'], ['list', 1, 'name']])
    form.setFieldValue(['list', '1', 'name'] as any, 'c')
    await flush()
    expect(validator).not.toHaveBeenCalled()
    form.setFieldsValue({ list: [{ name: 'd' }, { name: 'e' }] })
    await flush()
    expect(model.list).toEqual([{ name: 'd' }, { name: 'e' }])
    expect(validator).not.toHaveBeenCalled()
  })

  it('clears the errors that a parent collects from noStyle items', async () => {
    const model = reactive({ a: '' })
    const form = ref<FormInstance>()
    const wrapper = mount(() => (
      <Form ref={form} model={model}>
        <FormItem label="Outer">
          <FormItem noStyle name="a" rules={[{ required: true, message: 'BAD' }]}><Input v-model:value={model.a} /></FormItem>
          <b />
        </FormItem>
      </Form>
    ))
    await form.value!.validateFields().catch(() => {})
    await flush()
    expect(wrapper.text()).toContain('BAD')
    form.value!.setFieldsValue({ a: 'x' })
    await flush()
    expect(form.value!.getFieldError('a')).toEqual([])
    expect(wrapper.find('.ant-form-item-has-error').exists()).toBe(false)
  })

  // `setFields` always replaces the result
  it.each(setters.slice(0, 2))('keeps the result for a copy of the same value: %s', async (_, setValue) => {
    const { form, model, validator } = setup({ a: ['x'] }, [['a']])
    await form.validateFields().catch(() => {})
    expect(form.getFieldError('a')).toEqual(['BAD'])

    validator.mockClear()
    setValue(form, 'a', ['x'])
    await flush()
    expect(model.a).toEqual(['x'])
    expect(validator).not.toHaveBeenCalled()
    expect(form.getFieldError('a')).toEqual(['BAD'])
  })

  // The user and a form method change the form in the same tick, e.g. in a `change` listener
  describe('together with a user change', () => {
    it.each(setters)('validates a value that a listener normalizes: %s', async (_, setValue) => {
      const { form, model, validator, wrapper } = setup({ a: '' }, ['a'], {}, {}, {
        onChange: (e: any) => setValue(form, 'a', e.target.value.toUpperCase()),
      })
      await wrapper.find('input').setValue('x')
      await flush()
      expect(model.a).toBe('X')
      expect(validator).toHaveBeenCalledTimes(1)
      expect(form.getFieldError('a')).toEqual(['BAD'])

      await wrapper.find('input').setValue('xyz')
      await flush()
      expect(form.getFieldError('a')).toEqual([])
    })

    it.each(setters)('validates a value that is written again as a copy: %s', async (_, setValue) => {
      const { form, model } = setup({ a: [] }, [['a']])
      await form.validateFields().catch(() => {})
      expect(form.getFieldError('a')).toEqual(['BAD'])

      model.a = ['1', '2', '3']
      setValue(form, 'a', ['1', '2', '3'])
      await flush()
      expect(form.getFieldError('a')).toEqual([])

      model.a = ['1']
      setValue(form, 'a', ['1'])
      await flush()
      expect(form.getFieldError('a')).toEqual(['BAD'])
    })

    it('validates a multiple Select whose listener writes all values back', async () => {
      const model = reactive<any>({ a: [], b: 0 })
      const form = ref<FormInstance>()
      const wrapper = mount(() => (
        <Form ref={form} model={model}>
          <FormItem name="a" rules={[{ required: true, message: 'BAD' }]}>
            <Select
              mode="multiple"
              open
              v-model:value={model.a}
              options={[{ value: 'x' }, { value: 'y' }]}
              onChange={(value: any) => form.value!.setFieldsValue({ ...form.value!.getFieldsValue(true), b: value.length })}
            />
          </FormItem>
        </Form>
      ), { attachTo: document.body })
      await form.value!.validateFields().catch(() => {})
      await flush()
      expect(form.value!.getFieldError('a')).toEqual(['BAD'])

      document.querySelector<HTMLElement>('.ant-select-item-option')!.click()
      await flush()
      expect(model).toEqual({ a: ['x'], b: 1 })
      expect(form.value!.getFieldError('a')).toEqual([])
      wrapper.unmount()
    })

    it.each<[string, (form: FormInstance) => void]>([
      ['setFieldValue', form => form.setFieldValue('b', 'x')],
      ['setFieldsValue', form => form.setFieldsValue({ b: 'x' })],
      ['setFields', form => form.setFields([{ name: 'b', value: 'x' }, { name: 'c', value: 'x' }])],
    ])('validates only the field that the user changed: %s', async (_, write) => {
      const { form, model, validator } = setup({ a: '', b: '', c: '' })
      model.a = 'z'
      write(form)
      await flush()
      expect(validator).toHaveBeenCalledTimes(1)
      expect(form.getFieldError('a')).toEqual(['BAD'])
      expect(form.getFieldError('b')).toEqual([])
    })

    it.each(setters)('validates a field that a sync watcher of the user derives: %s', async (_, setValue) => {
      const { form, model, validator } = setup({ a: '', b: '' })
      const stop = watch(() => model.a, value => model.b = value, { flush: 'sync' })
      setValue(form, 'a', 'x')
      await flush()
      expect(validator).toHaveBeenCalledTimes(1)
      expect(form.getFieldError('b')).toEqual(['BAD'])
      stop()
    })

    it.each(setters)('validates a value that a listener clears and sets again: %s', async (_, setValue) => {
      const { form, validator, wrapper } = setup({ a: undefined }, ['a'], {}, {}, {
        onChange: () => {
          form.setFieldsValue({ a: undefined })
          setValue(form, 'a', 'x')
        },
      })
      await wrapper.find('input').setValue('x')
      await flush()
      expect(validator).toHaveBeenCalledTimes(1)
      expect(form.getFieldError('a')).toEqual(['BAD'])
    })

    it.each(setters)('validates a value that a watcher normalizes after the first validation: %s', async (_, setValue) => {
      const { form, model } = setup({ a: '' })
      const stop = watch(() => model.a, value => setValue(form, 'a', value.toUpperCase()), { flush: 'post' })
      model.a = 'x'
      await flush()
      expect(model.a).toBe('X')
      expect(form.getFieldError('a')).toEqual(['BAD'])
      stop()
    })

    it.each(setters)('validates a user change between two writes: %s', async (_, setValue) => {
      const { form, model, validator } = setup({ a: '' })
      setValue(form, 'a', 'x')
      model.a = 'z'
      setValue(form, 'a', 'Z')
      await flush()
      expect(validator.mock.calls.map(([, value]) => value)).toEqual(['Z'])
      expect(form.getFieldError('a')).toEqual(['BAD'])
    })

    it.each(setters)('validates a user change between two writes in one flush: %s', async (_, setValue) => {
      const { form, model } = setup({ a: '' })
      // Runs after the item has handled the first write
      const stop = watch(() => model.a, (value) => {
        if (value === 'x') {
          model.a = 'z'
          setValue(form, 'a', 'Z')
        }
      }, { flush: 'post' })
      setValue(form, 'a', 'x')
      await flush()
      expect(model.a).toBe('Z')
      expect(form.getFieldError('a')).toEqual(['BAD'])
      stop()
    })

    it.each(setters)('validates a user change after the item got another name: %s', async (_, setValue) => {
      const name = ref('a')
      const model = reactive({ a: '', b: '' })
      const form = ref<FormInstance>()
      const validator = vi.fn(async () => {})
      mount(() => <Form ref={form} model={model}><FormItem name={name.value} rules={[{ validator }]}><i /></FormItem></Form>)
      name.value = 'b'
      await flush()
      model.b = 'x'
      setValue(form.value!, 'b', 'X')
      await flush()
      expect(validator).toHaveBeenCalledTimes(1)
    })

    it('validates the normalized value when `validating` is given with it', async () => {
      const { form, wrapper } = setup({ a: '' }, ['a'], {}, {}, {
        onChange: (e: any) => form.setFields([{ name: 'a', value: e.target.value.toUpperCase(), validating: false }]),
      })
      await wrapper.find('input').setValue('x')
      await flush()
      expect(form.getFieldError('a')).toEqual(['BAD'])
    })

    it.each(setters)('does not count a value that is set in the next tick as a user change: %s', async (_, setValue) => {
      const { form, model, validator } = setup({ a: '' })
      model.a = 'x'
      await nextTick()
      setValue(form, 'a', 'y')
      await flush()
      expect(validator.mock.calls.map(([, value]) => value)).toEqual(['x'])
      expect(form.getFieldError('a')).toEqual([])
    })

    it.each(setters)('validates after the name changed back and forth: %s', async (_, setValue) => {
      const name = ref('a')
      const model = reactive({ a: '', b: '' })
      const form = ref<FormInstance>()
      const validator = vi.fn(async () => {})
      const wrapper = mount(() => <Form ref={form} model={model}><FormItem name={name.value} rules={[{ validator }]}><i /></FormItem></Form>)
      const stop = watch(name, value => value === 'b' && (name.value = 'a'), { flush: 'post' })
      name.value = 'b'
      await flush()
      expect(name.value).toBe('a')
      validator.mockClear()

      model.a = 'x'
      setValue(form.value!, 'a', 'X')
      await flush()
      expect(validator).toHaveBeenCalledTimes(1)
      stop()
      wrapper.unmount()
    })

    it('validates a nested value that is assigned after its container was set', async () => {
      const { form, model, validator } = setup({ user: { name: '', age: '' } }, [['user', 'name'], ['user', 'age']])
      form.setFieldsValue({ user: { name: 'x', age: 'y' } })
      model.user.name = 'z'
      await flush()
      expect(validator).toHaveBeenCalledTimes(1)
      expect(form.getFieldError(['user', 'name'])).toEqual(['BAD'])
    })
  })

  // The form method is the only write, or comes before the one of `v-model`
  describe('in a listener of the control', () => {
    function setupControl(value: any, renderControl: (model: any, form: () => FormInstance) => any, trigger?: any) {
      const model = reactive<any>({ a: value, b: '' })
      const form = ref<FormInstance>()
      const validator = vi.fn((_: any, _value: any) => Promise.reject(new Error('BAD')))
      const wrapper = mount(() => (
        <Form ref={form} model={model}>
          <FormItem name="a" validateTrigger={trigger} rules={[{ validator }]}>{renderControl(model, () => form.value!)}</FormItem>
        </Form>
      ))
      return { model, form: form.value!, validator, wrapper }
    }

    it.each(setters)('validates a control without v-model: %s', async (_, setValue) => {
      const { model, form, validator, wrapper } = setupControl('', (model, form) => (
        <Input value={model.a} onChange={(e: any) => setValue(form(), 'a', e.target.value)} />
      ))
      await wrapper.find('input').setValue('x')
      await flush()
      expect(model.a).toBe('x')
      expect(validator).toHaveBeenCalledTimes(1)
      expect(form.getFieldError('a')).toEqual(['BAD'])

      setValue(form, 'a', 'y')
      await flush()
      expect(validator).toHaveBeenCalledTimes(1)
      expect(form.getFieldError('a')).toEqual([])
    })

    it.each(setters)('validates `update:value` without v-model: %s', async (_, setValue) => {
      const { form, wrapper } = setupControl('', (model, form) => (
        <Input value={model.a} {...{ 'onUpdate:value': (value: any) => setValue(form(), 'a', value) }} />
      ))
      await wrapper.find('input').setValue('x')
      await flush()
      expect(form.getFieldError('a')).toEqual(['BAD'])
    })

    it.each(setters)('validates a Switch, which emits `change` first: %s', async (_, setValue) => {
      const { model, form, validator, wrapper } = setupControl(false, (model, form) => (
        <Switch v-model:checked={model.a} onChange={(value: any) => setValue(form(), 'a', value)} />
      ))
      await wrapper.find('button').trigger('click')
      await flush()
      expect(model.a).toBe(true)
      expect(validator).toHaveBeenCalledTimes(1)
      expect(form.getFieldError('a')).toEqual(['BAD'])
    })

    it.each(setters)('validates a CheckboxGroup, which emits `change` first: %s', async (_, setValue) => {
      const { model, form, wrapper } = setupControl([], (model, form) => (
        <CheckboxGroup v-model:value={model.a} options={['x', 'y']} onChange={(value: any) => setValue(form(), 'a', value)} />
      ))
      await wrapper.find('input').setValue(true)
      await flush()
      expect(model.a).toEqual(['x'])
      expect(form.getFieldError('a')).toEqual(['BAD'])
    })

    it.each(setters)('validates when another listener ran before and wrote nothing: %s', async (_, setValue) => {
      const { model, form, wrapper } = setupControl(false, (model, form) => (
        <Switch checked={model.a} onChange={() => {}} {...{ 'onUpdate:checked': (value: any) => setValue(form(), 'a', value) }} />
      ))
      // A flush that is still queued would hide the problem
      await flush()
      await wrapper.find('button').trigger('click')
      await flush()
      expect(model.a).toBe(true)
      expect(form.getFieldError('a')).toEqual(['BAD'])
    })

    it.each(setters)('does not validate the other field that it sets: %s', async (_, setValue) => {
      const { form, model, wrapper } = setup({ a: '', b: '' }, ['a', 'b'], {}, {}, {
        onChange: (e: any) => setValue(form, 'b', e.target.value),
      })
      await wrapper.find('input').setValue('x')
      await flush()
      expect(model.b).toBe('x')
      expect(form.getFieldError('a')).toEqual(['BAD'])
      expect(form.getFieldError('b')).toEqual([])
    })

    describe.each<[string, any]>([
      ['default', undefined],
      ['blur', 'blur'],
      ['change and blur', ['change', 'blur']],
    ])('trigger: %s', (_, trigger) => {
      it.each(setters)('validates a value that is trimmed on blur: %s', async (_, setValue) => {
        const { model, form, validator, wrapper } = setupControl('', (model, form) => (
          <Input v-model:value={model.a} onBlur={() => setValue(form(), 'a', model.a.trim())} />
        ), trigger)
        await wrapper.find('input').setValue('x ')
        await wrapper.find('input').trigger('blur')
        await flush()
        expect(model.a).toBe('x')
        expect(validator.mock.lastCall![1]).toBe('x')
        expect(form.getFieldError('a')).toEqual(['BAD'])
      })
    })

    it('runs the rules for change when the ones for blur ran in the same tick', async () => {
      const blurValidator = vi.fn(async () => {})
      const rules = [{ validator: () => Promise.reject(new Error('BAD')) }, { validator: blurValidator, validateTrigger: 'blur' }]
      const { form, wrapper } = setup({ a: '' }, ['a'], { rules }, {}, {
        onChange: (e: any) => {
          form.setFieldValue('a', e.target.value)
          e.target.dispatchEvent(new Event('blur'))
        },
      })
      await wrapper.find('input').setValue('x')
      await flush()
      expect(blurValidator).toHaveBeenCalled()
      expect(form.getFieldError('a')).toEqual(['BAD'])
    })

    it('calls all listeners once, also when the control has `onChange` as a prop', async () => {
      const calls: string[] = []
      const Control = defineComponent({
        props: { onChange: { type: [Function] as any } },
        setup: props => () => <button onClick={() => props.onChange?.('x')} />,
      })
      const { wrapper } = setupControl('', () => <Control onChange={(value: any) => calls.push(value)} />)
      await wrapper.find('button').trigger('click')
      await wrapper.find('button').trigger('click')
      expect(calls).toEqual(['x', 'x'])
    })
  })

  describe('in a valuesChange listener', () => {
    it.each(setters)('does not validate a value that code set and the listener changes: %s', async (_, setValue) => {
      const { form, model, validator } = setup({ a: '' }, ['a'], {}, {
        onValuesChange: (changed: any) => {
          if (changed.a !== changed.a.trim())
            setValue(form, 'a', changed.a.trim())
        },
      })
      setValue(form, 'a', ' x ')
      await flush()
      expect(model.a).toBe('x')
      expect(validator).not.toHaveBeenCalled()
    })

    it.each(setters)('validates the final value of a user change: %s', async (_, setValue) => {
      const { form, model, validator, wrapper } = setup({ a: '' }, ['a'], {}, {
        onValuesChange: (changed: any) => {
          if (changed.a !== changed.a.trim())
            setValue(form, 'a', changed.a.trim())
        },
      })
      await wrapper.find('input').setValue(' x ')
      await flush()
      expect(model.a).toBe('x')
      expect(validator.mock.calls.map(([, value]) => value)).toEqual(['x'])
      expect(form.getFieldError('a')).toEqual(['BAD'])
    })
  })

  // Rows move to another index by the render that follows the write
  it.each(setters)('does not validate after a reset in an earlier tick: %s', async (_, setValue) => {
    const { form, model, validator } = setup({ a: '' })
    model.a = 'x'
    await flush()
    form.resetFields()
    await flush()
    validator.mockClear()
    setValue(form, 'a', 'y')
    await flush()
    expect(validator).not.toHaveBeenCalled()
  })

  describe('results that belong to the value', () => {
    it.each(setters)('keeps a validation requested between two writes of the same value: %s', async (_, setValue) => {
      const { form } = setup({ a: '', b: '' })
      form.setFieldsValue({ a: 'x' })
      form.validateFields(['a']).catch(() => {})
      setValue(form, 'a', 'x')
      await flush()
      expect(form.getFieldError('a')).toEqual(['BAD'])
    })

    it('keeps the errors of setFields when all values are written back', async () => {
      const { form } = setup({ user: { name: '', tags: [] as string[] }, b: '' }, [['user', 'name'], ['user', 'tags'], 'b'])
      form.setFields([
        { name: ['user', 'name'], value: 'x', errors: ['TAKEN'] },
        { name: ['user', 'tags'], value: ['t'], errors: ['TAG'] },
      ])
      form.setFieldsValue({ ...form.getFieldsValue(true), b: 'y' })
      await flush()
      expect(form.getFieldError(['user', 'name'])).toEqual(['TAKEN'])
      expect(form.getFieldError(['user', 'tags'])).toEqual(['TAG'])
    })

    it.each(setters)('keeps a validation that a sync watcher requests: %s', async (_, setValue) => {
      const { form, model } = setup({ a: '' })
      const stop = watch(() => model.a, () => {
        form.validateFields(['a']).catch(() => {})
      }, { flush: 'sync' })
      setValue(form, 'a', 'x')
      await flush()
      expect(form.getFieldError('a')).toEqual(['BAD'])
      stop()
    })

    it.each(setters)('clears the result of a list that was changed in place: %s', async (_, setValue) => {
      const { form } = setup({ a: [] }, [['a']])
      await form.validateFields().catch(() => {})
      expect(form.getFieldError('a')).toEqual(['BAD'])
      const list = form.getFieldValue('a')
      list.push('1', '2', '3')
      setValue(form, 'a', [...list])
      await flush()
      expect(form.getFieldError('a')).toEqual([])
    })

    it.each(setters.slice(0, 2))('clears the result of a list whose item was changed in place: %s', async (_, setValue) => {
      const { form, model } = setup({ a: [{ name: '' }] }, [['a']])
      await form.validateFields().catch(() => {})
      expect(form.getFieldError('a')).toEqual(['BAD'])
      model.a[0].name = 'x'
      setValue(form, 'a', [{ name: 'x' }])
      await flush()
      expect(form.getFieldError('a')).toEqual([])
    })

    it('validates a copy that the user sets after the errors were given', async () => {
      const { form, model, validator } = setup({ a: ['x'] }, [['a']])
      form.setFields([{ name: 'a', errors: ['TAKEN'] }])
      await flush()
      model.a = ['x']
      await flush()
      expect(validator).toHaveBeenCalledTimes(1)
      expect(form.getFieldError('a')).toEqual(['BAD'])
    })

    it.each(setters)('copes with objects without a primitive value: %s', async (_, setValue) => {
      class Temporal {
        valueOf() {
          throw new TypeError('Do not use valueOf')
        }
      }
      const onValuesChange = vi.fn()
      const { form } = setup({ a: new Temporal() }, [['a']], {}, { onValuesChange })
      await form.validateFields().catch(() => {})
      setValue(form, 'a', new Temporal())
      await flush()
      expect(onValuesChange).toHaveBeenCalledTimes(1)
      expect(form.getFieldError('a')).toEqual([])
    })
  })

  it.each(setters)('does not validate when a shallow model is replaced in the same tick: %s', async (_, setValue) => {
    const model = shallowRef<any>({ a: '' })
    const form = ref<FormInstance>()
    const validator = vi.fn(async () => {})
    mount(() => <Form ref={form} model={model.value}><FormItem name="a" rules={[{ validator }]}><i /></FormItem></Form>)
    await flush()
    setValue(form.value!, 'a', 'x')
    model.value = { ...model.value }
    await flush()
    expect(form.value!.getFieldValue('a')).toBe('x')
    expect(validator).not.toHaveBeenCalled()
  })

  describe('list items with a key', () => {
    function setupList(list: { id: number, name: string }[]) {
      const model = reactive({ list })
      const form = ref<FormInstance>()
      const validator = vi.fn(async (_: any, value: any) => {
        if (value.length < 3)
          throw new Error('BAD')
      })
      mount(() => (
        <Form ref={form} model={model}>
          {model.list.map((row, index) => (
            <FormItem key={row.id} name={['list', index, 'name']} rules={[{ validator }]}><Input v-model:value={row.name} /></FormItem>
          ))}
        </Form>
      ))
      return { model, form: form.value!, validator }
    }

    it.each(setters)('keeps the errors of the other rows when a row is removed: %s', async (_, setValue) => {
      const { form, model, validator } = setupList([{ id: 1, name: 'aaa' }, { id: 2, name: 'b' }, { id: 3, name: 'ccc' }])
      await form.validateFields().catch(() => {})
      validator.mockClear()
      setValue(form, 'list', model.list.filter(row => row.id !== 1))
      await flush()
      expect(model.list.map(row => row.name)).toEqual(['b', 'ccc'])
      expect(form.getFieldError(['list', 0, 'name'])).toEqual(['BAD'])
      expect(form.getFieldError(['list', 1, 'name'])).toEqual([])
      expect(validator).not.toHaveBeenCalled()
    })

    it.each(setters)('validates the row the user changed when a listener sorts the list: %s', async (_, setValue) => {
      const { form, model, validator } = setupList([{ id: 1, name: 'mmm' }, { id: 2, name: 'zzz' }])
      model.list[1]!.name = 'a'
      setValue(form, 'list', [...model.list].sort((x, y) => x.name.localeCompare(y.name)))
      await flush()
      expect(model.list.map(row => row.name)).toEqual(['a', 'mmm'])
      expect(validator.mock.calls.map(([, value]) => value)).toEqual(['a'])
      expect(form.getFieldError(['list', 0, 'name'])).toEqual(['BAD'])
    })

    it('validates a row that the user moves and changes after another write', async () => {
      const { form, model, validator } = setupList([{ id: 1, name: 'aaa' }])
      form.setFieldValue(['list', 0, 'name'], 'bbb')
      model.list.unshift({ id: 0, name: '' })
      model.list[1]!.name = 'z'
      await flush()
      expect(validator.mock.calls.map(([, value]) => value)).toEqual(['z'])
    })

    it.each(setters)('does not validate a row that gets an index no row had: %s', async (_, setValue) => {
      const { form, model, validator } = setupList([{ id: 1, name: 'aaa' }])
      setValue(form, 'list', [{ id: 0, name: '' }, { id: 1, name: 'x' }])
      await flush()
      expect(model.list.map(row => row.name)).toEqual(['', 'x'])
      expect(validator).not.toHaveBeenCalled()
    })

    it.each(setters)('does not validate a row that gets another index and value: %s', async (_, setValue) => {
      const { form, model, validator } = setupList([{ id: 1, name: 'aaa' }, { id: 2, name: 'bbb' }])
      setValue(form, 'list', [{ id: 2, name: 'x' }])
      await flush()
      expect(validator).not.toHaveBeenCalled()

      model.list[0]!.name = 'y'
      await flush()
      expect(validator).toHaveBeenCalledTimes(1)
    })
  })

  it.each(setters)('does not validate a FormItem that is renamed in the same tick: %s', async (_, setValue) => {
    const name = ref('mail')
    const validator = vi.fn(async () => {})
    const model = reactive({ mail: 'a', phone: '1' })
    const form = ref<FormInstance>()
    mount(() => <Form ref={form} model={model}><FormItem name={name.value} rules={[{ validator }]}><i /></FormItem></Form>)
    name.value = 'phone'
    setValue(form.value!, 'phone', '2')
    await flush()
    expect(validator).not.toHaveBeenCalled()

    model.phone = '3'
    await flush()
    expect(validator).toHaveBeenCalledTimes(1)
  })

  it.each(setters)('does not validate any of several FormItems with the same name: %s', async (_, setValue) => {
    const { form, validator } = setup({ a: '' }, [['a'], ['a']])
    setValue(form, 'a', 'x')
    await flush()
    expect(validator).not.toHaveBeenCalled()
  })

  it.each(setters)('ignores a running validation that no longer shows as validating: %s', async (_, setValue) => {
    const validator = (_: any, value: any) => new Promise<void>((_resolve, reject) => setTimeout(() => reject(new Error(`SLOW ${value}`)), 20))
    const { form, model } = setup({ a: '' }, ['a'], { rules: [{ validator }] })
    model.a = 'x'
    await nextTick()
    form.setFields([{ name: 'a', validating: false }])
    setValue(form, 'a', 'y')
    await flush()
    expect(form.getFieldError('a')).toEqual([])
  })

  it.each(setters)('clears old warnings: %s', async (_, setValue) => {
    const rules = [{ min: 3, warningOnly: true, message: 'WEAK' }]
    const { form } = setup({ a: 'x' }, ['a'], { rules })
    await form.validateFields()
    await flush()
    expect(form.getFieldWarning('a')).toEqual(['WEAK'])
    setValue(form, 'a', 'y')
    await flush()
    expect(form.getFieldWarning('a')).toEqual([])
  })

  it.each(setters)('copes with circular values: %s', async (_, setValue) => {
    // Everyone knows everyone
    const createPeople = () => {
      const people = Array.from({ length: 12 }, (_, id) => ({ id, friends: [] as any[] }))
      people.forEach(person => person.friends = people.filter(other => other !== person))
      return people
    }
    const { form } = setup({ a: createPeople() }, [['a']], { rules: [{ validator: () => Promise.reject(new Error('BAD')) }] })
    await form.validateFields().catch(() => {})
    setValue(form, 'a', createPeople())
    await flush()
    expect(form.getFieldValue('a')).toHaveLength(12)
  })

  it.each(setters)('leaves nothing behind in the component that calls it: %s', async (_, setValue) => {
    let scope: any
    const form = ref<FormInstance>()
    const model = reactive({ a: '' })
    mount(defineComponent(() => {
      scope = getCurrentScope()
      onMounted(() => {
        const before = scope.effects.length
        for (let i = 0; i < 5; i += 1)
          setValue(form.value!, 'a', `${i}`)
        expect(scope.effects).toHaveLength(before)
      })
      return () => <Form ref={form} model={model}><FormItem name="a"><i /></FormItem></Form>
    }))
    await flush()
    expect(model.a).toBe('4')
    expect.assertions(2)
  })

  describe('setFields', () => {
    it('keeps the errors and warnings given with a value', async () => {
      const { form, model, validator, wrapper } = setup({ a: '', b: '' })
      // E.g. the server rejects the name
      form.setFields([
        { name: 'a', value: 'taken', errors: ['TAKEN'] },
        { name: 'b', value: 'weak', warnings: ['WEAK'] },
      ])
      await flush()
      expect(model).toEqual({ a: 'taken', b: 'weak' })
      expect(validator).not.toHaveBeenCalled()
      expect(form.getFieldError('a')).toEqual(['TAKEN'])
      expect(form.getFieldWarning('b')).toEqual(['WEAK'])
      expect(wrapper.text()).toContain('TAKEN')

      // Until the user changes the value
      await wrapper.find('input').setValue('valid')
      await flush()
      expect(form.getFieldError('a')).toEqual([])
    })

    it('replaces old errors and a validation that is still running', async () => {
      const validator = async () => {
        await new Promise(resolve => setTimeout(resolve, 20))
        throw new Error('SLOW')
      }
      const { form, wrapper } = setup({ a: '' }, ['a'], { rules: [{ validator }] })
      await wrapper.find('input').setValue('x')
      form.setFields([{ name: 'a', value: 'y', errors: ['NEW'] }])
      await flush()
      expect(form.getFieldError('a')).toEqual(['NEW'])
    })

    it('keeps the errors of a field whose container is set in the same call', async () => {
      const { form, model, validator } = setup({ user: { name: '' } }, [['user', 'name']])
      form.setFields([
        { name: ['user', 'name'], errors: ['TAKEN'] },
        { name: 'user', value: { name: 'x' } },
      ])
      await flush()
      expect(model.user.name).toBe('x')
      expect(validator).not.toHaveBeenCalled()
      expect(form.getFieldError(['user', 'name'])).toEqual(['TAKEN'])
    })

    it.each<[string, any]>([
      ['no value', {}],
      ['the same value', { value: 'x' }],
      ['another value', { value: 'y' }],
    ])('keeps the errors while a validation is running: %s', async (_, item) => {
      const validator = () => new Promise<void>(resolve => setTimeout(resolve, 20))
      const { form, wrapper } = setup({ a: '' }, ['a'], { rules: [{ validator }] })
      await wrapper.find('input').setValue('x')
      expect(form.isFieldValidating('a')).toBe(true)
      form.setFields([{ name: 'a', errors: ['TAKEN'], ...item }])
      await flush()
      expect(form.getFieldError('a')).toEqual(['TAKEN'])
      expect(form.isFieldValidating('a')).toBe(false)
    })

    it('keeps the errors when the user changed the value in the same tick', async () => {
      const { form, model } = setup({ a: '' })
      model.a = 'x'
      form.setFields([{ name: 'a', value: 'x', errors: ['TAKEN'] }])
      await flush()
      expect(form.getFieldError('a')).toEqual(['TAKEN'])
    })

    it('keeps the errors that a change listener gives without a value', async () => {
      const { form, wrapper } = setup({ a: '' }, ['a'], {}, {}, {
        onChange: () => form.setFields([{ name: 'a', errors: ['TAKEN'] }]),
      })
      await wrapper.find('input').setValue('x')
      await flush()
      expect(form.getFieldError('a')).toEqual(['TAKEN'])
    })

    it('keeps the errors that a valuesChange listener gives', async () => {
      const { form, model, wrapper } = setup({ a: '' }, ['a'], {}, {
        onValuesChange: ({ a }: any) => a !== 'x' && form.setFields([{ name: 'a', value: 'x', errors: ['TAKEN'] }]),
      })
      await wrapper.find('input').setValue(' x ')
      await flush()
      expect(model.a).toBe('x')
      expect(form.getFieldError('a')).toEqual(['TAKEN'])
    })

    it('lets a running validation go on when only the errors are cleared', async () => {
      const validator = () => new Promise<void>((_resolve, reject) => setTimeout(() => reject(new Error('SLOW')), 20))
      const { form, model } = setup({ a: '' }, ['a'], { rules: [{ validator }] })
      model.a = 'x'
      await nextTick()
      form.setFields([{ name: 'a', errors: [] }])
      expect(form.isFieldValidating('a')).toBe(true)
      await flush()
      expect(form.getFieldError('a')).toEqual(['SLOW'])
    })

    it('still validates when a change listener only clears the errors', async () => {
      const { form, wrapper } = setup({ a: '' }, ['a'], {}, {}, {
        onChange: () => form.setFields([{ name: 'a', errors: [] }]),
      })
      await wrapper.find('input').setValue('x')
      await flush()
      expect(form.getFieldError('a')).toEqual(['BAD'])
    })

    it.each([true, false])('drops the validation of the old value when `validating` is %s', async (validating) => {
      const validator = (_: any, value: any) => new Promise<void>((_resolve, reject) => setTimeout(() => reject(new Error(`SLOW ${value}`)), 20))
      const { form, model } = setup({ a: '' }, ['a'], { rules: [{ validator }] })
      model.a = 'x'
      await nextTick()
      form.setFields([{ name: 'a', value: 'y', validating }])
      await flush()
      expect(form.getFieldError('a')).toEqual([])
      expect(form.isFieldValidating('a')).toBe(validating)
    })

    it('sets only the errors when no value is given', async () => {
      const { form, model } = setup({ a: 'x' })
      form.setFields([{ name: 'a', errors: ['TAKEN'] }])
      await flush()
      expect(model.a).toBe('x')
      expect(form.getFieldError('a')).toEqual(['TAKEN'])
    })
  })

  it('still validates a value assigned to the model', async () => {
    const { form, model } = setup({ a: '' })
    model.a = 'x'
    await flush()
    expect(form.getFieldError('a')).toEqual(['BAD'])
  })
})

describe('isSameContent', () => {
  it('does not look into VNodes and raw objects', () => {
    const read = vi.fn()
    const raw = markRaw(Object.defineProperty({}, 'x', { enumerable: true, get: read }))
    const vnode = <i>{raw}</i>
    const value = { label: [vnode], raw }
    const snapshot = snapshotContent(value)
    expect(snapshot.label[0]).toBe(vnode)
    expect(snapshot.raw).toBe(raw)
    expect(isSameContent(snapshot, value)).toBe(true)
    expect(isSameContent(snapshot, { label: [<i />], raw })).toBe(false)
    expect(read).not.toHaveBeenCalled()
  })

  const shared = { p: 1 }
  const circular = (): any => {
    const value: any = { p: [] }
    value.p.push(value)
    return value
  }
  it.each<[string, any, any, boolean]>([
    ['nested copies', { a: [1, { b: 2 }] }, { a: [1, { b: 2 }] }, true],
    ['another nested value', { a: [1, { b: 2 }] }, { a: [1, { b: 3 }] }, false],
    ['another key', { a: undefined }, { b: undefined }, false],
    // eslint-disable-next-line unicorn/no-new-array
    ['arrays with holes', [], new Array(3), false],
    ['an array and an object', [], {}, false],
    ['shared and separate objects', [shared, shared], [{ p: 1 }, { p: 1 }], true],
    ['shared and different objects', [shared, shared], [{ p: 1 }, { p: 2 }], false],
    ['circular values', circular(), circular(), true],
    ['equal dates', new Date(1), new Date(1), true],
    ['other dates', new Date(1), new Date(2), false],
    ['maps', new Map(), new Map(), false],
    ['null and an object', null, {}, false],
    ['NaN', Number.NaN, Number.NaN, true],
  ])('%s', (_, a, b, expected) => {
    expect(isSameContent(a, b)).toBe(expected)
    expect(isSameContent(b, a)).toBe(expected)
    expect(isSameContent(snapshotContent(a), a)).toBe(true)
  })
})
