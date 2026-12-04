import { afterEach, describe, expect, it, vi } from 'vitest'
import scrollTo from '../scrollTo'

describe('scrollTo', () => {
  afterEach(() => {
    vi.useRealTimers()
  })

  it('should scroll immediately and call callback when duration is not positive', () => {
    const callback = vi.fn()
    const div = document.createElement('div')
    const cancel = scrollTo(1000, {
      callback,
      duration: 0,
      getContainer: () => div,
    })

    expect(div.scrollTop).toBe(1000)
    expect(callback).toHaveBeenCalledTimes(1)
    expect(() => cancel()).not.toThrow()
    expect(cancel()).toBeUndefined()
  })

  it.each([450, 0])('preserves the target window horizontal offset (duration %s)', async (duration) => {
    vi.useFakeTimers()
    const iframe = document.createElement('iframe')
    document.body.appendChild(iframe)
    const target = iframe.contentWindow!
    const hostDescriptor = Object.getOwnPropertyDescriptor(window, 'pageXOffset')
    Object.defineProperty(window, 'pageXOffset', { value: 23, configurable: true })
    Object.defineProperty(target, 'pageXOffset', { value: 137, configurable: true })
    const scrollToSpy = vi.spyOn(target, 'scrollTo').mockImplementation(() => {})

    try {
      const callback = vi.fn()
      scrollTo(1000, { getContainer: () => target, duration, callback })
      await vi.advanceTimersByTimeAsync(duration + 100)
      expect(callback).toHaveBeenCalledTimes(1)
      expect(scrollToSpy).toHaveBeenCalled()
      scrollToSpy.mock.calls.forEach(([x]) => {
        expect(x).toBe(137)
      })
      expect(scrollToSpy).toHaveBeenLastCalledWith(137, 1000)
      expect(window.pageXOffset).toBe(23)
    }
    finally {
      scrollToSpy.mockRestore()
      if (hostDescriptor)
        Object.defineProperty(window, 'pageXOffset', hostDescriptor)
      else
        delete (window as any).pageXOffset
      iframe.remove()
    }
  })
})
