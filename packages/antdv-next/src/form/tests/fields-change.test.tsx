import { describe, expect, it, vi } from 'vitest'
import { defineComponent, h, nextTick, reactive, shallowRef } from 'vue'
import Form, { FormItem } from '..'
import Input from '../../input'
import { validateRules } from '../utils/validateUtil'
import { mount } from '/@tests/utils'

describe('form fieldsChange', () => {
  it('is recorded by the test utils without a listener', async () => {
    const model = reactive({ a: '' })
    const wrapper = mount(Form, {
      props: { model },
      slots: { default: () => <FormItem name="a"><Input v-model:value={model.a} /></FormItem> },
    })
    await wrapper.find('input').setValue('1')
    expect(wrapper.findComponent(Form).emitted('fieldsChange')).toBeTruthy()
    wrapper.unmount()
  })

  it('reports to a listener that is added later, with all fields', async () => {
    const onFieldsChange = vi.fn()
    const listener = shallowRef<any>()
    const model = reactive({ a: '', b: '' })
    const wrapper = mount(defineComponent({
      setup: () => () => (
        <Form model={model} onFieldsChange={listener.value}>
          <FormItem name="a"><Input v-model:value={model.a} /></FormItem>
          <FormItem name="b"><Input v-model:value={model.b} /></FormItem>
        </Form>
      ),
    }))
    await wrapper.findAll('input')[0]!.setValue('1')
    listener.value = onFieldsChange
    await nextTick()
    await wrapper.findAll('input')[0]!.setValue('2')
    await nextTick()

    expect(onFieldsChange).toHaveBeenCalled()
    const [changed, all] = onFieldsChange.mock.calls[0]!
    expect(changed.map((field: any) => field.name)).toEqual([['a']])
    expect(all.map((field: any) => field.name)).toEqual([['a'], ['b']])
    wrapper.unmount()
  })
})

describe('validateMessages', () => {
  it('accepts an array as a message', async () => {
    const validateMessages = { required: ['need ', <b>this</b>] } as any
    const error: any = await validateRules(['a'], '', [{ required: true }], { validateMessages } as any, false, { name: 'a' })
      .catch(errors => errors)
    expect(error[0].errors.flat()).toHaveLength(2)
  })

  it('gives every field its own copy of a vnode message', async () => {
    const text = shallowRef('one')
    const Live = defineComponent({ setup: () => () => <i>{text.value}</i> })
    const model = reactive({ a: '', b: '' })
    const formRef = shallowRef<any>()
    const validateMessages = { required: h('span', { class: 'message' }, [h(Live)]) } as any
    const wrapper = mount(() => (
      <Form ref={formRef} model={model} validateMessages={validateMessages}>
        <FormItem name="a" rules={[{ required: true }]}><Input v-model:value={model.a} /></FormItem>
        <FormItem name="b" rules={[{ required: true }]}><Input v-model:value={model.b} /></FormItem>
      </Form>
    ))
    await formRef.value.validateFields().catch(() => {})
    await vi.waitFor(() => expect(wrapper.findAll('.message')).toHaveLength(2))

    await wrapper.findAll('input')[0]!.setValue('1')
    await vi.waitFor(() => expect(wrapper.findAll('.ant-form-item')[0]!.classes()).not.toContain('ant-form-item-has-error'))
    await new Promise(resolve => setTimeout(resolve, 50))
    text.value = 'two'
    await nextTick()
    expect(wrapper.findAll('.ant-form-item')[1]!.find('.message').text()).toBe('two')
    wrapper.unmount()
  })

  it('overrides single messages and keeps the other defaults', async () => {
    const validate = (value: any, rule: any) => validateRules(
      ['field'],
      value,
      [rule],
      { validateMessages: { required: 'need ${name}', types: { email: 'bad mail' } } } as any,
      false,
      { name: 'field' },
    ).then(() => [], (errors: any[]) => errors.flatMap(({ errors }) => errors))

    expect(await validate('', { required: true })).toEqual(['need field'])
    expect(await validate('x', { type: 'email' })).toEqual(['bad mail'])
    expect((await validate('x', { type: 'url' }))[0]).toContain('is not a valid url')
  })
})
