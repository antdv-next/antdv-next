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
  const event = new MouseEvent(type, { bubbles: true, cancelable: true, clientX: pageX, clientY: pageY })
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

  it.each([
    ['moving a stop', 20, [60, 50], [[0, '#ff0000'], [60, '#00ff00'], [100, '#0000ff']]],
    ['adding a stop', 80, undefined, [[0, '#ff0000'], [20, '#00ff00'], [80, '#0040bf'], [100, '#0000ff']]],
    ['removing a stop', 20, [20, 250], [[0, '#ff0000'], [100, '#0000ff']]],
  ])('gives the dragged gradient to changeComplete: %s', async (_, start, moveTo, expected) => {
    const color = shallowRef<any>([
      { percent: 0, color: '#ff0000' },
      { percent: 20, color: '#00ff00' },
      { percent: 100, color: '#0000ff' },
    ])
    const stops = (value: any) => value.getColors().map((stop: any) => [stop.percent, stop.color.toHexString()])
    const onChange = vi.fn()
    const onChangeComplete = vi.fn((next: any) => color.value = next)
    mount(() => <ColorPicker open mode="gradient" value={color.value} onChange={onChange} onChangeComplete={onChangeComplete} />, { attachTo: document.body })
    await flush()
    const handles = () => Array.from(document.querySelectorAll<HTMLElement>('.ant-color-picker-gradient-slider .ant-slider-handle[aria-valuenow]'), handle => Number.parseFloat(handle.style.insetInlineStart || handle.style.left))

    const target = start === 20
      ? query('.ant-color-picker-gradient-slider .ant-slider-handle[aria-valuenow]', 1)
      : query('.ant-color-picker-gradient-slider')
    const [endX, endY] = moveTo ?? [start, 50]
    fireMouse(target, 'mousedown', start, 50)
    await flush()
    if (moveTo) {
      fireMouse(document, 'mousemove', endX!, endY!)
      await flush()
    }
    fireMouse(document, 'mouseup', endX!, endY!)
    await flush()

    expect(stops(onChange.mock.lastCall![0])).toEqual(expected)
    expect(onChangeComplete).toHaveBeenCalledTimes(1)
    expect(stops(onChangeComplete.mock.lastCall![0])).toEqual(expected)
    expect(handles()).toEqual(expected.map(([percent]) => percent))
  })

  describe('dragging a gradient stop that the bound value does not follow', () => {
    const slider = '.ant-color-picker-gradient-slider'
    const stops = [
      { percent: 10, color: '#ff0000' },
      { percent: 40, color: '#00ff00' },
      { percent: 90, color: '#0000ff' },
    ]
    const getStops = (color: any) => color.getColors().map((stop: any) => [stop.percent, stop.color.toHexString()])
    const handles = () => Array.from(document.querySelectorAll<HTMLElement>(`${slider} .ant-slider-handle[aria-valuenow]`))
    const positions = () => handles().map(handle => Number.parseFloat(handle.style.insetInlineStart || handle.style.left))
    const activeStops = () => handles().flatMap((handle, index) => handle.classList.contains('ant-color-picker-slider-handle-active') ? [index] : [])
    const triggerColor = () => query('.ant-color-picker-trigger .ant-color-picker-color-block-inner').style.background

    async function press(target: EventTarget, x: number) {
      fireMouse(target, 'mousedown', x, 50)
      await flush()
    }
    async function move(x: number, y = 50) {
      fireMouse(document, 'mousemove', x, y)
      await flush()
    }
    async function release(x: number, y = 50) {
      fireMouse(document, 'mouseup', x, y)
      await flush()
    }

    async function mountPicker(props: Record<string, any> = {}, follow = true) {
      const color = shallowRef<any>(stops)
      const state = shallowRef<Record<string, any>>({ open: true, mode: 'gradient', ...props })
      const onChangeComplete = vi.fn((next: any) => {
        if (follow)
          color.value = next
      })
      const wrapper = mount(() => <ColorPicker value={color.value} onChangeComplete={onChangeComplete} {...state.value} />, { attachTo: document.body })
      await flush()
      return { color, state, onChangeComplete, wrapper }
    }

    it('moves the stop with the pointer and keeps it active, also past another stop', async () => {
      const { color } = await mountPicker()
      const trigger = triggerColor()

      await press(handles()[0]!, 10)
      await move(25)
      expect(positions()).toEqual([25, 40, 90])
      await move(60)
      expect(positions().sort((a, b) => a - b)).toEqual([40, 60, 90])
      expect(query<HTMLInputElement>(hexInput).value.toLowerCase()).toBe('ff0000')
      // Only the panel follows the pointer
      expect(triggerColor()).toBe(trigger)

      await release(60)
      expect(getStops(color.value)).toEqual([[40, '#00ff00'], [60, '#ff0000'], [90, '#0000ff']])
      expect(positions()).toEqual([40, 60, 90])
      expect(activeStops()).toEqual([1])
      expect(query<HTMLInputElement>(hexInput).value.toLowerCase()).toBe('ff0000')
      expect(triggerColor()).not.toBe(trigger)
    })

    it.each([
      ['between two stops', 65, 2],
      ['after the last stop', 95, 3],
    ])('shows and activates an added stop: %s', async (_, x, index) => {
      const { color } = await mountPicker()
      const expected = [10, 40, 90, x].sort((a, b) => a - b)

      await press(query(slider), x)
      expect(positions()).toEqual(expected)
      await release(x)

      expect(positions()).toEqual(expected)
      expect(activeStops()).toEqual([index])
      expect(`#${query<HTMLInputElement>(hexInput).value.toLowerCase()}`).toBe(getStops(color.value)[index][1])
    })

    it.each<[string, number | undefined, number, [number, number][], number[], number]>([
      ['moving a stop', 1, 40, [[50, 50], [60, 50]], [10, 60, 90], 1],
      ['adding a stop', undefined, 95, [], [10, 40, 90, 95], 2],
      // The slider keeps the handle that is dragged out until the drag ends
      ['removing a stop', 2, 90, [[90, 250]], [10, 40, 90], 2],
    ])('shows the bound value again after the drag when it never changes: %s', async (_, index, start, path, dragged, active) => {
      const { onChangeComplete } = await mountPicker({}, false)
      const trigger = triggerColor()

      if (index !== undefined)
        handles()[index]!.focus()
      await press(index === undefined ? query(slider) : handles()[index]!, start)
      for (const [x, y] of path)
        await move(x, y)
      expect(positions()).toEqual(dragged)
      await release(...(path[path.length - 1] ?? [start, 50]) as [number, number])

      expect(onChangeComplete).toHaveBeenCalledTimes(1)
      expect(positions()).toEqual([10, 40, 90])
      expect(activeStops()).toEqual([active])
      expect(triggerColor()).toBe(trigger)

      // The next drag starts from the bound value
      await press(handles()[0]!, 10)
      await move(20)
      await release(20)
      expect(getStops(onChangeComplete.mock.lastCall![0])).toEqual([[20, '#ff0000'], [40, '#00ff00'], [90, '#0000ff']])
      expect(positions()).toEqual([10, 40, 90])
    })

    it('keeps the last stop active after the active stop was removed', async () => {
      const { color } = await mountPicker()
      const saturation = () => query('.ant-color-picker-saturation').style.backgroundColor
      const removeLast = async () => {
        handles()[2]!.focus()
        await press(handles()[2]!, 90)
        await move(90, 250)
        await release(90, 250)
        expect(getStops(color.value)).toEqual([[10, '#ff0000'], [40, '#00ff00']])
        expect(activeStops()).toEqual([1])
      }

      await removeLast()
      color.value = stops
      await flush()
      expect(activeStops()).toEqual([1])

      // A touch does not focus the handle that it drags
      await removeLast()
      await press(handles()[0]!, 10)
      await move(20)
      expect(activeStops()).toEqual([1])
      expect(saturation()).toBe('rgb(0, 255, 0)')
      await release(20)
      expect(activeStops()).toEqual([0])
      expect(saturation()).toBe('rgb(255, 0, 0)')
    })

    it('activates an added stop when the bound value takes it later', async () => {
      const { color, onChangeComplete } = await mountPicker({}, false)
      await press(query(slider), 95)
      await release(95)
      expect(activeStops()).toEqual([2])

      color.value = onChangeComplete.mock.lastCall![0]
      await flush()
      expect(positions()).toEqual([10, 40, 90, 95])
      expect(activeStops()).toEqual([3])
    })

    it('completes the drag when the picker is closed before the release', async () => {
      const { state, onChangeComplete } = await mountPicker({}, false)
      await press(handles()[1]!, 40)
      await move(60)
      state.value = { ...state.value, open: false }
      await flush()
      await release(60)
      expect(getStops(onChangeComplete.mock.lastCall![0])).toEqual([[10, '#ff0000'], [60, '#00ff00'], [90, '#0000ff']])

      state.value = { ...state.value, open: true }
      await flush()
      expect(positions()).toEqual([10, 40, 90])
    })

    it.each([
      ['the popup is destroyed', { open: false }, { open: true }],
      ['the gradient mode is left', { value: '#1677ff' }, {}],
    ])('drops the dragged stops when %s', async (_, leave, back) => {
      const { state, onChangeComplete } = await mountPicker({ mode: ['single', 'gradient'], destroyOnHidden: true })
      const initial = state.value
      await press(handles()[1]!, 40)
      await move(60)
      expect(positions()).toEqual([10, 60, 90])

      state.value = { ...initial, ...leave }
      await flush()
      await flush()
      expect(document.querySelector(slider)).toBeNull()
      await release(60)
      expect(onChangeComplete).not.toHaveBeenCalled()

      state.value = { ...initial, ...back }
      await flush()
      expect(positions()).toEqual([10, 40, 90])
    })

    it('gives the bound gradient to changeComplete when no stop was dragged', async () => {
      const { onChangeComplete } = await mountPicker({}, false)
      // A rejected drag must not leave its stops behind
      await press(handles()[1]!, 40)
      await move(60)
      await release(60)
      onChangeComplete.mockClear()

      const key = { key: 'ArrowLeft', keyCode: 37, which: 37, bubbles: true }
      handles()[1]!.dispatchEvent(new KeyboardEvent('keydown', key))
      handles()[1]!.dispatchEvent(new KeyboardEvent('keyup', key))
      await flush()
      expect(onChangeComplete).toHaveBeenCalledTimes(1)
      expect(getStops(onChangeComplete.mock.lastCall![0])).toEqual([[10, '#ff0000'], [40, '#00ff00'], [90, '#0000ff']])
    })

    it('gives the value that the change listener sets to changeComplete', async () => {
      const color = shallowRef<any>(stops)
      const onChangeComplete = vi.fn()
      const round = (next: any) => next.getColors().map((stop: any) => ({ percent: Math.round(stop.percent / 10) * 10, color: stop.color.toHexString() }))
      mount(() => <ColorPicker open mode="gradient" value={color.value} onChange={(next: any) => color.value = round(next)} onChangeComplete={onChangeComplete} />, { attachTo: document.body })
      await flush()

      await press(handles()[1]!, 40)
      await move(58)
      await move(62)
      expect(positions()).toEqual([10, 60, 90])
      await release(62)
      expect(positions()).toEqual([10, 60, 90])
      expect(getStops(onChangeComplete.mock.lastCall![0])).toEqual([[10, '#ff0000'], [60, '#00ff00'], [90, '#0000ff']])
    })

    it('gives an opaque color to changeComplete with disabledAlpha', async () => {
      const color = shallowRef<any>([{ percent: 0, color: '#ff000080' }, { percent: 100, color: '#0000ff80' }])
      const onChangeComplete = vi.fn()
      mount(() => <ColorPicker open mode="gradient" disabledAlpha value={color.value} onChange={(next: any) => color.value = next} onChangeComplete={onChangeComplete} />, { attachTo: document.body })
      await flush()
      await press(handles()[0]!, 0)
      await release(0)
      expect(onChangeComplete).toHaveBeenCalledTimes(1)
      expect(getStops(onChangeComplete.mock.lastCall![0]).map((stop: any) => stop[1])).toEqual(['#ff0000'])
    })
  })

  it('changes the second stop of a cleared gradient', async () => {
    const onChange = vi.fn()
    mount(() => <ColorPicker open mode="gradient" value={null} onChange={onChange} />, { attachTo: document.body })
    await flush()
    query('.ant-color-picker-gradient-slider .ant-slider-handle[aria-valuenow]', 1).focus()
    await flush()
    expect(query('.ant-color-picker-slider-handle-active').getAttribute('aria-valuenow')).toBe('100')

    await type(hexInput, '00ff00')
    expect(onChange.mock.lastCall![0].getColors()[1].color.toHexString()).toBe('#00ff00')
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
