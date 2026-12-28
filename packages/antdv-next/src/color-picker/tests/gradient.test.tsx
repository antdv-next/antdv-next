import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest'
import { nextTick, shallowRef } from 'vue'
import ColorPicker from '..'
import { mount, waitFakeTimer } from '/@tests/utils'

async function flushColorPickerTimer() {
  await waitFakeTimer(150, 10)
  await nextTick()
}

describe('color-picker gradient', () => {
  let originOffsetParentDescriptor: PropertyDescriptor | undefined

  beforeAll(() => {
    originOffsetParentDescriptor = Object.getOwnPropertyDescriptor(HTMLElement.prototype, 'offsetParent')
    Object.defineProperty(HTMLElement.prototype, 'offsetParent', {
      configurable: true,
      get: () => document.body,
    })
  })

  beforeEach(() => {
    vi.useFakeTimers()
  })

  afterEach(() => {
    vi.clearAllTimers()
    vi.useRealTimers()
    document.body.innerHTML = ''
  })

  afterAll(() => {
    if (originOffsetParentDescriptor) {
      Object.defineProperty(HTMLElement.prototype, 'offsetParent', originOffsetParentDescriptor)
    }
  })

  // https://github.com/ant-design/ant-design/pull/60353
  it('shows the clear button only with allowClear', async () => {
    const allowClear = shallowRef(false)
    mount(() => (
      <ColorPicker mode={['single', 'gradient']} defaultValue="#123456" open allowClear={allowClear.value} />
    ), { attachTo: document.body })
    await flushColorPickerTimer()

    expect(document.querySelector('.ant-segmented')).toBeTruthy()
    expect(document.querySelector('.ant-color-picker-clear')).toBeFalsy()

    allowClear.value = true
    await flushColorPickerTimer()
    expect(document.querySelector('.ant-color-picker-clear')).toBeTruthy()
  })

  it('switches single mode to gradient mode', async () => {
    const onChange = vi.fn()
    mount(ColorPicker, {
      attachTo: document.body,
      props: {
        mode: ['single', 'gradient'],
        defaultValue: '#123456',
        open: true,
        onChange,
      },
    })
    await flushColorPickerTimer()

    const gradientInput = document.querySelectorAll<HTMLElement>('.ant-segmented-item-input')[1]
    expect(gradientInput).toBeTruthy()
    gradientInput?.click()
    await flushColorPickerTimer()

    expect(onChange).toHaveBeenCalled()
    // @ts-expect-error esnext
    const cssValue = onChange.mock.calls.at(-1)?.[1]
    expect(String(cssValue)).toContain('linear-gradient')
  })

  it('switches gradient mode to single mode', async () => {
    const onChange = vi.fn()
    mount(ColorPicker, {
      attachTo: document.body,
      props: {
        mode: ['single', 'gradient'],
        defaultValue: [
          { color: '#FF0000', percent: 0 },
          { color: '#0000FF', percent: 100 },
        ],
        open: true,
        onChange,
      },
    })
    await flushColorPickerTimer()

    const singleInput = document.querySelector<HTMLElement>('.ant-segmented-item-input')
    expect(singleInput).toBeTruthy()
    singleInput?.click()
    await flushColorPickerTimer()

    expect(onChange).toHaveBeenCalled()
    // @ts-expect-error esnext
    const cssValue = onChange.mock.calls.at(-1)?.[1]
    expect(cssValue).toBe('rgb(255,0,0)')
  })

  it('removes active gradient point by keyboard delete', async () => {
    const onChange = vi.fn()
    mount(ColorPicker, {
      attachTo: document.body,
      props: {
        mode: ['single', 'gradient'],
        defaultValue: [
          { color: '#FF0000', percent: 0 },
          { color: '#00FF00', percent: 50 },
          { color: '#0000FF', percent: 100 },
        ],
        open: true,
        onChange,
      },
    })
    await flushColorPickerTimer()

    const handle = document.querySelector<HTMLElement>('.ant-slider-handle-1')
    expect(handle).toBeTruthy()
    handle?.dispatchEvent(new KeyboardEvent('keydown', { key: 'Delete', bubbles: true }))
    await flushColorPickerTimer()

    expect(onChange).toHaveBeenCalled()
    // @ts-expect-error esnext
    const cssValue = String(onChange.mock.calls.at(-1)?.[1] ?? '')
    expect(cssValue).toContain('linear-gradient')
    expect(cssValue).toContain('rgb(0,255,0)')
  })

  // https://github.com/ant-design/ant-design/pull/59837
  it.each(['Delete', 'Backspace'])('keeps at least two gradient stops on %s', async (key) => {
    const onChange = vi.fn()
    const onChangeComplete = vi.fn()
    mount(ColorPicker, {
      attachTo: document.body,
      props: {
        mode: 'gradient',
        defaultValue: [
          { color: '#ff0000', percent: 0 },
          { color: '#0000ff', percent: 100 },
        ],
        open: true,
        onChange,
        onChangeComplete,
      },
    })
    await flushColorPickerTimer()

    document.querySelectorAll<HTMLElement>('.ant-color-picker-gradient-slider [role="slider"]').forEach((handle) => {
      handle.dispatchEvent(new KeyboardEvent('keydown', { key, bubbles: true }))
    })
    await flushColorPickerTimer()

    expect(document.querySelectorAll('.ant-color-picker-gradient-slider [role="slider"]')).toHaveLength(2)
    expect(onChange).not.toHaveBeenCalled()
    expect(onChangeComplete).not.toHaveBeenCalled()
  })

  it('can delete the last of three stops and keep editing the remaining gradient', async () => {
    const onChange = vi.fn()
    const onChangeComplete = vi.fn()
    mount(ColorPicker, {
      attachTo: document.body,
      props: {
        mode: 'gradient',
        defaultValue: [
          { color: '#ff0000', percent: 0 },
          { color: '#00ff00', percent: 50 },
          { color: '#0000ff', percent: 100 },
        ],
        open: true,
        onChange,
        onChangeComplete,
      },
    })
    await flushColorPickerTimer()

    const lastHandle = document.querySelector<HTMLElement>('.ant-slider-handle-3')!
    lastHandle.focus()
    await flushColorPickerTimer()
    lastHandle.dispatchEvent(new KeyboardEvent('keydown', { key: 'Delete', bubbles: true }))
    await flushColorPickerTimer()

    expect(document.querySelectorAll('.ant-color-picker-gradient-slider [role="slider"]')).toHaveLength(2)
    // @ts-expect-error esnext
    expect(onChange.mock.calls.at(-1)?.[1]).toBe('linear-gradient(90deg, rgb(255,0,0) 0%, rgb(0,255,0) 50%)')
    // @ts-expect-error esnext
    expect(onChangeComplete.mock.calls.at(-1)?.[0].getColors()).toHaveLength(2)

    const hexInput = document.querySelector<HTMLInputElement>('.ant-color-picker-hex-input input')!
    hexInput.value = 'ffffff'
    hexInput.dispatchEvent(new Event('input', { bubbles: true }))
    hexInput.dispatchEvent(new Event('change', { bubbles: true }))
    await flushColorPickerTimer()

    // @ts-expect-error esnext
    expect(onChange.mock.calls.at(-1)?.[1]).toBe('linear-gradient(90deg, rgb(255,0,0) 0%, rgb(255,255,255) 50%)')
  })

  it('falls back to gradient mode when only gradient is configured', async () => {
    mount(ColorPicker, {
      attachTo: document.body,
      props: {
        mode: ['gradient'],
        defaultValue: '#F00',
        open: true,
      },
    })
    await flushColorPickerTimer()

    expect(document.querySelector('.ant-color-picker-gradient-slider')).toBeTruthy()
  })

  it('does not crash with empty gradient value', async () => {
    const wrapper = mount(ColorPicker, {
      attachTo: document.body,
      props: {
        mode: ['single', 'gradient'],
        defaultValue: [],
        open: true,
      },
    })

    await flushColorPickerTimer()
    expect(document.querySelector('.ant-color-picker')).toBeTruthy()
    wrapper.unmount()
  })

  describe('dragging stops', () => {
    const stops = [
      { color: '#ff0000', percent: 10 },
      { color: '#00ff00', percent: 30 },
      { color: '#0000ff', percent: 50 },
      { color: '#ffff00', percent: 70 },
      { color: '#ff00ff', percent: 90 },
    ]

    beforeEach(() => {
      // 1px on the bar equals 1%
      vi.spyOn(HTMLElement.prototype, 'getBoundingClientRect').mockReturnValue({
        x: 0,
        y: 0,
        left: 0,
        top: 0,
        right: 100,
        bottom: 10,
        width: 100,
        height: 10,
      } as DOMRect)
    })

    afterEach(() => {
      vi.mocked(HTMLElement.prototype.getBoundingClientRect).mockRestore()
    })

    function fireMouse(target: EventTarget, type: string, pageX: number, pageY: number) {
      const event = new MouseEvent(type, { bubbles: true, cancelable: true })
      Object.defineProperties(event, { pageX: { value: pageX }, pageY: { value: pageY } })
      target.dispatchEvent(event)
    }

    async function dragStop(index: number, from: number, path: [x: number, y: number][]) {
      const handle = document.querySelectorAll<HTMLElement>('.ant-color-picker-gradient-slider [role="slider"]')[index]!
      fireMouse(handle, 'mousedown', from, 0)
      await flushColorPickerTimer()
      for (const [x, y] of path) {
        fireMouse(document, 'mousemove', x, y)
        await flushColorPickerTimer()
      }
      const [endX, endY] = path[path.length - 1]!
      fireMouse(document, 'mouseup', endX, endY)
      await flushColorPickerTimer()
    }

    const getStops = (color: any) => color.getColors().map((item: any) => `${item.percent}${item.color.toHexString()}`)

    function mountPicker(value: typeof stops, controlled: boolean) {
      const current = shallowRef<any>(value)
      const onChangeComplete = vi.fn()
      mount(() => (
        <ColorPicker
          open
          mode="gradient"
          defaultValue={controlled ? undefined : value}
          value={controlled ? current.value : undefined}
          onChange={(color: any) => {
            current.value = color
          }}
          onChangeComplete={onChangeComplete}
        />
      ), { attachTo: document.body })
      return { current, onChangeComplete }
    }

    it.each([false, true])('removes only the stop dragged off the bar (controlled: %s)', async (controlled) => {
      const { current, onChangeComplete } = mountPicker(stops, controlled)
      await flushColorPickerTimer()

      await dragStop(2, 50, [[50, 140], [50, 180], [50, 220]])

      const expected = ['10#ff0000', '30#00ff00', '70#ffff00', '90#ff00ff']
      expect(getStops(current.value)).toEqual(expected)
      expect(getStops(onChangeComplete.mock.lastCall![0])).toEqual(expected)
    })

    it.each([false, true])('keeps dragging the same stop after it passes another one (controlled: %s)', async (controlled) => {
      const { current, onChangeComplete } = mountPicker([stops[0]!, stops[2]!, stops[4]!], controlled)
      await flushColorPickerTimer()

      await dragStop(0, 10, [[40, 0], [60, 0], [65, 0], [70, 0]])

      const expected = ['50#0000ff', '70#ff0000', '90#ff00ff']
      expect(getStops(current.value)).toEqual(expected)
      expect(getStops(onChangeComplete.mock.lastCall![0])).toEqual(expected)
    })

    it('starts the next drag from a controlled value changed in between', async () => {
      const { current } = mountPicker(stops, true)
      await flushColorPickerTimer()
      await dragStop(0, 10, [[15, 0], [20, 0]])
      expect(getStops(current.value)[0]).toBe('20#ff0000')

      current.value = [
        { color: '#000000', percent: 0 },
        { color: '#ffffff', percent: 100 },
      ]
      await flushColorPickerTimer()
      await dragStop(0, 0, [[20, 0], [40, 0]])

      expect(getStops(current.value)).toEqual(['40#000000', '100#ffffff'])
    })
  })
})
