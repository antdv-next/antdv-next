import type { FormInstance } from '..'
import { describe, expect, it } from 'vitest'
import { defineComponent, nextTick, reactive, shallowRef } from 'vue'
import Form, { FormItem } from '..'
import { flushPromises, mount } from '/@tests/utils'

async function flushForm() {
  await nextTick()
  await flushPromises()
  await nextTick()
}

describe('formItem aria attributes', () => {
  it('renders and associates a numeric zero label', async () => {
    const wrapper = mount(defineComponent(() => () => (
      <Form>
        <FormItem name="field" label={0}>
          <input />
        </FormItem>
      </Form>
    )), { attachTo: document.body })

    await flushForm()
    const label = wrapper.find('label')
    const input = wrapper.find('input')
    expect(label.text()).toBe('0')
    expect(label.attributes('for')).toBe('field')
    expect(input.attributes('id')).toBe('field')

    wrapper.unmount()
  })

  it('sets aria-required when the required prop is set', async () => {
    const model = reactive({ username: '' })

    const wrapper = mount(defineComponent(() => () => (
      <Form model={model}>
        <FormItem name="username" label="Username" required>
          <input value={model.username} />
        </FormItem>
      </Form>
    )), { attachTo: document.body })

    await flushForm()
    expect(wrapper.find('input').attributes('aria-required')).toBe('true')

    wrapper.unmount()
  })

  it('sets aria-required when rules contain a required rule', async () => {
    const model = reactive({ username: '' })

    const wrapper = mount(defineComponent(() => () => (
      <Form model={model}>
        <FormItem name="username" label="Username" rules={[{ required: true, message: 'Required' }]}>
          <input value={model.username} />
        </FormItem>
      </Form>
    )), { attachTo: document.body })

    await flushForm()
    expect(wrapper.find('input').attributes('aria-required')).toBe('true')

    wrapper.unmount()
  })

  it('required={false} overrides rules-derived required', async () => {
    const model = reactive({ username: '' })

    const wrapper = mount(defineComponent(() => () => (
      <Form model={model}>
        <FormItem
          name="username"
          label="Username"
          required={false}
          rules={[{ required: true, message: 'Required' }]}
        >
          <input value={model.username} />
        </FormItem>
      </Form>
    )), { attachTo: document.body })

    await flushForm()
    expect(wrapper.find('input').attributes('aria-required')).toBeUndefined()
    expect(wrapper.find('label').classes()).not.toContain('ant-form-item-required')

    wrapper.unmount()
  })

  it('does not set aria attributes on a plain optional field', async () => {
    const model = reactive({ username: '' })

    const wrapper = mount(defineComponent(() => () => (
      <Form model={model}>
        <FormItem name="username" label="Username">
          <input value={model.username} />
        </FormItem>
      </Form>
    )), { attachTo: document.body })

    await flushForm()
    const input = wrapper.find('input')
    expect(input.attributes('aria-required')).toBeUndefined()
    expect(input.attributes('aria-invalid')).toBeUndefined()
    expect(input.attributes('aria-describedby')).toBeUndefined()

    wrapper.unmount()
  })

  it('sets aria-invalid and aria-describedby after a failed validation', async () => {
    const formRef = shallowRef<FormInstance>()
    const model = reactive({ username: '' })

    const wrapper = mount(defineComponent(() => () => (
      <Form ref={formRef as any} model={model}>
        <FormItem name="username" label="Username" rules={[{ required: true, message: 'Required' }]}>
          <input value={model.username} />
        </FormItem>
      </Form>
    )), { attachTo: document.body })

    await flushForm()
    await expect(formRef.value!.validateFields()).rejects.toMatchObject({
      errorFields: [{ name: ['username'], errors: ['Required'] }],
    })
    await flushForm()

    const input = wrapper.find('input')
    expect(input.attributes('aria-invalid')).toBe('true')
    expect(input.attributes('aria-describedby')).toBe('username_help')
    expect(wrapper.find('#username_help').exists()).toBe(true)

    wrapper.unmount()
  })

  it('points aria-describedby at the help id when there are only warnings', async () => {
    const formRef = shallowRef<FormInstance>()
    const model = reactive({ username: 'Invalid number' })

    const wrapper = mount(defineComponent(() => () => (
      <Form ref={formRef as any} model={model}>
        <FormItem name="username" rules={[{ len: 3, warningOnly: true }]}>
          <input value={model.username} />
        </FormItem>
      </Form>
    )), { attachTo: document.body })

    await flushForm()
    await formRef.value!.validateFields()
    await flushForm()

    const input = wrapper.find('input')
    expect(wrapper.find('.ant-form-item-explain-warning').exists()).toBe(true)
    expect(input.attributes('aria-describedby')).toBe('username_help')
    expect(input.attributes('aria-invalid')).toBeUndefined()
    expect(wrapper.find('.ant-form-item-explain').attributes('id')).toBe('username_help')

    wrapper.unmount()
  })

  it('points aria-describedby at help and extra elements', async () => {
    const model = reactive({ username: '' })

    const wrapper = mount(defineComponent(() => () => (
      <Form model={model}>
        <FormItem name="username" label="Username" help="Some help" extra="Some extra">
          <input value={model.username} />
        </FormItem>
      </Form>
    )), { attachTo: document.body })

    await flushForm()
    expect(wrapper.find('input').attributes('aria-describedby')).toBe('username_help username_extra')
    expect(wrapper.find('#username_help').exists()).toBe(true)
    expect(wrapper.find('#username_extra').exists()).toBe(true)

    wrapper.unmount()
  })

  it('only lists extra when no help or errors exist', async () => {
    const model = reactive({ username: '' })

    const wrapper = mount(defineComponent(() => () => (
      <Form model={model}>
        <FormItem name="username" label="Username" extra="Some extra">
          <input value={model.username} />
        </FormItem>
      </Form>
    )), { attachTo: document.body })

    await flushForm()
    expect(wrapper.find('input').attributes('aria-describedby')).toBe('username_extra')

    wrapper.unmount()
  })

  it('keeps the control own aria-describedby and appends help and extra ids', async () => {
    const wrapper = mount(defineComponent(() => () => (
      <Form>
        <FormItem name="test" help="This is a help" extra="This is a extra message">
          <input aria-describedby="custom" />
        </FormItem>
      </Form>
    )), { attachTo: document.body })

    await flushForm()
    expect(wrapper.find('input').attributes('aria-describedby')).toBe('custom test_help test_extra')

    wrapper.unmount()
  })

  it('keeps the control own aria-describedby when there are errors', async () => {
    const formRef = shallowRef<FormInstance>()
    const model = reactive({ test: '' })

    const wrapper = mount(defineComponent(() => () => (
      <Form ref={formRef as any} model={model}>
        <FormItem name="test" rules={[{ required: true, message: 'Required' }]}>
          <input aria-describedby="custom" value={model.test} />
        </FormItem>
      </Form>
    )), { attachTo: document.body })

    await flushForm()
    await expect(formRef.value!.validateFields()).rejects.toBeTruthy()
    await flushForm()

    expect(wrapper.find('input').attributes('aria-describedby')).toBe('custom test_help')

    wrapper.unmount()
  })

  it('keeps only the control description when noStyle omits the description elements', async () => {
    const wrapper = mount(defineComponent(() => () => (
      <Form>
        <FormItem name="test" noStyle help={0} extra="More">
          <input aria-describedby="custom" />
        </FormItem>
      </Form>
    )), { attachTo: document.body })

    await flushForm()
    expect(wrapper.find('#test_help').exists()).toBe(false)
    expect(wrapper.find('#test_extra').exists()).toBe(false)
    expect(wrapper.find('input').attributes('aria-describedby')).toBe('custom')

    wrapper.unmount()
  })

  it('links numeric help to the control alongside its own description and extra', async () => {
    const wrapper = mount(defineComponent(() => () => (
      <Form>
        <FormItem name="test" help={0} extra="More">
          <input aria-describedby="custom" />
        </FormItem>
      </Form>
    )), { attachTo: document.body })

    await flushForm()
    expect(wrapper.find('#test_help').text()).toBe('0')
    expect(wrapper.find('input').attributes('aria-describedby')).toBe('custom test_help test_extra')

    wrapper.unmount()
  })

  it('does not reference help when an explicit empty help replaces errors', async () => {
    const formRef = shallowRef<FormInstance>()
    const model = reactive({ test: '' })

    const wrapper = mount(defineComponent(() => () => (
      <Form ref={formRef as any} model={model}>
        <FormItem name="test" help="" rules={[{ required: true, message: 'Required' }]}>
          <input value={model.test} />
        </FormItem>
      </Form>
    )), { attachTo: document.body })

    await flushForm()
    await expect(formRef.value!.validateFields()).rejects.toBeTruthy()
    await flushForm()

    expect(wrapper.find('.ant-form-item-explain').text()).toBe('')
    expect(wrapper.find('input').attributes('aria-invalid')).toBe('true')
    expect(wrapper.find('input').attributes('aria-describedby')).toBeUndefined()

    wrapper.unmount()
  })

  it('leaves the control own aria-describedby alone without help, extra or errors', async () => {
    const wrapper = mount(defineComponent(() => () => (
      <Form>
        <FormItem name="test">
          <input aria-describedby="custom" />
        </FormItem>
      </Form>
    )), { attachTo: document.body })

    await flushForm()
    expect(wrapper.find('input').attributes('aria-describedby')).toBe('custom')

    wrapper.unmount()
  })
})
