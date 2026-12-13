import type { FormProps } from '..'
import scrollIntoView from 'scroll-into-view-if-needed'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { nextTick, reactive } from 'vue'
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
})
