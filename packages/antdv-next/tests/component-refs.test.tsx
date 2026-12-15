import type {
  AlertRef,
  AppRef,
  AutoCompleteRef,
  AvatarRef,
  CascaderRef,
  CheckableTagGroupRef,
  CheckboxGroupRef,
  CheckboxRef,
  DatePickerRef,
  DirectoryTreeRef,
  PopconfirmRef,
  RadioGroupRef,
  RadioRef,
  RangePickerRef,
  RateRef,
  SwitchRef,
  TableRef,
  TagRef,
  TimePickerRef,
  TimeRangePickerRef,
  TreeRef,
  TreeSelectRef,
} from '../src'
import { mount } from '@vue/test-utils'
import { describe, expect, expectTypeOf, it } from 'vitest'
import { defineComponent, nextTick, shallowRef } from 'vue'
import {
  Alert,
  App,
  AutoComplete,
  Cascader,
  Checkbox,
  CheckboxGroup,
  DatePicker,
  DateRangePicker,
  DirectoryTree,
  Radio,
  RadioButton,
  RadioGroup,
  Rate,
  Switch,
  Table,
  Tag,
  TimePicker,
  TimeRangePicker,
  Tree,
  TreeSelect,
} from '../src'

async function mountWithRef<T>(render: (refValue: ReturnType<typeof shallowRef<T | undefined>>) => any) {
  const refValue = shallowRef<T>()
  const wrapper = mount(
    defineComponent({
      setup() {
        return () => render(refValue)
      },
    }),
    { attachTo: document.body },
  )
  await nextTick()
  return { wrapper, refValue }
}

describe('component ref types', () => {
  it('exports the ref types from the package entry', () => {
    expectTypeOf<AutoCompleteRef['focus']>().toEqualTypeOf<(options?: FocusOptions) => void>()
    expectTypeOf<CascaderRef['focus']>().toEqualTypeOf<(options?: FocusOptions) => void>()
    expectTypeOf<TreeSelectRef['blur']>().toEqualTypeOf<() => void>()
    expectTypeOf<CheckboxRef['input']>().toEqualTypeOf<HTMLInputElement | null>()
    expectTypeOf<RadioRef>().toEqualTypeOf<CheckboxRef>()
    expectTypeOf<CheckboxGroupRef['nativeElement']>().toEqualTypeOf<HTMLDivElement>()
    expectTypeOf<RadioGroupRef['nativeElement']>().toEqualTypeOf<HTMLDivElement>()
    expectTypeOf<RateRef['focus']>().toEqualTypeOf<() => void>()
    expectTypeOf<SwitchRef['nativeElement']>().toEqualTypeOf<HTMLButtonElement>()
    expectTypeOf<DatePickerRef['nativeElement']>().toEqualTypeOf<HTMLDivElement>()
    expectTypeOf<TimePickerRef>().toEqualTypeOf<DatePickerRef>()
    expectTypeOf<TimeRangePickerRef>().toEqualTypeOf<RangePickerRef>()
    expectTypeOf<DirectoryTreeRef>().toEqualTypeOf<TreeRef>()
    expectTypeOf<TableRef['nativeElement']>().toEqualTypeOf<HTMLDivElement>()
    expectTypeOf<AlertRef['nativeElement']>().toEqualTypeOf<HTMLDivElement>()
    expectTypeOf<AvatarRef>().toHaveProperty('nativeElement')
    expectTypeOf<PopconfirmRef>().toHaveProperty('forceAlign')
    expectTypeOf<CheckableTagGroupRef>().toHaveProperty('nativeElement')
    expectTypeOf<TagRef>().toHaveProperty('tagRef')
    expectTypeOf<AppRef>().toHaveProperty('message')
  })

  it('switch focus/blur moves focus to the inner button', async () => {
    const { wrapper, refValue } = await mountWithRef<SwitchRef>(r => <Switch ref={r} />)
    const button = wrapper.find('button').element
    expect(refValue.value!.nativeElement).toBe(button)
    refValue.value!.focus()
    expect(document.activeElement).toBe(button)
    refValue.value!.blur()
    expect(document.activeElement).not.toBe(button)
    wrapper.unmount()
  })

  it.each([
    ['Checkbox', Checkbox],
    ['Radio', Radio],
    ['RadioButton', RadioButton],
  ] as const)('%s exposes focus/blur/input', async (_, Component) => {
    const { wrapper, refValue } = await mountWithRef<CheckboxRef>(r => <Component ref={r}>label</Component>)
    const input = wrapper.find('input').element
    expect(refValue.value!.input).toBe(input)
    refValue.value!.focus()
    expect(document.activeElement).toBe(input)
    refValue.value!.blur()
    expect(document.activeElement).not.toBe(input)
    wrapper.unmount()
  })

  it.each([
    ['CheckboxGroup', CheckboxGroup, 'ant-checkbox-group'],
    ['RadioGroup', RadioGroup, 'ant-radio-group'],
  ] as const)('%s exposes nativeElement', async (_, Component, cls) => {
    const { wrapper, refValue } = await mountWithRef<CheckboxGroupRef>(r => <Component ref={r} options={['a', 'b']} />)
    expect(refValue.value!.nativeElement).toBe(wrapper.find(`.${cls}`).element)
    wrapper.unmount()
  })

  it.each([
    ['AutoComplete', AutoComplete],
    ['Cascader', Cascader],
    ['TreeSelect', TreeSelect],
  ] as const)('%s exposes focus/blur', async (_, Component) => {
    // the generic Cascader / TreeSelect constructors do not form a callable JSX union
    const SelectLike = Component as any
    const { wrapper, refValue } = await mountWithRef<CascaderRef>(r => <SelectLike ref={r} />)
    const input = wrapper.find('input').element
    refValue.value!.focus()
    expect(document.activeElement).toBe(input)
    refValue.value!.blur()
    expect(document.activeElement).not.toBe(input)
    wrapper.unmount()
  })

  it.each([
    ['DatePicker', DatePicker],
    ['DateRangePicker', DateRangePicker],
    ['TimePicker', TimePicker],
    ['TimeRangePicker', TimeRangePicker],
  ] as const)('%s exposes focus/blur/nativeElement', async (_, Component) => {
    const { wrapper, refValue } = await mountWithRef<DatePickerRef>(r => <Component ref={r} />)
    expect(refValue.value!.nativeElement).toBe(wrapper.find('.ant-picker').element)
    const input = wrapper.find('input').element
    refValue.value!.focus()
    expect(document.activeElement).toBe(input)
    refValue.value!.blur()
    expect(document.activeElement).not.toBe(input)
    wrapper.unmount()
  })

  it('rate, tree, directory tree, table, tag, alert and app expose their refs', async () => {
    const rate = await mountWithRef<RateRef>(r => <Rate ref={r} />)
    rate.refValue.value!.focus()
    expect(document.activeElement).toBe(rate.wrapper.find('.ant-rate').element)
    rate.wrapper.unmount()

    const treeData = [{ title: 'a', key: 'a' }]
    for (const Component of [Tree, DirectoryTree]) {
      const tree = await mountWithRef<TreeRef>(r => <Component ref={r} treeData={treeData} />)
      expect(() => tree.refValue.value!.scrollTo({ key: 'a' })).not.toThrow()
      tree.wrapper.unmount()
    }

    const table = await mountWithRef<TableRef>(r => <Table ref={r} columns={[]} dataSource={[]} />)
    expect(table.refValue.value!.nativeElement).toBe(table.wrapper.find('.ant-table-wrapper').element)
    table.wrapper.unmount()

    const tag = await mountWithRef<TagRef>(r => <Tag ref={r}>tag</Tag>)
    expect(tag.refValue.value!.tagRef).toBe(tag.wrapper.find('.ant-tag').element)
    tag.wrapper.unmount()
    // clickable tags are wrapped by Wave
    const waveTag = await mountWithRef<TagRef>(r => <Tag ref={r} onClick={() => {}}>tag</Tag>)
    expect(waveTag.refValue.value!.tagRef).toBe(waveTag.wrapper.find('.ant-tag').element)
    waveTag.wrapper.unmount()

    const alert = await mountWithRef<AlertRef>(r => <Alert ref={r} title="alert" />)
    expect(alert.refValue.value!.nativeElement).toBe(alert.wrapper.find('.ant-alert').element)
    alert.wrapper.unmount()

    const app = await mountWithRef<AppRef>(r => <App ref={r} />)
    expect(typeof app.refValue.value!.message.success).toBe('function')
    expect(typeof app.refValue.value!.notification.open).toBe('function')
    expect(typeof app.refValue.value!.modal.confirm).toBe('function')
    app.wrapper.unmount()
  })
})
