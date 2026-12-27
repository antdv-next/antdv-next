import type { FormInstance } from '..'
import dayjs from 'dayjs'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { defineComponent, nextTick, reactive, ref } from 'vue'
import Form, { FormItem } from '..'
import AutoComplete from '../../auto-complete'
import Cascader from '../../cascader'
import Checkbox, { CheckboxGroup } from '../../checkbox'
import ColorPicker from '../../color-picker'
import ConfigProvider from '../../config-provider'
import DatePicker, { DateRangePicker } from '../../date-picker'
import Input, { InputOTP, InputPassword, InputSearch, TextArea } from '../../input'
import InputNumber from '../../input-number'
import Mentions from '../../mentions'
import Radio, { RadioGroup } from '../../radio'
import Rate from '../../rate'
import Segmented from '../../segmented'
import Select from '../../select'
import Slider from '../../slider'
import Switch from '../../switch'
import TimePicker, { TimeRangePicker } from '../../time-picker'
import Transfer from '../../transfer'
import TreeSelect from '../../tree-select'
import Upload from '../../upload'
import { enableAutoUnmount, mount } from '/@tests/utils'

// Which of the changes that a data entry control reports, or causes, run the rules of its FormItem

type Render = (bind: (prop?: string) => Record<string, any>) => any

interface Control {
  name: string
  render: Render
  /** One change by the user, through DOM events */
  change: () => any
  /** The value at first, and the one that `change` leads to */
  initial: any
  changed: any
  /** A value for the setters, often one that the control shows differently */
  outside: any
  /** The value that `change` leads to after `outside`, when it is not `changed` */
  next?: any
  /** `change` has several steps, so the control renders the value of a setter right before it */
  isSlow?: boolean
  /** Turns the value into something to compare */
  read?: (value: any) => any
  /** The element whose blur the control reports once. Left out when there is none. */
  focus?: string
}

function query(selector: string, index = 0) {
  const element = document.querySelectorAll<HTMLElement>(selector)[index]
  if (!element)
    throw new Error(`There is no element ${index} for ${selector}`)
  return element
}

const click = (selector: string, index = 0) => query(selector, index).click()

function mouse(type: string, target: EventTarget, position = 0) {
  const event = new MouseEvent(type, { bubbles: true, cancelable: true, clientX: position, clientY: position })
  // jsdom does not know these
  Object.defineProperties(event, { pageX: { value: position }, pageY: { value: position } })
  target.dispatchEvent(event)
}

function clickClear(selector: string) {
  mouse('mousedown', query(selector))
  click(selector)
}

function type(selector: string, value: string, index = 0) {
  const input = query(selector, index) as HTMLInputElement
  input.value = value
  input.dispatchEvent(new Event('input', { bubbles: true }))
}

function press(selector: string, key: string, index = 0) {
  const keyCode = { ArrowLeft: 37, Enter: 13 }[key]
  const init = { key, code: key, keyCode, which: keyCode, bubbles: true, cancelable: true }
  query(selector, index).dispatchEvent(new KeyboardEvent('keydown', init))
  query(selector, index).dispatchEvent(new KeyboardEvent('keyup', init))
}

function pickFile(name: string) {
  const input = query('input[type="file"]')
  Object.defineProperty(input, 'files', { value: [new File([''], name)], configurable: true })
  input.dispatchEvent(new Event('change', { bubbles: true }))
}

/** For drags: every element is 100px wide and high. */
function mockRects() {
  const rect = { x: 0, y: 0, left: 0, top: 0, right: 100, bottom: 100, width: 100, height: 100 }
  vi.spyOn(HTMLElement.prototype, 'getBoundingClientRect').mockReturnValue(rect as DOMRect)
}

async function flush() {
  await nextTick()
  await vi.advanceTimersByTimeAsync(400)
}

async function blur(selector: string, index = 0) {
  query(selector, index).focus()
  await flush()
  query(selector, index).blur()
  await flush()
}

const day = (value: any) => value && dayjs(value).format('YYYY-MM-DD')
const days = (value: any) => value && value.map(day)
const time = (value: any) => value && dayjs(value).format('HH:mm:ss')
const color = (value: any) => (typeof value?.toHexString === 'function' ? value.toHexString() : value)
const fileNames = (value: any) => value.map((file: any) => file.name)

const options = ['a', 'b', 'c'].map(value => ({ value, label: value }))
const treeData = ['a', 'b', 'c'].map(value => ({ value, title: value }))
const parentOptions = [{ value: 'p', label: 'p', title: 'p', children: ['c1', 'c2'].map(value => ({ value, label: value, title: value })) }]
const dataSource = ['a', 'b', 'c'].map(key => ({ key, title: key }))
const presets = [{ key: 'preset', label: 'Preset', colors: ['#ff0000'], defaultOpen: true }]
const january = dayjs('2024-01-01')

// What `defineModel()` compiles to
const ModelControl = defineComponent({
  props: { modelValue: String },
  emits: ['update:modelValue'],
  setup: (props, { emit }) => () => (
    <input value={props.modelValue} onInput={(e: any) => emit('update:modelValue', e.target.value)} />
  ),
})

const ValueControl = defineComponent({
  props: { value: String },
  emits: ['update:value', 'change'],
  setup: (props, { emit }) => () => (
    <input
      value={props.value}
      onInput={(e: any) => {
        emit('update:value', e.target.value)
        emit('change', e.target.value)
      }}
    />
  ),
})

const text = { initial: '', outside: 'x', changed: 'xy', focus: 'input', change: () => type('input', 'xy') }
const textArea = { ...text, focus: 'textarea', change: () => type('textarea', 'xy') }
const single = { initial: undefined, outside: 'a', changed: 'b' }
const multiple = { initial: [], outside: ['a'], changed: ['b'] }

const controls: Control[] = [
  { name: 'Input', ...text, render: bind => <Input {...bind()} /> },
  { name: 'Input (clear)', ...text, initial: 'q', changed: '', render: bind => <Input allowClear {...bind()} />, change: () => click('.ant-input-clear-icon') },
  { name: 'TextArea', ...textArea, render: bind => <TextArea {...bind()} /> },
  { name: 'Input.Password', ...text, render: bind => <InputPassword {...bind()} /> },
  { name: 'Input.Search', ...text, render: bind => <InputSearch {...bind()} /> },
  { name: 'Input.OTP', initial: '', outside: '12', changed: '5', next: '52', render: bind => <InputOTP length={4} {...bind()} />, change: () => type('input', '5') },
  { name: 'InputNumber', initial: 1, outside: 200.456, changed: 7, render: bind => <InputNumber min={0} max={100} precision={1} {...bind()} />, change: () => type('input', '7'), focus: 'input' },
  { name: 'AutoComplete', ...text, render: bind => <AutoComplete options={options} {...bind()} /> },
  { name: 'Mentions', ...textArea, render: bind => <Mentions options={options} {...bind()} /> },
  { name: 'Select', ...single, render: bind => <Select open options={options} {...bind()} />, change: () => click('.ant-select-item-option', 1), focus: 'input' },
  { name: 'Select (clear)', ...single, initial: 'b', changed: undefined, render: bind => <Select allowClear options={options} {...bind()} />, change: () => clickClear('.ant-select-clear'), focus: 'input' },
  { name: 'Select (multiple)', ...multiple, next: ['a', 'b'], render: bind => <Select open mode="multiple" options={options} {...bind()} />, change: () => click('.ant-select-item-option', 1), focus: 'input' },
  { name: 'Select (tags)', ...multiple, changed: ['new'], next: ['a', 'new'], isSlow: true, render: bind => <Select mode="tags" options={options} {...bind()} />, change: async () => {
    type('input', 'new')
    await nextTick()
    press('input', 'Enter')
  }, focus: 'input' },
  { name: 'TreeSelect', ...single, render: bind => <TreeSelect open treeData={treeData} {...bind()} />, change: () => click('.ant-select-tree-node-content-wrapper', 1), focus: 'input' },
  { name: 'Cascader', ...multiple, initial: undefined, render: bind => <Cascader open options={options} {...bind()} />, change: () => click('.ant-cascader-menu-item', 1), focus: 'input' },
  { name: 'Radio', initial: false, outside: undefined, changed: true, render: bind => <Radio {...bind('checked')} />, change: () => click('input') },
  { name: 'Radio.Group', ...single, render: bind => <RadioGroup options={options} {...bind()} />, change: () => click('input', 1) },
  { name: 'Checkbox', initial: false, outside: true, changed: true, next: false, render: bind => <Checkbox {...bind('checked')} />, change: () => click('input') },
  { name: 'Checkbox.Group', ...multiple, next: ['a', 'b'], render: bind => <CheckboxGroup options={options} {...bind()} />, change: () => click('input', 1), focus: 'input' },
  { name: 'Switch (checked)', initial: false, outside: true, changed: true, next: false, render: bind => <Switch {...bind('checked')} />, change: () => click('button'), focus: 'button' },
  { name: 'Switch (value)', initial: 'off', outside: 'on', changed: 'on', next: 'off', render: bind => <Switch checkedValue="on" unCheckedValue="off" {...bind()} />, change: () => click('button'), focus: 'button' },
  { name: 'Slider', initial: 10, outside: 200, changed: 9, next: 99, render: bind => <Slider {...bind()} />, change: () => press('.ant-slider-handle', 'ArrowLeft'), focus: '.ant-slider-handle' },
  { name: 'Slider (range)', initial: [10, 20], outside: [5, 200], changed: [9, 20], next: [4, 100], render: bind => <Slider range {...bind()} />, change: () => press('.ant-slider-handle', 'ArrowLeft'), focus: '.ant-slider-handle' },
  { name: 'Rate', initial: 0, outside: 9, changed: 3, render: bind => <Rate {...bind()} />, change: () => click('.ant-rate-star > div', 2), focus: '.ant-rate' },
  { name: 'Segmented', ...single, initial: 'c', render: bind => <Segmented options={options} {...bind()} />, change: () => click('input', 1) },
  { name: 'DatePicker', initial: undefined, outside: dayjs('2024-01-05'), changed: '2024-01-15', read: day, render: bind => <DatePicker open defaultPickerValue={january} {...bind()} />, change: () => click('td[title="2024-01-15"]'), focus: 'input' },
  { name: 'DatePicker (valueFormat)', initial: undefined, outside: '05/01/2024', changed: '15/01/2024', render: bind => <DatePicker open valueFormat="DD/MM/YYYY" defaultPickerValue={january} {...bind()} />, change: () => click('td[title="2024-01-15"]'), focus: 'input' },
  { name: 'DatePicker (typed)', initial: undefined, outside: dayjs('2024-01-05'), changed: '2024-01-15', read: day, render: bind => <DatePicker {...bind()} />, change: () => {
    type('input', '2024-01-15')
    press('input', 'Enter')
  }, focus: 'input' },
  { name: 'RangePicker (clear)', initial: [january, january], outside: [dayjs('2024-02-01'), dayjs('2024-02-02')], changed: null, read: days, render: bind => <DateRangePicker {...bind()} />, change: () => clickClear('.ant-picker-clear'), focus: 'input' },
  { name: 'TimePicker', initial: undefined, outside: dayjs('2024-01-05 01:02:03'), changed: '10:20:30', read: time, render: bind => <TimePicker {...bind()} />, change: () => {
    type('input', '10:20:30')
    press('input', 'Enter')
  }, focus: 'input' },
  { name: 'ColorPicker', initial: '#1677ff', outside: '#00ff00', changed: '#ff0000', read: color, render: bind => <ColorPicker open presets={presets} {...bind()} />, change: () => click('.ant-color-picker-presets-color') },
  { name: 'ColorPicker (valueFormat)', initial: '#1677ff', outside: '#00ff00', changed: '#ff0000', render: bind => <ColorPicker open valueFormat="hex" presets={presets} {...bind()} />, change: () => click('.ant-color-picker-presets-color') },
  { name: 'Upload', initial: [], outside: [{ name: 'old.png' }], changed: ['new.png'], next: ['old.png', 'new.png'], read: fileNames, isSlow: true, render: bind => <Upload beforeUpload={() => false} {...bind('fileList')} />, change: () => pickFile('new.png') },
  { name: 'Transfer', initial: ['b'], outside: ['c'], changed: ['a', 'b'], next: ['a', 'c'], isSlow: true, render: bind => <Transfer dataSource={dataSource} render={(item: any) => item.title} {...bind('targetKeys')} />, change: async () => {
    click('.ant-transfer-list-content-item')
    await nextTick()
    click('.ant-transfer-actions button')
  }, focus: 'input' },
  { name: 'a control with modelValue', ...text, render: bind => <ModelControl {...bind('modelValue')} /> },
  { name: 'a control with value', ...text, render: bind => <ValueControl {...bind()} /> },
  { name: 'a control inside of an element', ...text, focus: undefined, render: bind => <div><Input {...bind()} /></div> },
  { name: 'a control next to another element', ...text, focus: undefined, render: bind => [<Input {...bind()} />, <i />] },
]

interface SetupOptions {
  initial?: any
  itemProps?: any
  /** Replaces the write to the model of `v-model` */
  write?: (form: FormInstance, value: any) => void
  /** Called for each `update:*` event, after `v-model` has written the value */
  onUpdate?: (form: FormInstance) => void
  onChange?: (form: FormInstance) => void
}

async function setup(render: Render, { initial, itemProps, write, onUpdate, onChange }: SetupOptions = {}) {
  const model = reactive<Record<string, any>>({ field: initial })
  const form = ref<FormInstance>()
  const onValuesChange = vi.fn()
  /** What the control emits */
  const update = vi.fn()
  // Every value is a bad one
  const validator = vi.fn(async (_rule: any, _value: any) => {
    throw new Error('BAD')
  })
  const bind = (prop = 'value') => ({
    [prop]: model.field,
    [`onUpdate:${prop}`]: (value: any) => {
      update(value)
      if (write)
        write(form.value!, value)
      else
        model.field = value
      onUpdate?.(form.value!)
    },
    ...onChange && { onChange: () => onChange(form.value!) },
  })
  const wrapper = mount(() => (
    // Without styles and the wave effect these many tests take a fraction of the time
    <ConfigProvider theme={{ zeroRuntime: true }} wave={{ disabled: true }}>
      <Form ref={form} model={model} onValuesChange={onValuesChange}>
        <FormItem name="field" rules={[{ validator }]} {...itemProps}>{render(bind)}</FormItem>
      </Form>
    </ConfigProvider>
  ), { attachTo: document.body })
  await flush()
  return {
    model,
    form: form.value!,
    onValuesChange,
    update,
    validator,
    /** The values that the rule was called with */
    validated: (read = (value: any) => value) => validator.mock.calls.map(([, value]) => read(value)),
    error: () => wrapper.find('.ant-form-item-explain-error').exists() && wrapper.find('.ant-form-item-explain-error').text(),
    status: () => wrapper.find('.ant-form-item-has-error').exists(),
  }
}

const identity = (value: any) => value

const setters: [string, (form: FormInstance, value: any) => void][] = [
  ['setFieldValue', (form, value) => form.setFieldValue('field', value)],
  ['setFieldsValue', (form, value) => form.setFieldsValue({ field: value })],
  ['setFields', (form, value) => form.setFields([{ name: 'field', value }])],
]

const blurControls = controls.filter(control => control.focus)

describe('rules of a data entry control', () => {
  enableAutoUnmount(afterEach)

  beforeEach(() => {
    vi.useFakeTimers()
  })

  afterEach(() => {
    vi.restoreAllMocks()
    vi.useRealTimers()
  })

  it.each(controls)('run once with the value that the user enters: $name', async ({ render, change, initial, changed, read = identity }) => {
    const { model, onValuesChange, validated, error } = await setup(render, { initial })
    expect(validated()).toEqual([])

    await change()
    await flush()
    expect(read(model.field)).toEqual(changed)
    expect(validated(read)).toEqual([changed])
    expect(error()).toBe('BAD')
    expect(onValuesChange).toHaveBeenCalledTimes(1)
    expect(read(onValuesChange.mock.calls[0]![0].field)).toEqual(changed)
  })

  describe.each(setters)('%s', (_, setValue) => {
    it.each(controls)('only leaves them to the next user change: $name', async ({ render, change, initial, outside, changed, next = changed, read = identity }) => {
      const { form, model, onValuesChange, update, validated, status } = await setup(render, { initial })
      setValue(form, outside)
      await flush()
      expect(read(model.field)).toEqual(read(outside))
      expect(validated()).toEqual([])
      expect(status()).toBe(false)
      expect(onValuesChange).toHaveBeenCalledTimes(1)
      // Nor does the control answer with a value of its own
      expect(update).not.toHaveBeenCalled()

      await change()
      await flush()
      expect(read(model.field)).toEqual(next)
      expect(validated(read)).toEqual([next])
      expect(status()).toBe(true)
      expect(onValuesChange).toHaveBeenCalledTimes(2)
    })

    it.each(controls)('clears the error of the last user change: $name', async ({ render, change, initial, outside, changed, read = identity }) => {
      // A toggle has only two values
      const value = read(outside) === changed ? initial : outside
      const { form, model, validated, error, status } = await setup(render, { initial })
      await change()
      await flush()
      expect(error()).toBe('BAD')

      setValue(form, value)
      await flush()
      expect(read(model.field)).toEqual(read(value))
      expect(form.getFieldError('field')).toEqual([])
      expect(status()).toBe(false)
      expect(validated()).toHaveLength(1)
    })
  })

  // The control has not rendered the value of the setter yet, so it starts from the old one, unless
  // the change itself takes a while
  it.each(controls)('run once for a user change right after a setter: $name', async ({ render, change, initial, outside, changed, next, isSlow, read = identity }) => {
    const { form, model, validated, error } = await setup(render, { initial })
    form.setFieldValue('field', outside)
    await change()
    await flush()
    const expected = isSlow ? next : changed
    expect(read(model.field)).toEqual(expected)
    expect(validated(read)).toEqual([expected])
    expect(error()).toBe('BAD')
  })

  it.each(controls)('run once with the value that a listener of the update sets: $name', async ({ render, change, initial, outside, read = identity }) => {
    const { model, validated, error } = await setup(render, {
      initial,
      onUpdate: form => form.setFieldValue('field', outside),
    })
    await change()
    await flush()
    expect(read(model.field)).toEqual(read(outside))
    expect(validated(read)).toEqual([read(outside)])
    expect(error()).toBe('BAD')
  })

  // Only for controls that emit `change` after the update. The others, e.g. Switch and Cascader, write
  // their value last. Input.OTP emits `change` only for a complete code, see below.
  it.each(controls.filter(({ name }) => [
    'Input',
    'TextArea',
    'InputNumber',
    'AutoComplete',
    'Mentions',
    'Select',
    'Radio',
    'Radio.Group',
    'Checkbox',
    'Segmented',
    'DatePicker',
    'TimePicker',
    'Upload',
    'Transfer',
    'a control with value',
  ].includes(name)).map(control => (
    // A click on the Checkbox leads to `true`, so the listener has to set something else
    control.name === 'Checkbox' ? { ...control, outside: undefined } : control
  )))('run once with the value that a change listener sets: $name', async ({ render, change, initial, outside, changed, read = identity }) => {
    expect(read(outside)).not.toEqual(changed)
    const { model, validated, onValuesChange } = await setup(render, {
      initial,
      onChange: form => form.setFieldValue('field', outside),
    })
    await change()
    await flush()
    expect(read(model.field)).toEqual(read(outside))
    expect(validated(read)).toEqual([read(outside)])
    expect(onValuesChange).toHaveBeenCalledTimes(1)
  })

  it('run once with the value that a change listener of Input.OTP sets for a complete code', async () => {
    const { model, validated } = await setup(bind => <InputOTP length={4} {...bind()} />, {
      initial: '',
      onChange: form => form.setFieldValue('field', '12'),
    })
    type('input', '5')
    await flush()
    expect(model.field).toBe('5')
    expect(validated()).toEqual(['5'])

    type('input', '6789')
    await flush()
    expect(model.field).toBe('12')
    expect(validated()).toEqual(['5', '12'])
  })

  // Nothing else writes to the model here, so only the event tells that the value comes from the user
  describe.each(setters)('without v-model, the update calls %s', (_, setValue) => {
    it.each(controls.filter(({ name }) => [
      'Input',
      'InputNumber',
      'Select',
      'Cascader',
      'Checkbox',
      'Radio.Group',
      'Switch (checked)',
      'Slider',
      'Rate',
      'Segmented',
      'DatePicker',
    ].includes(name)))('run once with the value that the user enters: $name', async ({ render, change, initial, outside, changed, next = changed, read = identity }) => {
      const { form, model, onValuesChange, validated, error, status } = await setup(render, { initial, write: setValue })
      await change()
      await flush()
      expect(read(model.field)).toEqual(changed)
      expect(validated(read)).toEqual([changed])
      expect(error()).toBe('BAD')
      expect(onValuesChange).toHaveBeenCalledTimes(1)

      // The same call outside of the event is not validated
      setValue(form, initial)
      await flush()
      setValue(form, outside)
      await flush()
      expect(validated()).toHaveLength(1)
      expect(status()).toBe(false)

      await change()
      await flush()
      expect(read(model.field)).toEqual(next)
      expect(validated(read)).toEqual([changed, next])
    })
  })

  describe('with validateTrigger="blur"', () => {
    const itemProps = { validateTrigger: 'blur' }

    it.each(blurControls)('run once when the control loses the focus: $name', async ({ render, change, initial, changed, focus, read = identity }) => {
      const { validated, error, status } = await setup(render, { initial, itemProps })
      query(focus!).focus()
      await change()
      await flush()
      expect(validated()).toEqual([])
      expect(status()).toBe(false)

      ;(document.activeElement as HTMLElement).blur()
      await flush()
      expect(validated(read)).toEqual([changed])
      expect(error()).toBe('BAD')
    })

    // InputNumber changes the value first, see below
    it.each(blurControls.filter(({ name }) => name !== 'InputNumber'))('run on the blur after a setter: $name', async ({ render, initial, outside, focus, read = identity }) => {
      const { form, update, validated } = await setup(render, { initial, itemProps })
      form.setFieldValue('field', outside)
      await flush()
      expect(validated()).toEqual([])

      await blur(focus!)
      expect(validated(read)).toEqual([read(outside)])
      expect(update).not.toHaveBeenCalled()
    })
  })

  describe('do not run for a value of a setter that the control cannot show', () => {
    const gradient = [{ color: '#ff0000', percent: 0 }, { color: '#00ff00', percent: 100 }]
    const checkTree: Render = bind => <TreeSelect treeCheckable treeData={parentOptions} {...bind()} />
    const checkCascader: Render = bind => <Cascader multiple options={parentOptions} {...bind()} />
    const picker: Render = bind => <ColorPicker open mode={['single', 'gradient']} {...bind()} />
    const number: Render = bind => <InputNumber {...bind()} />

    it.each<[title: string, value: any, render: Render, focus?: string]>([
      ['Input with exceedFormatter', 'abcdef', bind => <Input count={{ max: 3, exceedFormatter: (value, { max }) => value.slice(0, max) }} {...bind()} />, 'input'],
      ['TextArea with maxlength', 'abcdef', bind => <TextArea maxlength={3} {...bind()} />, 'textarea'],
      ['TextArea', null, bind => <TextArea {...bind()} />, 'textarea'],
      ['Mentions', null, bind => <Mentions {...bind()} />, 'textarea'],
      ['Input.OTP with a formatter', 'abcdef', bind => <InputOTP length={4} formatter={value => value.toUpperCase()} {...bind()} />, 'input'],
      ['Input.OTP', null, bind => <InputOTP length={4} {...bind()} />, 'input'],
      ['InputNumber', 'abc', number, 'input'],
      ['InputNumber', null, number, 'input'],
      ['InputNumber with stringMode and a formatter', '1.10', bind => <InputNumber stringMode formatter={value => `$ ${value}`} parser={value => value!.replace('$ ', '')} {...bind()} />, 'input'],
      ['Select', 'none', bind => <Select options={options} {...bind()} />, 'input'],
      ['Select multiple', null, bind => <Select mode="multiple" options={options} {...bind()} />, 'input'],
      ['Select multiple with maxCount', ['a', 'b', 'c'], bind => <Select mode="multiple" maxCount={1} options={options} {...bind()} />, 'input'],
      ['TreeSelect with a checked parent', ['p'], checkTree, 'input'],
      ['TreeSelect with all children', ['c1', 'c2'], checkTree, 'input'],
      ['TreeSelect with an unknown node', ['none'], checkTree, 'input'],
      ['Cascader with all children', [['p', 'c1'], ['p', 'c2']], checkCascader, 'input'],
      ['Cascader with an unknown option', [['none']], checkCascader, 'input'],
      ['Radio.Group', 'none', bind => <RadioGroup options={options} {...bind()} />, 'input'],
      ['Checkbox.Group with an unknown option', ['none'], bind => <CheckboxGroup options={options} {...bind()} />, 'input'],
      ['Checkbox.Group', null, bind => <CheckboxGroup options={options} {...bind()} />, 'input'],
      ['Slider between two steps', 33, bind => <Slider step={10} {...bind()} />, '.ant-slider-handle'],
      ['Slider', null, bind => <Slider {...bind()} />],
      ['Slider range in reverse', [20, 10], bind => <Slider range {...bind()} />, '.ant-slider-handle'],
      ['Rate', 2.3, bind => <Rate {...bind()} />, '.ant-rate'],
      ['Segmented', 'none', bind => <Segmented options={options} {...bind()} />, 'input'],
      ['DatePicker', null, bind => <DatePicker {...bind()} />, 'input'],
      ['DatePicker with valueFormat', 'no date', bind => <DatePicker valueFormat="YYYY/MM/DD" {...bind()} />, 'input'],
      ['DatePicker with a disabled date', dayjs('2024-01-05'), bind => <DatePicker disabledDate={() => true} {...bind()} />, 'input'],
      ['RangePicker', [null, null], bind => <DateRangePicker {...bind()} />, 'input'],
      ['RangePicker in reverse', [dayjs('2024-01-05'), january], bind => <DateRangePicker {...bind()} />, 'input'],
      ['ColorPicker', 'no color', picker],
      ['ColorPicker', null, picker],
      ['ColorPicker with a gradient', gradient, picker],
      ['Upload', undefined, bind => <Upload {...bind('fileList')} />],
      ['Upload with maxCount', [{ name: 'a' }, { name: 'b' }], bind => <Upload maxCount={1} {...bind('fileList')} />],
      ['Transfer with an unknown key', ['none', 'a'], bind => <Transfer dataSource={dataSource} {...bind('targetKeys')} />, 'input'],
    ])('%s: %j', async (_, value, render, focus) => {
      const { form, model, onValuesChange, update, validated, status } = await setup(render, { initial: value === undefined ? [] : undefined })
      form.setFieldValue('field', value)
      await flush()
      if (focus)
        await blur(focus)
      expect(model.field).toEqual(value)
      expect(update).not.toHaveBeenCalled()
      expect(onValuesChange).toHaveBeenCalledTimes(1)
      expect(validated()).toEqual([])
      expect(status()).toBe(false)
    })
  })

  describe('of a change in several steps', () => {
    it.each(['change', 'blur'])('run once for a number that is out of range until the blur, validateTrigger: %s', async (validateTrigger) => {
      const { model, update, validated } = await setup(
        bind => <InputNumber max={100} {...bind()} />,
        { initial: 1, itemProps: { validateTrigger } },
      )
      query('input').focus()
      type('input', '200')
      await flush()
      expect(update).not.toHaveBeenCalled()
      expect(validated()).toEqual([])

      query('input').blur()
      await flush()
      expect(model.field).toBe(100)
      expect(validated()).toEqual([100])
    })

    // As in antd: the control changes the value itself
    it('run when InputNumber corrects the value of a setter on blur', async () => {
      const { form, update, validated } = await setup(bind => <InputNumber max={100} precision={1} {...bind()} />, { initial: 1 })
      form.setFieldValue('field', 200)
      await flush()
      expect(validated()).toEqual([])
      await blur('input')
      expect(update.mock.calls).toEqual([[100]])
      expect(validated()).toEqual([100])
    })

    it('run once for each step of InputNumber', async () => {
      const { form, validated } = await setup(bind => <InputNumber {...bind()} />, { initial: 1 })
      form.setFieldValue('field', 5)
      await flush()
      for (const expected of [[6], [6, 7]]) {
        const handler = query('.ant-input-number-action-up')
        mouse('mousedown', handler)
        mouse('mouseup', handler)
        await flush()
        expect(validated()).toEqual(expected)
      }
    })

    it.each<[title: string, render: Render, typed: string, expected: any, read?: (value: any) => any]>([
      ['Select with tags', bind => <Select mode="tags" {...bind()} />, 'new', ['new']],
      ['DatePicker', bind => <DatePicker {...bind()} />, '2024-01-15', '2024-01-15', day],
    ])('run once when the blur accepts what was typed: %s', async (_, render, typed, expected, read = identity) => {
      const { model, onValuesChange, validated } = await setup(render)
      query('input').focus()
      await flush()
      type('input', typed)
      await flush()
      expect(validated()).toEqual([])

      query('input').blur()
      await flush()
      expect(read(model.field)).toEqual(expected)
      expect(validated(read)).toEqual([expected])
      expect(onValuesChange).toHaveBeenCalledTimes(1)
    })

    it.each<[title: string, selector: string, render: Render, expected: any]>([
      ['Input', 'input', bind => <Input {...bind()} />, '12'],
      ['TextArea', 'textarea', bind => <TextArea {...bind()} />, '12'],
      ['InputNumber', 'input', bind => <InputNumber {...bind()} />, 12],
    ])('run once at the end of a composition: %s', async (_, selector, render, expected) => {
      const { validated } = await setup(render)
      query(selector).focus()
      await flush()
      query(selector).dispatchEvent(new CompositionEvent('compositionstart', { bubbles: true }))
      type(selector, '1')
      type(selector, '12')
      expect(validated()).toEqual([])
      query(selector).dispatchEvent(new CompositionEvent('compositionend', { bubbles: true }))
      // Some browsers send the last `input` event only now
      query(selector).dispatchEvent(new Event('input', { bubbles: true }))
      await flush()
      expect(validated()).toEqual([expected])
    })

    it('run with v-model.trim only when the trimmed value changes', async () => {
      const { validated } = await setup(bind => <Input {...bind()} valueModifiers={{ trim: true }} />, { initial: 'x' })
      type('input', 'x ')
      await flush()
      expect(validated()).toEqual([])
      type('input', 'x y ')
      await flush()
      expect(validated()).toEqual(['x y'])
    })

    it('run with v-model.lazy on the native change', async () => {
      const { validated } = await setup(bind => <Input {...bind()} valueModifiers={{ lazy: true }} />, { initial: 'x' })
      type('input', 'xy')
      await flush()
      expect(validated()).toEqual([])
      query('input').dispatchEvent(new Event('change', { bubbles: true }))
      await flush()
      expect(validated()).toEqual(['xy'])
    })

    it('run once when a whole code is pasted into Input.OTP', async () => {
      const { form, validated } = await setup(bind => <InputOTP length={4} {...bind()} />, { initial: '' })
      form.setFieldValue('field', '12')
      await flush()
      query('input').focus()
      type('input', '6789')
      await flush()
      expect(validated()).toEqual(['6789'])
    })

    it('run once for an option of AutoComplete and of Mentions', async () => {
      const autoComplete = await setup(bind => <AutoComplete open options={options} {...bind()} />, { initial: '' })
      click('.ant-select-item-option', 1)
      await flush()
      expect(autoComplete.validated()).toEqual(['b'])

      const mentions = await setup(bind => <Mentions options={options} {...bind()} />, { initial: '' })
      query('textarea').focus()
      type('textarea', '@')
      press('textarea', '@')
      await flush()
      press('textarea', 'Enter')
      await flush()
      expect(mentions.validated()).toEqual(['@', '@a '])
    })

    it('run for RangePicker only after both dates', async () => {
      const { validated } = await setup(bind => <DateRangePicker defaultPickerValue={[january, january]} {...bind()} />)
      query('input').focus()
      mouse('mousedown', query('input'))
      click('input')
      await flush()
      click('td[title="2024-01-15"]')
      await flush()
      expect(validated()).toEqual([])
      click('td[title="2024-01-17"]')
      await flush()
      expect(validated(days)).toEqual([['2024-01-15', '2024-01-17']])
    })

    it('run for TimePicker.RangePicker only after both times', async () => {
      const { validated } = await setup(bind => <TimeRangePicker {...bind()} />)
      query('input').focus()
      type('input', '01:02:03')
      press('input', 'Enter')
      await flush()
      expect(validated()).toEqual([])
      type('input', '04:05:06', 1)
      press('input', 'Enter', 1)
      await flush()
      expect(validated(value => value.map(time))).toEqual([['01:02:03', '04:05:06']])
    })

    it('do not run when a setter replaces a date that was not confirmed', async () => {
      const { form, model, validated } = await setup(bind => <DatePicker showTime defaultPickerValue={january} {...bind()} />)
      query('input').focus()
      mouse('mousedown', query('.ant-picker'))
      click('.ant-picker')
      await flush()
      click('td[title="2024-01-15"]')
      await flush()
      form.setFieldValue('field', dayjs('2024-02-02'))
      await flush()
      query('input').blur()
      await flush()
      expect(day(model.field)).toBe('2024-02-02')
      expect(validated()).toEqual([])
    })

    it('run once for each move of the Slider and not for its release', async () => {
      const { form, validated } = await setup(bind => <Slider step={10} {...bind()} />, { initial: 10 })
      form.setFieldValue('field', 33)
      await flush()
      mockRects()
      mouse('mousedown', query('.ant-slider'), 50)
      await flush()
      expect(validated()).toEqual([50])
      mouse('mousemove', document, 80)
      await flush()
      expect(validated()).toEqual([50, 80])
      mouse('mouseup', document, 80)
      await flush()
      expect(validated()).toEqual([50, 80])
    })

    it('run once for each move in the ColorPicker and not for its release', async () => {
      const { form, model, validated } = await setup(bind => <ColorPicker open valueFormat="hex" {...bind()} />, { initial: '#1677ff' })
      form.setFieldValue('field', '#00ff00')
      await flush()
      mockRects()
      const values: string[] = []
      mouse('mousedown', query('.ant-color-picker-palette'), 10)
      await flush()
      values.push(model.field)
      mouse('mousemove', document, 50)
      await flush()
      values.push(model.field)
      mouse('mouseup', document, 50)
      await flush()
      expect(new Set(['#00ff00', ...values]).size).toBe(3)
      expect(validated()).toEqual(values)
    })
  })

  describe('of an Upload', () => {
    const status = (value: any) => value.map((file: any) => [file.name, file.status, file.percent])

    it('run for each step of the upload, but not after a setter removed the file', async () => {
      const requests: any[] = []
      const { form, model, validated, error } = await setup(
        bind => <Upload customRequest={(request: any) => { requests.push(request) }} {...bind('fileList')} />,
        { initial: [] },
      )
      pickFile('new.png')
      await flush()
      requests[0].onProgress({ percent: 50 })
      await flush()
      expect(validated(status)).toEqual([[['new.png', 'uploading', 0]], [['new.png', 'uploading', 50]]])
      expect(error()).toBe('BAD')

      form.setFieldValue('field', [])
      await flush()
      expect(error()).toBe(false)
      requests[0].onSuccess({})
      await flush()
      expect(model.field).toEqual([])
      expect(validated()).toHaveLength(2)
      expect(error()).toBe(false)
    })

    it('do not run when it adds the missing uids', async () => {
      const { form, model, validated, error } = await setup(bind => <Upload {...bind('fileList')} />, { initial: [] })
      form.setFieldValue('field', [{ name: 'a.png' }])
      await flush()
      expect(model.field[0].uid).toMatch(/^__AUTO__/)
      expect(validated()).toEqual([])

      // Neither do they turn a copy into another value
      await form.validateFields().catch(() => {})
      await flush()
      form.setFieldsValue({ field: model.field.map((file: any) => ({ ...file })) })
      await flush()
      expect(validated(fileNames)).toEqual([['a.png']])
      expect(error()).toBe('BAD')
    })

    it('run once when the user removes a file that a setter added', async () => {
      const { form, model, validated } = await setup(bind => <Upload {...bind('fileList')} />, { initial: [] })
      form.setFieldValue('field', [{ name: 'a.png' }, { name: 'b.png' }])
      await flush()
      click('.ant-upload-list-item .anticon-delete')
      await flush()
      expect(fileNames(model.field)).toEqual(['b.png'])
      expect(validated(fileNames)).toEqual([['b.png']])
    })
  })

  describe('do not run for another v-model of the control', () => {
    it('selectedKeys of Transfer', async () => {
      const selectedKeys = ref<any[]>([])
      const { validated } = await setup(bind => (
        <Transfer dataSource={dataSource} render={(item: any) => item.title} v-model:selectedKeys={selectedKeys.value} {...bind('targetKeys')} />
      ), { initial: ['b'] })
      click('.ant-transfer-list-content-item')
      await flush()
      expect(selectedKeys.value).toEqual(['a'])
      expect(validated()).toEqual([])
    })

    it('open of ColorPicker', async () => {
      const open = ref(false)
      const { form, validated } = await setup(bind => <ColorPicker v-model:open={open.value} {...bind()} />, { initial: '#1677ff' })
      click('.ant-color-picker-trigger')
      await flush()
      expect(open.value).toBe(true)
      form.setFieldValue('field', '#00ff00')
      await flush()
      expect(validated()).toEqual([])
    })
  })

  it('do not run for a setter with VNodes as labels, but for the next option', async () => {
    const { form, validated } = await setup(bind => <Select open labelInValue mode="multiple" options={options} {...bind()} />, { initial: [] })
    form.setFieldValue('field', [{ value: 'a', label: <b>A</b> }])
    await flush()
    expect(validated()).toEqual([])
    click('.ant-select-item-option', 1)
    await flush()
    expect(validated(value => value.map((item: any) => item.value))).toEqual([['a', 'b']])
  })
})
