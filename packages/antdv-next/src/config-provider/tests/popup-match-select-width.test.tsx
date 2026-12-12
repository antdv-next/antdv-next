import type { ConfigProviderProps } from '..'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { h } from 'vue'
import ConfigProvider from '..'
import Select from '../../select'
import { mount, waitFakeTimer } from '/@tests/utils'

describe('configProvider popupMatchSelectWidth', () => {
  beforeEach(() => {
    vi.useFakeTimers()
  })

  afterEach(() => {
    vi.useRealTimers()
    document.body.innerHTML = ''
  })

  it('accepts a number type in props', () => {
    const config: ConfigProviderProps = { popupMatchSelectWidth: 300 }
    expect(config.popupMatchSelectWidth).toBe(300)
  })

  it('passes a number width to Select popup', async () => {
    const warnSpy = vi.spyOn(console, 'warn').mockImplementation(() => {})
    mount(ConfigProvider, {
      attachTo: document.body,
      props: { popupMatchSelectWidth: 300 },
      slots: {
        default: () => h(Select, {
          open: true,
          options: [{ label: 'a', value: 'a' }],
        }),
      },
    })
    await waitFakeTimer()

    const popup = document.querySelector('.ant-select-dropdown') as HTMLElement | null
    expect(popup).toBeTruthy()
    expect(popup!.style.width).toBe('300px')

    const invalidPropWarnings = warnSpy.mock.calls.filter(args =>
      String(args[0]).includes('Invalid prop') && String(args[0]).includes('popupMatchSelectWidth'),
    )
    expect(invalidPropWarnings).toHaveLength(0)
    warnSpy.mockRestore()
  })
})
