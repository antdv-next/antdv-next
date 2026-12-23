import type { AvatarProps } from '..'
import { flushPromises } from '@vue/test-utils'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { shallowRef } from 'vue'
import Avatar from '..'
import { mount } from '/@tests/utils'

// https://github.com/ant-design/ant-design/pull/60267
describe('avatar breakpoint subscription', () => {
  beforeEach(() => {
    vi.spyOn(window, 'matchMedia').mockImplementation(query => ({
      matches: query.includes('max-width'),
      media: query,
      addEventListener: vi.fn(),
      removeEventListener: vi.fn(),
    }) as unknown as MediaQueryList)
  })

  afterEach(() => {
    vi.restoreAllMocks()
  })

  it('only subscribes to breakpoints for responsive sizes', async () => {
    const size = shallowRef<AvatarProps['size']>(32)
    const wrapper = mount(() => <Avatar size={size.value} />)
    await flushPromises()
    const avatar = wrapper.find<HTMLElement>('.ant-avatar')
    expect(window.matchMedia).not.toHaveBeenCalled()
    expect(avatar.element.style.width).toBe('32px')

    size.value = { xs: 48 }
    await flushPromises()
    expect(window.matchMedia).toHaveBeenCalled()
    expect(avatar.element.style.width).toBe('48px')

    vi.mocked(window.matchMedia).mockClear()
    size.value = {}
    await flushPromises()
    expect(window.matchMedia).not.toHaveBeenCalled()
    expect(avatar.element.style.width).toBe('')
    wrapper.unmount()
  })
})
