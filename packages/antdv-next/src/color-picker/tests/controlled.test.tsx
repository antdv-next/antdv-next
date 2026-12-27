import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest'
import { nextTick, shallowRef } from 'vue'
import ColorPicker from '..'
import { enableAutoUnmount, mount, waitFakeTimer } from '/@tests/utils'

// The panel and the trigger show the bound value, also when it does not follow the picked color

async function flush() {
  await waitFakeTimer(150, 10)
  await nextTick()
}

function query<T extends HTMLElement = HTMLElement>(selector: string, index = 0) {
  const element = document.querySelectorAll<T>(selector)[index]
  if (!element)
    throw new Error(`There is no element ${index} for ${selector}`)
  return element
}

function fireMouse(target: EventTarget, type: string, pageX: number, pageY: number) {
  const event = new MouseEvent(type, { bubbles: true, cancelable: true })
  Object.defineProperties(event, { pageX: { value: pageX }, pageY: { value: pageY } })
  target.dispatchEvent(event)
}

async function type(selector: string, value: string) {
  const input = query<HTMLInputElement>(selector)
  input.focus()
  input.value = value
  input.dispatchEvent(new Event('input', { bubbles: true }))
  await flush()
  input.dispatchEvent(new Event('change', { bubbles: true }))
  input.blur()
  await flush()
}

const hexInput = '.ant-color-picker-hex-input input'
const alphaInput = '.ant-color-picker-alpha-input input'
const panelHandle = '.ant-color-picker-select .ant-color-picker-handler'

function shown() {
  return {
    trigger: query('.ant-color-picker-trigger .ant-color-picker-color-block-inner').style.background,
    hex: query<HTMLInputElement>(hexInput).value.toLowerCase(),
    alpha: query<HTMLInputElement>(alphaInput).value,
    mode: document.querySelector('.ant-segmented-item-selected')?.textContent,
    handle: query(panelHandle).parentElement!.style.cssText,
  }
}

describe('color-picker with a bound value', () => {
  enableAutoUnmount(afterEach)

  let offsetParent: PropertyDescriptor | undefined

  beforeAll(() => {
    offsetParent = Object.getOwnPropertyDescriptor(HTMLElement.prototype, 'offsetParent')
    Object.defineProperty(HTMLElement.prototype, 'offsetParent', { configurable: true, get: () => document.body })
  })

  beforeEach(() => {
    vi.useFakeTimers()
    vi.spyOn(HTMLElement.prototype, 'getBoundingClientRect').mockReturnValue({ x: 0, y: 0, left: 0, top: 0, right: 100, bottom: 100, width: 100, height: 100 } as DOMRect)
  })

  afterEach(() => {
    vi.restoreAllMocks()
    vi.clearAllTimers()
    vi.useRealTimers()
  })

  afterAll(() => {
    if (offsetParent)
      Object.defineProperty(HTMLElement.prototype, 'offsetParent', offsetParent)
  })

  const pick = {
    'hex input': () => type(hexInput, 'ff0000'),
    'alpha input': () => type(alphaInput, '50'),
    'mode': async () => {
      query('.ant-segmented-item-input', 1).click()
      await flush()
    },
    'clear': async () => {
      query('.ant-color-picker-clear').click()
      await flush()
    },
    'panel': async () => {
      fireMouse(query('.ant-color-picker-select'), 'mousedown', 20, 30)
      await flush()
      fireMouse(document, 'mousemove', 40, 50)
      await flush()
      fireMouse(document, 'mouseup', 40, 50)
      await flush()
    },
  }

  it.each(Object.entries(pick))('keeps the bound value: %s', async (_, change) => {
    const onChange = vi.fn()
    mount(() => <ColorPicker open allowClear mode={['single', 'gradient']} value="#1677ff" onChange={onChange} />, { attachTo: document.body })
    await flush()
    const before = shown()
    expect(before).toMatchObject({ trigger: 'rgb(22, 119, 255)', hex: '1677ff', alpha: '100%', mode: 'Single' })

    await change()
    expect(onChange).toHaveBeenCalled()
    expect(shown()).toEqual(before)
  })

  it('moves the handle of the panel while dragging and shows the value that changeComplete sets', async () => {
    const color = shallowRef<any>('#1677ff')
    mount(() => <ColorPicker open value={color.value} onChangeComplete={(next: any) => color.value = next.toHexString()} />, { attachTo: document.body })
    await flush()
    const before = shown()

    fireMouse(query('.ant-color-picker-select'), 'mousedown', 20, 30)
    await flush()
    const first = shown()
    fireMouse(document, 'mousemove', 40, 50)
    await flush()
    const second = shown()
    expect(first.handle).not.toBe(before.handle)
    expect(second.handle).not.toBe(first.handle)
    expect(second.trigger).toBe(before.trigger)

    fireMouse(document, 'mouseup', 40, 50)
    await flush()
    expect(color.value).not.toBe('#1677ff')
    expect(shown().hex).toBe(color.value.slice(1))
    expect(shown().handle).toBe(second.handle)
  })

  it('shows null as no color instead of the default value', async () => {
    const value = shallowRef<any>(null)
    mount(() => <ColorPicker value={value.value} defaultValue="#ff0000" />, { attachTo: document.body })
    await flush()
    expect(document.querySelector('.ant-color-picker-trigger .ant-color-picker-clear')).toBeTruthy()
    value.value = '#00ff00'
    await flush()
    expect(query('.ant-color-picker-color-block-inner').style.background).toBe('rgb(0, 255, 0)')
  })

  it('follows a value that becomes undefined', async () => {
    const value = shallowRef<any>('#00ff00')
    mount(() => <ColorPicker value={value.value} />, { attachTo: document.body })
    await flush()
    value.value = undefined
    await flush()
    expect(document.querySelector('.ant-color-picker-trigger .ant-color-picker-clear')).toBeTruthy()
  })
})
