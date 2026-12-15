import { mount } from '@vue/test-utils'
import { describe, expect, it, vi } from 'vitest'
import ActionButton from '../ActionButton'

// https://github.com/ant-design/ant-design/pull/59730
describe('actionButton', () => {
  it.each([
    ['modal-like (no args)', {}],
    ['popconfirm-like (emitEvent)', { emitEvent: true, quitOnNullishReturnValue: true }],
  ] as const)('should allow retry after actionFn throws synchronously: %s', async (_, extraProps) => {
    const error = new Error('Action failed')
    let calls = 0
    // Keep `length === 0` so the modal branch calls `actionFn()` without `close`
    const actionFn = vi.fn(() => {
      calls += 1
      if (calls === 1) {
        throw error
      }
    })
    const close = vi.fn()
    const errorHandler = vi.fn()

    const wrapper = mount(ActionButton, {
      props: {
        prefixCls: 'ant-btn',
        actionFn,
        close,
        ...extraProps,
      },
      slots: { default: () => 'OK' },
      global: {
        config: { errorHandler },
      },
    })

    await wrapper.find('button').trigger('click')
    expect(errorHandler).toHaveBeenCalled()
    expect(errorHandler.mock.calls[0]![0]).toBe(error)
    expect(close).not.toHaveBeenCalled()

    await wrapper.find('button').trigger('click')
    expect(actionFn).toHaveBeenCalledTimes(2)
    expect(close).toHaveBeenCalledTimes(1)

    wrapper.unmount()
  })

  it('should allow retry after actionFn with close argument throws synchronously', async () => {
    const error = new Error('Action failed')
    let calls = 0
    // `length === 1` goes through the `actionFn(close)` branch
    const actionFn = vi.fn((close: () => void) => {
      calls += 1
      if (calls === 1) {
        throw error
      }
      close()
    })
    const close = vi.fn()
    const errorHandler = vi.fn()

    const wrapper = mount(ActionButton, {
      props: {
        prefixCls: 'ant-btn',
        actionFn,
        close,
      },
      slots: { default: () => 'OK' },
      global: {
        config: { errorHandler },
      },
    })

    await wrapper.find('button').trigger('click')
    expect(errorHandler).toHaveBeenCalled()
    expect(errorHandler.mock.calls[0]![0]).toBe(error)
    expect(close).not.toHaveBeenCalled()

    await wrapper.find('button').trigger('click')
    expect(actionFn).toHaveBeenCalledTimes(2)
    expect(close).toHaveBeenCalledTimes(1)

    wrapper.unmount()
  })
})
