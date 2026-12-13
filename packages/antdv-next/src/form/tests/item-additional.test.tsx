import type { FormInstance } from '..'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { nextTick, reactive, shallowRef } from 'vue'
import Form, { FormItem } from '..'
import { enableAutoUnmount, flushPromises, mount } from '/@tests/utils'

enableAutoUnmount(afterEach)

async function flushForm() {
  await nextTick()
  await flushPromises()
  await nextTick()
}

describe('form item additional area', () => {
  it('does not mount the additional area without help, errors or extra', async () => {
    const wrapper = mount(() => (
      <Form model={reactive({ username: '' })}>
        <FormItem name="username" label="Username">
          <input />
        </FormItem>
      </Form>
    ), { attachTo: document.body })

    expect(wrapper.find('.ant-form-item-additional').exists()).toBe(false)

    // The margin is measured after mount; it must not bring the area back.
    await flushForm()

    expect(wrapper.find('.ant-form-item-additional').exists()).toBe(false)
    expect(wrapper.find('.ant-form-item-explain').exists()).toBe(false)
  })

  it('mounts the explain area for a static help text on the first render', () => {
    const wrapper = mount(() => (
      <Form model={reactive({ username: '' })}>
        <FormItem name="username" label="Username" help="Use 4 to 16 characters.">
          <input />
        </FormItem>
      </Form>
    ), { attachTo: document.body })

    expect(wrapper.find('.ant-form-item-additional').exists()).toBe(true)
    expect(wrapper.find('.ant-form-item-explain').text()).toBe('Use 4 to 16 characters.')
  })

  it('mounts the explain area once validation fails', async () => {
    const wrapper = mount(() => (
      <Form model={reactive({ username: '' })}>
        <FormItem name="username" label="Username" rules={[{ required: true, message: 'Username required' }]}>
          <input />
        </FormItem>
      </Form>
    ), { attachTo: document.body })

    expect(wrapper.find('.ant-form-item-additional').exists()).toBe(false)

    await wrapper.find('form').trigger('submit')
    await flushForm()

    expect(wrapper.find('.ant-form-item-additional').exists()).toBe(true)
    expect(wrapper.find('.ant-form-item-explain').text()).toBe('Username required')
  })

  it('unmounts the additional area after the error is cleared', async () => {
    const formRef = shallowRef<FormInstance>()
    const model = reactive({ username: '' })
    const wrapper = mount(() => (
      <Form ref={formRef as any} model={model}>
        <FormItem name="username" label="Username" rules={[{ required: true, message: 'Username required' }]}>
          <input />
        </FormItem>
      </Form>
    ), {
      attachTo: document.body,
      // The area is released from the leave transition's after-leave hook.
      global: { stubs: { 'transition': false, 'transition-group': false } },
    })

    await formRef.value!.validateFields().catch(() => {})
    await flushForm()

    expect(wrapper.find('.ant-form-item-additional').exists()).toBe(true)

    model.username = 'antdv'
    await formRef.value!.validateFields()

    await vi.waitFor(() => {
      expect(wrapper.find('.ant-form-item-additional').exists()).toBe(false)
    }, { timeout: 3000 })
  })
})
