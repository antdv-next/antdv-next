---
category: Components
group: Data Entry
title: TimePicker
description: To select/input a time.
cover: https://mdn.alipayobjects.com/huamei_7uahnr/afts/img/A*kGmGSLk_1fwAAAAAAAAAAAAADrJ8AQ/original
coverDark: https://mdn.alipayobjects.com/huamei_7uahnr/afts/img/A*1hDmQJIDFJQAAAAAAAAAAAAADrJ8AQ/original
demo:
  cols: 2
---

## When To Use

By clicking the input box, you can select a time from a popup panel.

## Examples

<demo-group>
<demo src="./demo/basic.vue">Basic</demo>
<demo src="./demo/value.vue">Under Control</demo>
<demo src="./demo/value-format.vue">Value Format</demo>
<demo src="./demo/size.vue">Three Sizes</demo>
<demo src="./demo/need-confirm.vue">Need Confirm</demo>
<demo src="./demo/disabled.vue">disabled</demo>
<demo src="./demo/hide-column.vue">Hour and minute</demo>
<demo src="./demo/interval-options.vue">interval option</demo>
<demo src="./demo/addon.vue">Addon</demo>
<demo src="./demo/12hours.vue">12 hours</demo>
<demo src="./demo/change-on-scroll.vue">Change on scroll</demo>
<demo src="./demo/range-picker.vue">Time Range Picker</demo>
<demo src="./demo/variant.vue">Variants</demo>
<demo src="./demo/status.vue">Status</demo>
<demo src="./demo/suffix.vue">Prefix and Suffix</demo>
<demo src="./demo/style-class.vue">Custom semantic dom styling</demo>
</demo-group>

## API

Common props ref：[Common props](/docs/vue/common-props)

### TimePicker

| Property | Description | Type | Default | Version | [Global Config](/components/config-provider#component-config) |
| --- | --- | --- | --- | --- | --- |
| allowClear | Whether to show a clear button | boolean \| [AllowClearConfig](#allowclearconfig) | true | - | ✓ |
| ~~addon~~ | Called from time picker panel to render an addon to its bottom, please use `renderExtraFooter` instead | () => VueNode | - | - | × |
| cellRender | Custom rendering function for picker cells | (current: number, info: \{ originNode: VueNode, today: dayjs, range?: 'start' \| 'end', subType: 'hour' \| 'minute' \| 'second' \| 'meridiem' \}) => VueNode | - | - | × |
| changeOnScroll | Trigger selection when scroll the column | boolean | false | - | × |
| components | Custom panels, input, and footer buttons. See [DatePicker Components](/components/date-picker#components) | [Components](/components/date-picker#components) | - | `nowButton` and `okButton`: 1.8.1 | × |
| classes | Customize class for each semantic structure inside the component. Supports object or function. | Record<[SemanticDOM](#semantic-dom), string> \| (info: \{ props \})=> Record<[SemanticDOM](#semantic-dom), string> | - |  | ✓ |
| defaultValue | To set default time | [dayjs](http://day.js.org/) | - |  | × |
| disabled | Determine whether the TimePicker is disabled | boolean | false |  | × |
| disabledTime | To specify the time that cannot be selected | [DisabledTime](#disabledtime) | - | - | × |
| format | To set the time format | string | `HH:mm:ss` |  | × |
| valueFormat | Set the binding value format. After setting, `value`, `defaultValue`, and `v-model:value` can use formatted strings, and `change` returns strings in the same format. Demo: [Value Format](#time-picker-demo-value-format) | string | - |  | × |
| getPopupContainer | To set the container of the floating layer, while the default is to create a div element in body | function(trigger) | - |  | × |
| hideDisabledOptions | Whether hide the options that can not be selected | boolean | false |  | × |
| hourStep | Interval between hours in picker | number | 1 |  | × |
| inputReadOnly | Set the `readonly` attribute of the input tag (avoids virtual keyboard on touch devices) | boolean | false |  | × |
| minuteStep | Interval between minutes in picker | number | 1 |  | × |
| needConfirm | Need click confirm button to trigger value change | boolean | - | - | × |
| open | Whether to popup panel | boolean | false |  | × |
| placeholder | Display when there's no value | string \| \[string, string] | `Select a time` |  | × |
| placement | The position where the selection box pops up | `bottomLeft` `bottomRight` `topLeft` `topRight` | bottomLeft |  | × |
| ~~popupClassName~~ | The className of panel, please use `classes.popup` instead | string | - |  | × |
| ~~popupStyle~~ | The style of panel, please use `styles.popup` instead | CSSProperties | - |  | × |
| prefix | The custom prefix | VueNode | - | - | × |
| previewValue | When the user selects the time hover option, the value of the input field undergoes a temporary change | false \| hover | hover | - | × |
| renderExtraFooter | Called from time picker panel to render some addon to its bottom | () => VueNode | - |  | × |
| secondStep | Interval between seconds in picker | number | 1 |  | × |
| showNow | Whether to show `Now` button on panel | boolean | - | - | × |
| size | To determine the size of the input box, the height of `large` and `small`, are 40px and 24px respectively, while default size is 32px | `large` \| `medium` \| `small` | - |  | × |
| status | Set validation status | 'error' \| 'warning' \| 'success' \| 'validating' | - | - | × |
| styles | Customize inline style for each semantic structure inside the component. Supports object or function. | Record<[SemanticDOM](#semantic-dom), CSSProperties> \| (info: \{ props \})=> Record<[SemanticDOM](#semantic-dom), CSSProperties> | - |  | ✓ |
| suffix | The custom suffix | VueNode | - | 1.8.0 | 1.8.0 |
| ~~suffixIcon~~ | The custom suffix icon, please use `suffix` instead | VueNode | - |  | ✓ |
| use12Hours | Display as 12 hours format, with default format `h:mm:ss a` | boolean | false |  | × |
| value | To set time, support `v-model:value` | [dayjs](http://day.js.org/) | - |  | × |
| variant | Variants of picker | `outlined` \| `borderless` \| `filled` \| `underlined` | `outlined` | - | ✓ |

### AllowClearConfig {#allowclearconfig}

Fields that support global configuration use component values first, then global values, then defaults. `allowClear: true` inherits the global configuration; `disabled: false` and `tabIndex: 0` override the global values.

| Property | Description | Type | Default | Version | [Global Config](/components/config-provider#component-config) |
| --- | --- | --- | --- | --- | --- |
| clearIcon | Custom clear icon | VueNode | - | - | ✓ |
| disabled | When `true`, equivalent to `allowClear: false` | boolean | false | 1.8.0 | 1.8.0 |
| label | Accessible name of the clear button | string | Component locale text | 1.8.0 | 1.8.0 |
| tabIndex | Tab order of the clear button. `-1` excludes it from Tab navigation | number | 0 | 1.8.0 | 1.8.0 |

#### DisabledTime

```typescript
type DisabledTime = (now: Dayjs) => {
  disabledHours?: () => number[]
  disabledMinutes?: (selectedHour: number) => number[]
  disabledSeconds?: (selectedHour: number, selectedMinute: number) => number[]
  disabledMilliseconds?: (
    selectedHour: number,
    selectedMinute: number,
    selectedSecond: number,
  ) => number[]
}
```


#### Methods

| Name          | Description                            | Version |
| ------------- | -------------------------------------- | ------- |
| blur()        | Remove focus                           |         |
| focus()       | Get focus                              |         |
| nativeElement | Returns the DOM node of the TimePicker |         |

#### Slots

| Slot | Description | Type | Version |
| --- | --- | --- | --- |
| ~~addon~~ | Deprecated. Use `renderExtraFooter` instead | () => any | - |
| renderExtraFooter | Called from time picker panel to render some addon to its bottom | (mode: PickerMode) => any | - |
| suffix | The custom suffix | () => any | 1.8.0 |
| ~~suffixIcon~~ | The custom suffix icon, please use `suffix` instead | () => any | - |
| prefix | The custom prefix | () => any | - |

### RangePicker

Same props from [RangePicker](/components/date-picker#rangepicker) of DatePicker. And includes additional props:

| Property | Description | Type | Default | Version |
| --- | --- | --- | --- | --- |
| disabledTime | To specify the time that cannot be selected | [RangeDisabledTime](#rangedisabledtime) | - | - |
| order | Order start and end time | boolean | true | - |

### RangeDisabledTime

```typescript
type RangeDisabledTime = (
  now: Dayjs,
  range: 'start' | 'end',
  info: { from?: Dayjs },
) => {
  disabledHours?: () => number[]
  disabledMinutes?: (selectedHour: number) => number[]
  disabledSeconds?: (selectedHour: number, selectedMinute: number) => number[]
  disabledMilliseconds?: (
    selectedHour: number,
    selectedMinute: number,
    selectedSecond: number,
  ) => number[]
}
```

### Events {#events}

| Event | Description | Type | Version |
| --- | --- | --- | --- |
| calendarChange | A callback function, can be executed when the pending selected time is changing. The `info` argument is available. | (date: Dayjs \| Dayjs[], dateString: string \| string[], info: { range: 'start' \| 'end' }) => void | - |
| change | A callback function, can be executed when the selected time is changing | (date: Dayjs \| Dayjs[] \| null, dateString: string \| string[] \| null) => void | - |
| clear | Callback when click the clear button | () => void | 1.4.0 |
| ok | Callback when click the ok button | (date: Dayjs \| Dayjs[]) => void | - |
| openChange | A callback function which will be called while panel opening/closing | (open: boolean) => void | - |

## Semantic DOM

<demo src="./demo/_semantic.vue" simplify></demo>

## Design Token

<ComponentTokenTable component="DatePicker"></ComponentTokenTable>

## FAQ

- [How to use TimePicker with customize date library like dayjs](/docs/vue/use-custom-date-library#timepicker)
