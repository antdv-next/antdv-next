import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { defineComponent, nextTick, reactive } from 'vue'
import Form, { FormItem } from '..'
import Cascader, { CascaderPanel } from '../../cascader'
import Checkbox, { CheckboxGroup } from '../../checkbox'
import ColorPicker from '../../color-picker'
import ConfigProvider from '../../config-provider'
import { InputOTP } from '../../input'
import Radio, { RadioButton, RadioGroup } from '../../radio'
import Rate from '../../rate'
import Segmented from '../../segmented'
import Slider from '../../slider'
import Switch from '../../switch'
import TreeSelect from '../../tree-select'
import { enableAutoUnmount, mount } from '/@tests/utils'

// The order and the number of the events that a data entry control reports to its FormItem

type Bind = (prop?: string) => Record<string, any>

function query(selector: string, index = 0) {
  const element = document.querySelectorAll<HTMLElement>(selector)[index]
  if (!element)
    throw new Error(`There is no element ${index} for ${selector}`)
  return element
}

const click = (selector: string, index = 0) => query(selector, index).click()

async function flush() {
  await nextTick()
  await vi.advanceTimersByTimeAsync(400)
}

function type(value: string, index = 0) {
  const input = query('input', index) as HTMLInputElement
  input.value = value
  input.dispatchEvent(new Event('input', { bubbles: true }))
}

async function setup(
  render: (bind: Bind) => any,
  { initial, itemProps, onChange }: { initial?: any, itemProps?: any, onChange?: (model: Record<string, any>) => void } = {},
) {
  const model = reactive<Record<string, any>>({ field: initial })
  const events: string[] = []
  const validator = vi.fn(async (_rule: any, _value: any) => {})
  const bind: Bind = (prop = 'value') => ({
    [prop]: model.field,
    [`onUpdate:${prop}`]: (value: any) => {
      events.push('update')
      model.field = value
    },
    onChange: () => {
      events.push('change')
      onChange?.(model)
    },
  })
  mount(() => (
    <ConfigProvider theme={{ zeroRuntime: true }} wave={{ disabled: true }}>
      <Form model={model}>
        <FormItem name="field" rules={[{ validator }]} {...itemProps} v-slots={{ default: () => render(bind) }} />
      </Form>
      <button id="outside" />
    </ConfigProvider>
  ), { attachTo: document.body })
  await flush()
  return { model, events, validator }
}

const options = ['a', 'b', 'c'].map(value => ({ value, label: value }))
const treeData = ['a', 'b', 'c'].map(value => ({ value, title: value }))
const presets = [{ key: 'preset', label: 'Preset', colors: ['#ff0000'], defaultOpen: true }]

describe('events of a data entry control in a FormItem', () => {
  enableAutoUnmount(afterEach)

  beforeEach(() => {
    vi.useFakeTimers()
  })

  afterEach(() => {
    vi.useRealTimers()
  })

  describe('focus and blur', () => {
    interface FocusControl {
      name: string
      render: (props: Record<string, any>) => any
      /** Also validates when it is not the direct child of the FormItem */
      nested?: boolean
    }

    const controls: FocusControl[] = [
      { name: 'Radio', render: props => <Radio {...props}>a</Radio> },
      { name: 'Radio.Button', render: props => <RadioButton {...props}>a</RadioButton> },
      { name: 'Radio.Group', nested: true, render: props => <RadioGroup options={options} {...props} /> },
      { name: 'Radio.Group with children', nested: true, render: props => <RadioGroup {...props}><Radio value="a">a</Radio></RadioGroup> },
      { name: 'Segmented', render: props => <Segmented options={options} {...props} /> },
      { name: 'Input.OTP', render: props => <InputOTP length={4} {...props} /> },
      { name: 'Checkbox', nested: true, render: props => <Checkbox {...props}>a</Checkbox> },
    ]

    it.each(controls)('run the matching rules once and emit once: $name', async ({ render }) => {
      const onFocus = vi.fn()
      const onBlur = vi.fn()
      const { validator } = await setup(() => render({ onFocus, onBlur }), { itemProps: { validateTrigger: ['focus', 'blur'] } })

      query('input').focus()
      await flush()
      expect(onFocus).toHaveBeenCalledTimes(1)
      expect(onFocus.mock.calls[0]![0].target).toBe(query('input'))
      expect(validator).toHaveBeenCalledTimes(1)
      expect(onBlur).not.toHaveBeenCalled()

      query('#outside').focus()
      await flush()
      expect(onBlur).toHaveBeenCalledTimes(1)
      expect(onBlur.mock.calls[0]![0].target).toBe(query('input'))
      expect(validator).toHaveBeenCalledTimes(2)

      // Each blur counts, not only the first one
      query('input').focus()
      query('input').blur()
      await flush()
      expect(onBlur).toHaveBeenCalledTimes(2)
      expect(validator).toHaveBeenCalledTimes(4)
    })

    it.each(controls.filter(({ nested }) => nested))('run the blur rules once inside of an element: $name', async ({ render }) => {
      const { validator } = await setup(() => <div>{render({})}</div>, { itemProps: { validateTrigger: 'blur' } })
      query('input').focus()
      query('input').blur()
      await flush()
      expect(validator).toHaveBeenCalledTimes(1)
    })

    it('run the blur rules once for a component that passes the blur of its Checkbox on', async () => {
      const Wrapper = defineComponent({
        emits: ['blur'],
        setup: (_, { emit }) => () => <div><Checkbox onBlur={(e: FocusEvent) => emit('blur', e)} /></div>,
      })
      const { validator } = await setup(() => <Wrapper />, { itemProps: { validateTrigger: 'blur' } })
      query('input').focus()
      query('input').blur()
      await flush()
      expect(validator).toHaveBeenCalledTimes(1)
    })

    it('run the blur rules once for Checkbox.Group', async () => {
      const { validator } = await setup(() => <CheckboxGroup options={options} />, { itemProps: { validateTrigger: 'blur' } })
      query('input').focus()
      query('input').blur()
      await flush()
      expect(validator).toHaveBeenCalledTimes(1)
    })

    it('report the focus of the Segmented itself', async () => {
      const onFocus = vi.fn()
      const onBlur = vi.fn()
      const { validator } = await setup(() => <Segmented options={options} onFocus={onFocus} onBlur={onBlur} />, { itemProps: { validateTrigger: 'blur' } })
      query('.ant-segmented').focus()
      query('.ant-segmented').blur()
      await flush()
      expect(onFocus).toHaveBeenCalledTimes(1)
      expect(onBlur).toHaveBeenCalledTimes(1)
      expect(validator).toHaveBeenCalledTimes(1)
    })

    // A browser moves the focus before it changes the value: from the root of the Segmented to the pressed
    // option, and from one radio to the next one with the arrow keys. jsdom does not, so it is done by hand.
    const movingControls = [
      { name: 'Segmented (mouse)', first: '.ant-segmented', render: (props: any) => <Segmented options={options} {...props} /> },
      { name: 'Segmented (keyboard)', first: 'input', render: (props: any) => <Segmented options={options} {...props} /> },
      { name: 'Radio.Group', first: 'input', render: (props: any) => <RadioGroup options={options} {...props} /> },
      { name: 'Radio.Group with children', first: 'input', render: (props: any) => (
        <RadioGroup {...props}>
          <Radio value="a">a</Radio>
          <Radio value="b">b</Radio>
        </RadioGroup>
      ) },
    ]

    describe.each([
      { place: 'as the child', wrap: (node: any) => node },
      { place: 'inside of an element', wrap: (node: any) => <div>{node}</div>, nested: true },
    ])('moving the focus within the control $place', ({ wrap, nested }) => {
      it.each(movingControls.filter(({ name }) => !nested || name.startsWith('Radio')))('do not validate the previous value: $name', async ({ first, render }) => {
        const onFocus = vi.fn()
        const onBlur = vi.fn()
        const { validator, model } = await setup(bind => wrap(render({ ...bind(), onFocus, onBlur })), { itemProps: { validateTrigger: ['focus', 'blur'] } })
        const focusCalls = nested ? 0 : 1

        query(first).focus()
        query('input', 1).focus()
        click('input', 1)
        await flush()
        expect(model.field).toBe('b')
        expect(onFocus).toHaveBeenCalledTimes(1)
        expect(onFocus.mock.calls[0]![0].target).toBe(query(first))
        expect(onBlur).not.toHaveBeenCalled()
        expect(validator).toHaveBeenCalledTimes(focusCalls)

        query('#outside').focus()
        await flush()
        expect(onFocus).toHaveBeenCalledTimes(1)
        expect(onBlur).toHaveBeenCalledTimes(1)
        expect(validator).toHaveBeenCalledTimes(focusCalls + 1)
        expect(validator.mock.lastCall![1]).toBe('b')
      })
    })

    it('do not report a blur when Input.OTP moves the focus to another cell', async () => {
      const onBlur = vi.fn()
      const { validator, model } = await setup(bind => <InputOTP length={4} {...bind()} onBlur={onBlur} />, { itemProps: { validateTrigger: 'blur' } })
      query('input').focus()
      type('1')
      await flush()
      expect(document.activeElement).toBe(query('input', 1))
      type('2', 1)
      await flush()
      expect(document.activeElement).toBe(query('input', 2))
      expect(onBlur).not.toHaveBeenCalled()
      expect(validator).not.toHaveBeenCalled()

      query('#outside').focus()
      await flush()
      expect(onBlur).toHaveBeenCalledTimes(1)
      expect(model.field).toBe('12')
      expect(validator.mock.calls.map(([, value]) => value)).toEqual(['12'])
    })
  })

  describe('change', () => {
    interface ChangeControl {
      name: string
      render: (bind: Bind) => any
      change: () => void
      initial?: any
      /** What the listener sets instead of the value that the user picks */
      other: any
    }

    const pressLeft = () => {
      query('.ant-slider-handle').dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowLeft', keyCode: 37, which: 37, bubbles: true } as any))
    }

    const controls: ChangeControl[] = [
      { name: 'Rate', initial: 0, other: 5, render: bind => <Rate {...bind()} />, change: () => click('.ant-rate-star > div', 2) },
      { name: 'Slider', initial: 10, other: 50, render: bind => <Slider {...bind()} />, change: pressLeft },
      { name: 'Slider (range)', initial: [10, 20], other: [50, 60], render: bind => <Slider range {...bind()} />, change: pressLeft },
      { name: 'Checkbox.Group', initial: [], other: ['c'], render: bind => <CheckboxGroup options={options} {...bind()} />, change: () => click('input', 1) },
      { name: 'TreeSelect', initial: 'a', other: 'c', render: bind => <TreeSelect open treeData={treeData} {...bind()} />, change: () => click('.ant-select-tree-node-content-wrapper', 1) },
      { name: 'Cascader', initial: ['a'], other: ['c'], render: bind => <Cascader open options={options} {...bind()} />, change: () => click('.ant-cascader-menu-item', 1) },
      { name: 'Cascader.Panel', initial: ['a'], other: ['c'], render: bind => <CascaderPanel options={options} {...bind()} />, change: () => click('.ant-cascader-menu-item', 1) },
      { name: 'ColorPicker', initial: '#1677ff', other: '#00ff00', render: bind => <ColorPicker open presets={presets} {...bind()} />, change: () => click('.ant-color-picker-presets-color') },
      { name: 'Switch (checked)', initial: 'off', other: 'other', render: bind => <Switch checkedValue="on" unCheckedValue="off" {...bind('checked')} />, change: () => click('button') },
      { name: 'Switch (value)', initial: 'off', other: 'other', render: bind => <Switch checkedValue="on" unCheckedValue="off" {...bind()} />, change: () => click('button') },
    ]

    it.each(controls)('comes after the update, so its listener has the last word: $name', async ({ render, change, initial, other }) => {
      const { model, events, validator } = await setup(render, { initial, onChange: model => model.field = other })
      change()
      expect(events).toEqual(['update', 'change'])
      await flush()
      expect(events).toEqual(['update', 'change'])
      expect(model.field).toEqual(other)
      expect(validator).toHaveBeenCalledTimes(1)
      expect(validator.mock.calls[0]![1]).toEqual(other)
    })
  })
})
