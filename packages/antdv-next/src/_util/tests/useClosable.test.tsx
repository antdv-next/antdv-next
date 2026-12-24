import { describe, expect, it } from 'vitest'
import { computed, defineComponent } from 'vue'
import useClosable, { computeClosable } from '../hooks/useClosable'
import { mount } from '/@tests/utils'

describe('useClosable', () => {
  it('should localize the close control without overriding a custom icon label', () => {
    const [, closeIcon, , ariaProps] = computeClosable(
      computed(() => ({
        closable: true,
        closeIcon: <span aria-label="Custom icon" />,
      })),
      computed(() => null),
      undefined,
      'Localized close',
    )

    expect(ariaProps).toEqual({ 'aria-label': 'Localized close' })

    const wrapper = mount({ render: () => closeIcon })
    expect(wrapper.find('span').attributes('aria-label')).toBe('Custom icon')

    const [, , , customAriaProps] = computeClosable(
      computed(() => ({ closable: { 'aria-label': 'Custom close' } })),
      computed(() => null),
      undefined,
      'Localized close',
    )
    expect(customAriaProps).toEqual({ 'aria-label': 'Custom close' })
  })

  it('treats null closable as unset in computeClosable', () => {
    const [withDisabledContext] = computeClosable(
      computed(() => ({ closable: null })),
      computed(() => ({ closable: false })),
    )
    expect(withDisabledContext).toBe(false)

    const [withoutContextAndFallback] = computeClosable(
      computed(() => ({ closable: null })),
      computed(() => null),
    )
    expect(withoutContextAndFallback).toBe(false)

    const [withClosableFallback] = computeClosable(
      computed(() => ({ closable: null })),
      computed(() => null),
      computed(() => ({ closable: true })),
    )
    expect(withClosableFallback).toBe(true)
  })

  it('treats null closable as unset in the useClosable hook', () => {
    let closableInfo: readonly any[] | undefined
    const wrapper = mount(defineComponent({
      setup() {
        const info = useClosable(
          computed(() => ({ closable: null })),
          computed(() => ({ closable: false })),
        )
        return () => {
          closableInfo = info.value
          return null
        }
      },
    }))

    expect(closableInfo?.[0]).toBe(false)

    wrapper.unmount()
  })
})
