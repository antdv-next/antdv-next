import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { nextTick, ref } from 'vue'
import Cascader, { CascaderPanel } from '../../cascader'
import ColorPicker from '../../color-picker'
import ConfigProvider from '../../config-provider'
import Slider from '../../slider'
import TreeSelect from '../../tree-select'
import { enableAutoUnmount, mount } from '/@tests/utils'

// A data entry control shows the bound value, also when the user picks another one and the bound value stays the same

function query(selector: string, index = 0) {
  const element = document.querySelectorAll<HTMLElement>(selector)[index]
  if (!element)
    throw new Error(`There is no element ${index} for ${selector}`)
  return element
}

const click = (selector: string, index = 0) => query(selector, index).click()
const texts = (selector: string) => Array.from(document.querySelectorAll(selector), element => element.textContent)

async function flush() {
  await nextTick()
  await vi.advanceTimersByTimeAsync(400)
}

const options = ['a', 'b', 'c'].map(value => ({ value, label: value }))
const treeData = ['a', 'b', 'c'].map(value => ({ value, title: value }))
const presets = [{ key: 'preset', label: 'Preset', colors: ['#ff0000'], defaultOpen: true }]

interface ControlledCase {
  name: string
  render: (props: Record<string, any>) => any
  change: () => void
  value: any
  picked: any
  shown: () => any
  before: any
  after: any
  /** The `@v-c` package still shows the picked value, see `itControlled` */
  pending?: boolean
}

function pressLeft() {
  query('.ant-slider-handle').dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowLeft', keyCode: 37, which: 37, bubbles: true } as any))
}
const handles = () => Array.from(document.querySelectorAll('.ant-slider-handle[aria-valuenow]'), handle => handle.getAttribute('aria-valuenow'))
const selectedNodes = () => [texts('.ant-select-content'), texts('.ant-select-tree-treenode-selected')]
const checkedItems = () => texts('.ant-cascader-menu-item:has(.ant-cascader-checkbox-checked)')
const triggerColor = () => query('.ant-color-picker-trigger .ant-color-picker-color-block-inner').style.background

const controls: ControlledCase[] = [
  { name: 'Slider', pending: true, value: 10, picked: 9, render: props => <Slider {...props} />, change: pressLeft, shown: handles, before: ['10'], after: ['9'] },
  { name: 'Slider (range)', pending: true, value: [10, 20], picked: [9, 20], render: props => <Slider range {...props} />, change: pressLeft, shown: handles, before: ['10', '20'], after: ['9', '20'] },
  { name: 'TreeSelect', pending: true, value: 'a', picked: 'b', render: props => <TreeSelect open treeData={treeData} {...props} />, change: () => click('.ant-select-tree-node-content-wrapper', 1), shown: selectedNodes, before: [['a'], ['a']], after: [['b'], ['b']] },
  { name: 'Cascader', pending: true, value: ['a'], picked: ['b'], render: props => <Cascader open options={options} {...props} />, change: () => click('.ant-cascader-menu-item', 1), shown: () => texts('.ant-select-content'), before: ['a'], after: ['b'] },
  { name: 'Cascader (multiple)', pending: true, value: [['a']], picked: [['a'], ['b']], render: props => <Cascader open multiple options={options} {...props} />, change: () => click('.ant-cascader-checkbox', 1), shown: checkedItems, before: ['a'], after: ['a', 'b'] },
  { name: 'Cascader.Panel', pending: true, value: [['a']], picked: [['a'], ['b']], render: props => <CascaderPanel multiple options={options} {...props} />, change: () => click('.ant-cascader-checkbox', 1), shown: checkedItems, before: ['a'], after: ['a', 'b'] },
  { name: 'ColorPicker', value: '#1677ff', picked: '#ff0000', render: props => <ColorPicker open presets={presets} valueFormat="hex" {...props} />, change: () => click('.ant-color-picker-presets-color'), shown: triggerColor, before: 'rgb(22, 119, 255)', after: 'rgb(255, 0, 0)' },
]

// `@v-c/slider` 1.1.16, `@v-c/tree-select` 1.1.9 and `@v-c/cascader` 1.1.10 keep the picked value in their own state.
// These cases report a failure once a fixed version is installed: remove `pending` then.
const itControlled = (pending?: boolean) => pending ? it.fails : it

describe('controlled value of the data entry controls', () => {
  enableAutoUnmount(afterEach)

  beforeEach(() => {
    vi.useFakeTimers()
  })

  afterEach(() => {
    vi.useRealTimers()
  })

  async function setup(render: () => any) {
    mount(() => (
      <ConfigProvider theme={{ zeroRuntime: true }} wave={{ disabled: true }}>
        {render()}
      </ConfigProvider>
    ), { attachTo: document.body })
    await flush()
  }

  controls.forEach(({ name, pending, render, change, value, shown, before }) => {
    itControlled(pending)(`keep the value when the update is not handled: ${name}`, async () => {
      const onChange = vi.fn()
      await setup(() => render({ value, onChange }))
      expect(shown()).toEqual(before)
      change()
      await flush()
      expect(onChange).toHaveBeenCalledTimes(1)
      expect(shown()).toEqual(before)

      // The next pick starts from the bound value again
      change()
      await flush()
      expect(onChange).toHaveBeenCalledTimes(2)
      expect(onChange.mock.calls[1]![0]).toEqual(onChange.mock.calls[0]![0])
      expect(shown()).toEqual(before)
    })
  })

  controls.forEach(({ name, pending, render, change, value, shown, before }) => {
    itControlled(pending)(`show the old value when the change listener puts it back: ${name}`, async () => {
      const model = ref(value)
      await setup(() => render({
        'value': model.value,
        'onUpdate:value': (next: any) => model.value = next,
        'onChange': () => model.value = value,
      }))
      change()
      await flush()
      expect(model.value).toEqual(value)
      expect(shown()).toEqual(before)
    })
  })

  it.each(controls)('show the picked value with v-model: $name', async ({ render, change, value, picked, shown, after }) => {
    const model = ref(value)
    await setup(() => render({ 'value': model.value, 'onUpdate:value': (next: any) => model.value = next }))
    change()
    await flush()
    expect(model.value).toEqual(picked)
    expect(shown()).toEqual(after)
  })

  it.each(controls)('show the picked value without a value: $name', async ({ render, change, value, shown, after }) => {
    await setup(() => render({ defaultValue: value }))
    change()
    await flush()
    expect(shown()).toEqual(after)
  })

  describe('dragging a Slider', () => {
    beforeEach(() => {
      // 1px on the rail equals 1
      vi.spyOn(HTMLElement.prototype, 'getBoundingClientRect').mockReturnValue({ x: 0, y: 0, left: 0, top: 0, right: 100, bottom: 10, width: 100, height: 10 } as DOMRect)
    })

    afterEach(() => {
      vi.restoreAllMocks()
    })

    function fireMouse(target: EventTarget, type: string, pageX: number) {
      const event = new MouseEvent(type, { bubbles: true, cancelable: true })
      Object.defineProperties(event, { pageX: { value: pageX }, pageY: { value: 0 } })
      target.dispatchEvent(event)
    }

    /** Drags the first handle and collects what is shown after each event, without waiting longer than a tick */
    async function drag(path: number[]) {
      const seen: any[] = []
      fireMouse(query('.ant-slider-handle'), 'mousedown', path[0]!)
      await nextTick()
      for (const x of path.slice(1)) {
        fireMouse(document, 'mousemove', x)
        await nextTick()
        seen.push(handles().join())
      }
      fireMouse(document, 'mouseup', path[path.length - 1]!)
      await flush()
      seen.push(handles().join())
      return seen
    }

    it('follows the mouse with v-model', async () => {
      const model = ref<any>(10)
      const onChangeComplete = vi.fn()
      await setup(() => <Slider v-model:value={model.value} onChangeComplete={onChangeComplete} />)
      expect(await drag([10, 11, 15, 30, 25])).toEqual(['11', '15', '30', '25', '25'])
      expect(model.value).toBe(25)
      expect(onChangeComplete.mock.calls).toEqual([[25]])
    })

    it('follows the mouse with v-model when a handle passes the other one (range)', async () => {
      const model = ref<any>([10, 20])
      await setup(() => <Slider range v-model:value={model.value} />)
      expect(await drag([10, 15, 25, 40])).toEqual(['15,20', '25,20', '40,20', '20,40'])
      expect(model.value).toEqual([20, 40])
    })

    itControlled(true)('follows the mouse up to the limit that the change listener sets', async () => {
      const model = ref<any>(10)
      await setup(() => <Slider v-model:value={model.value} onChange={(value: any) => model.value = Math.min(value, 20)} />)
      expect(await drag([10, 15, 25, 40, 18])).toEqual(['15', '20', '20', '18', '18'])
    })

    itControlled(true)('stays at the value when the update is not handled', async () => {
      await setup(() => <Slider value={10} />)
      expect(await drag([10, 15, 25])).toEqual(['10', '10', '10'])
    })
  })
})
