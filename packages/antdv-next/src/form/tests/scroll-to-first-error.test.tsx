import type { FormProps } from '..'
import scrollIntoView from 'scroll-into-view-if-needed'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { nextTick, reactive, ref } from 'vue'
import Form, { FormItem } from '..'
import ConfigProvider from '../../config-provider'
import { enableAutoUnmount, flushPromises, mount } from '/@tests/utils'

vi.mock('scroll-into-view-if-needed', () => ({
  default: vi.fn(),
}))

const scrollIntoViewMock = vi.mocked(scrollIntoView)

enableAutoUnmount(afterEach)

async function flushForm() {
  await nextTick()
  await flushPromises()
  await nextTick()
}

type ScrollToFirstError = FormProps['scrollToFirstError']

async function submitInvalidForm(options: { prop?: ScrollToFirstError, context?: ScrollToFirstError } = {}) {
  const model = reactive({ username: '', password: '' })
  const wrapper = mount(() => (
    <ConfigProvider form={{ scrollToFirstError: options.context }}>
      <Form model={model} scrollToFirstError={options.prop}>
        <FormItem name="username" rules={[{ required: true, message: 'Username required' }]}>
          <input />
        </FormItem>
        <FormItem name="password" rules={[{ required: true, message: 'Password required' }]}>
          <input />
        </FormItem>
      </Form>
    </ConfigProvider>
  ), { attachTo: document.body })

  await wrapper.find('form').trigger('submit')
  await flushForm()

  return wrapper
}

describe('form scrollToFirstError', () => {
  beforeEach(() => {
    scrollIntoViewMock.mockReset()
  })

  it('does not scroll by default', async () => {
    await submitInvalidForm()

    expect(scrollIntoViewMock).not.toHaveBeenCalled()
  })

  it('scrolls to the first error field when enabled', async () => {
    const wrapper = await submitInvalidForm({ prop: true })

    expect(scrollIntoViewMock).toHaveBeenCalledTimes(1)
    expect(scrollIntoViewMock).toHaveBeenCalledWith(
      wrapper.findAll('input')[0]!.element,
      expect.objectContaining({ block: 'nearest' }),
    )
  })

  it('merges custom scroll options over the defaults', async () => {
    await submitInvalidForm({ prop: { block: 'center', behavior: 'smooth' } })

    expect(scrollIntoViewMock).toHaveBeenCalledTimes(1)
    expect(scrollIntoViewMock).toHaveBeenCalledWith(
      expect.anything(),
      expect.objectContaining({ block: 'center', behavior: 'smooth' }),
    )
  })

  it('focuses the field with focus: true', async () => {
    const wrapper = await submitInvalidForm({ prop: { focus: true } })

    expect(scrollIntoViewMock).toHaveBeenCalledTimes(1)
    expect(document.activeElement).toBe(wrapper.findAll('input')[0]!.element)
  })

  it('scrolls without focusing with focus: false', async () => {
    const wrapper = await submitInvalidForm({ prop: { focus: false } })

    expect(scrollIntoViewMock).toHaveBeenCalledTimes(1)
    expect(document.activeElement).not.toBe(wrapper.findAll('input')[0]!.element)
  })

  it('falls back to the context value', async () => {
    await submitInvalidForm({ context: true })

    expect(scrollIntoViewMock).toHaveBeenCalledTimes(1)
  })

  it('does not scroll when the context value is false', async () => {
    await submitInvalidForm({ context: false })

    expect(scrollIntoViewMock).not.toHaveBeenCalled()
  })

  it('lets an explicit false override the context value', async () => {
    await submitInvalidForm({ prop: false, context: true })

    expect(scrollIntoViewMock).not.toHaveBeenCalled()
  })

  // https://github.com/ant-design/ant-design/pull/60269
  describe('with several invalid fields', () => {
    async function submit(wrapper: ReturnType<typeof mount>) {
      await wrapper.find('form').trigger('submit')
      await flushForm()
    }

    const rules = [{ required: true }]

    it('scrolls to the first invalid field in DOM order after replacing a field', async () => {
      const model = reactive<Record<string, string>>({})
      const first = ref('first')
      const onFinishFailed = vi.fn()
      const wrapper = mount(() => (
        <Form model={model} scrollToFirstError={{ focus: true }} onFinishFailed={onFinishFailed}>
          {[first.value, 'second'].map(name => (
            <FormItem key={name} name={name} rules={rules}>
              <input />
            </FormItem>
          ))}
        </Form>
      ), { attachTo: document.body })

      first.value = 'third'
      await flushForm()
      await submit(wrapper)

      // The errors stay in registration order
      expect(onFinishFailed.mock.calls[0]![0].errorFields.map((field: any) => field.name)).toEqual([['second'], ['third']])
      const firstInput = wrapper.find('input').element
      expect(firstInput.id).toBe('third')
      expect(scrollIntoViewMock).toHaveBeenCalledTimes(1)
      expect(scrollIntoViewMock).toHaveBeenCalledWith(firstInput, expect.any(Object))
      expect(document.activeElement).toBe(firstInput)
    })

    it('skips invalid fields without a DOM node', async () => {
      const NoInput = () => null
      const model = reactive<Record<string, string>>({})
      const wrapper = mount(() => (
        <Form model={model} scrollToFirstError>
          <FormItem name="missing" rules={rules}>
            <NoInput />
          </FormItem>
          <FormItem name="visible" rules={rules}>
            <input />
          </FormItem>
        </Form>
      ), { attachTo: document.body })

      await submit(wrapper)

      expect(scrollIntoViewMock).toHaveBeenCalledTimes(1)
      expect(scrollIntoViewMock).toHaveBeenCalledWith(wrapper.find('input').element, expect.any(Object))
    })

    it.each(['hidden', 'collapse'] as const)('skips hidden items and visibility: %s without checkVisibility', async (visibility) => {
      const model = reactive<Record<string, string>>({})
      const wrapper = mount(() => (
        <Form model={model} scrollToFirstError>
          <FormItem name="none" hidden rules={rules}>
            <input />
          </FormItem>
          <FormItem name="invisible" style={{ visibility }} rules={rules}>
            <input />
          </FormItem>
          <FormItem name="visible" rules={rules}>
            <input />
          </FormItem>
        </Form>
      ), { attachTo: document.body })

      const visible = wrapper.find('#visible').element
      Object.defineProperty(wrapper.find('#none').element, 'checkVisibility', { value: undefined })
      // Both controls occupy space even though only one is visible.
      ;[wrapper.find('#invisible').element, visible].forEach((node) => {
        Object.defineProperty(node, 'checkVisibility', { value: undefined })
        Object.defineProperty(node, 'offsetParent', { value: wrapper.element })
      })

      await submit(wrapper)

      expect(scrollIntoViewMock).toHaveBeenCalledTimes(1)
      expect(scrollIntoViewMock).toHaveBeenCalledWith(visible, expect.any(Object))
    })

    it('uses checkVisibility when it is available', async () => {
      const model = reactive<Record<string, string>>({})
      const wrapper = mount(() => (
        <Form model={model} scrollToFirstError>
          <FormItem name="invisible" rules={rules}>
            <input />
          </FormItem>
          <FormItem name="visible" rules={rules}>
            <input />
          </FormItem>
        </Form>
      ), { attachTo: document.body })

      const visible = wrapper.find('#visible').element
      Object.defineProperty(wrapper.find('#invisible').element, 'checkVisibility', { value: () => false })
      Object.defineProperty(visible, 'checkVisibility', { value: () => true })

      await submit(wrapper)

      expect(scrollIntoViewMock).toHaveBeenCalledTimes(1)
      expect(scrollIntoViewMock).toHaveBeenCalledWith(visible, expect.any(Object))
    })

    it('falls back to DOM order when all invalid fields are hidden', async () => {
      const model = reactive<Record<string, string>>({})
      const show = ref(false)
      const wrapper = mount(() => (
        <Form model={model} scrollToFirstError>
          {show.value && (
            <FormItem key="inserted" name="inserted" hidden rules={rules}>
              <input />
            </FormItem>
          )}
          <FormItem key="existing" name="existing" hidden rules={rules}>
            <input />
          </FormItem>
        </Form>
      ), { attachTo: document.body })

      show.value = true
      await flushForm()
      await submit(wrapper)

      expect(scrollIntoViewMock).toHaveBeenCalledTimes(1)
      expect(scrollIntoViewMock).toHaveBeenCalledWith(wrapper.find('#inserted').element, expect.any(Object))
    })
  })
})
