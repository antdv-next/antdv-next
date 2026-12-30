import type { InputRef } from '@v-c/input'
import { mount } from '@vue/test-utils'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { defineComponent, shallowRef } from 'vue'
import useRemovePasswordTimeout from '../hooks/useRemovePasswordTimeout'

// https://github.com/ant-design/ant-design/pull/60388
describe('input value attribute cleanup', () => {
  beforeEach(() => {
    vi.useFakeTimers()
  })
  afterEach(() => {
    vi.useRealTimers()
  })

  it('coalesces a burst, allows the next cleanup and cancels pending work on unmount', () => {
    const input = document.createElement('input')
    input.type = 'password'
    input.setAttribute('value', 'sample')

    let cleanup!: () => void
    const wrapper = mount(defineComponent(() => {
      cleanup = useRemovePasswordTimeout(shallowRef({ input } as unknown as InputRef))
      return () => null
    }))

    const baseline = vi.getTimerCount()
    cleanup()
    cleanup()
    cleanup()
    expect(vi.getTimerCount()).toBe(baseline + 1)
    vi.runOnlyPendingTimers()
    expect(input.hasAttribute('value')).toBe(false)

    input.setAttribute('value', 'next')
    cleanup()
    vi.runOnlyPendingTimers()
    expect(input.hasAttribute('value')).toBe(false)

    input.setAttribute('value', 'pending')
    cleanup()
    wrapper.unmount()
    vi.runOnlyPendingTimers()
    expect(input.getAttribute('value')).toBe('pending')
  })
})
