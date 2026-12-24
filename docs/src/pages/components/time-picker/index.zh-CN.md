---
category: Components
group: 数据录入
title: TimePicker
subtitle: 时间选择框
description: 输入或选择时间的控件。
cover: https://mdn.alipayobjects.com/huamei_7uahnr/afts/img/A*kGmGSLk_1fwAAAAAAAAAAAAADrJ8AQ/original
coverDark: https://mdn.alipayobjects.com/huamei_7uahnr/afts/img/A*1hDmQJIDFJQAAAAAAAAAAAAADrJ8AQ/original
demo:
  cols: 2
---

## 何时使用 {#when-to-use}

当用户需要输入一个时间，可以点击标准输入框，弹出时间面板进行选择。

## 代码演示 {#examples}

<demo-group>
<demo src="./demo/basic.vue">基本</demo>
<demo src="./demo/value.vue">受控组件</demo>
<demo src="./demo/value-format.vue">值格式化</demo>
<demo src="./demo/size.vue">三种大小</demo>
<demo src="./demo/need-confirm.vue">选择确认</demo>
<demo src="./demo/disabled.vue">禁用</demo>
<demo src="./demo/hide-column.vue">选择时分</demo>
<demo src="./demo/interval-options.vue">步长选项</demo>
<demo src="./demo/addon.vue">附加内容</demo>
<demo src="./demo/12hours.vue">12 小时制</demo>
<demo src="./demo/change-on-scroll.vue">滚动即改变</demo>
<demo src="./demo/range-picker.vue">范围选择器</demo>
<demo src="./demo/variant.vue">形态变体</demo>
<demo src="./demo/status.vue">自定义状态</demo>
<demo src="./demo/suffix.vue">前后缀</demo>
<demo src="./demo/style-class.vue">自定义语义结构的样式和类</demo>
</demo-group>

## API

通用属性参考：[通用属性](/docs/vue/common-props)

### TimePicker

| 参数 | 说明 | 类型 | 默认值 | 版本 | [全局配置](/components/config-provider#component-config) |
| --- | --- | --- | --- | --- | --- |
| allowClear | 是否显示清除按钮 | boolean \| [AllowClearConfig](#allowclearconfig) | true | - | ✓ |
| ~~addon~~ | TimePicker 面板底部的附加内容渲染函数，请使用 `renderExtraFooter` 替代 | () => VueNode | - | - | × |
| cellRender | 自定义单元格的内容 | (current: number, info: \{ originNode: VueNode, today: dayjs, range?: 'start' \| 'end', subType: 'hour' \| 'minute' \| 'second' \| 'meridiem' \}) => VueNode | - | - | × |
| changeOnScroll | 在滚动时改变选择值 | boolean | false | - | × |
| components | 自定义面板、输入框和底部按钮，详见 [DatePicker Components](/components/date-picker#components) | [Components](/components/date-picker#components) | - | `nowButton` 和 `okButton`：1.8.1 | × |
| classes | 用于自定义组件内部各语义化结构的 class，支持对象或函数 | Record<[SemanticDOM](#semantic-dom), string> \| (info: \{ props \})=> Record<[SemanticDOM](#semantic-dom), string> | - |  | ✓ |
| defaultValue | 默认时间 | [dayjs](http://day.js.org/) | - |  | × |
| disabled | 禁用全部操作 | boolean | false |  | × |
| disabledTime | 不可选择的时间 | [DisabledTime](#disabledtime) | - | - | × |
| format | 展示的时间格式 | string | `HH:mm:ss` |  | × |
| valueFormat | 设置绑定值的格式。设置后 `value`、`defaultValue`、`v-model:value` 可使用格式化字符串，`change` 返回同格式字符串。示例：[值格式化](#time-picker-demo-value-format) | string | - |  | × |
| getPopupContainer | 定义浮层的容器，默认为 body 上新建 div | function(trigger) | - |  | × |
| hideDisabledOptions | 隐藏禁止选择的选项 | boolean | false |  | × |
| hourStep | 小时选项间隔 | number | 1 |  | × |
| inputReadOnly | 设置输入框为只读（避免在移动设备上打开虚拟键盘） | boolean | false |  | × |
| minuteStep | 分钟选项间隔 | number | 1 |  | × |
| needConfirm | 是否需要确认按钮，为 `false` 时失去焦点即代表选择 | boolean | - | - | × |
| open | 面板是否打开 | boolean | false |  | × |
| placeholder | 没有值的时候显示的内容 | string \| \[string, string] | `请选择时间` |  | × |
| placement | 选择框弹出的位置 | `bottomLeft` `bottomRight` `topLeft` `topRight` | bottomLeft |  | × |
| ~~popupClassName~~ | 弹出层类名，请使用 `classes.popup` 替换 | string | - |  | × |
| ~~popupStyle~~ | 弹出层样式对象, 请使用 `styles.popup` 替换 | CSSProperties | - |  | × |
| prefix | 自定义前缀 | VueNode | - | - | × |
| previewValue | 当用户选择时间悬停选项时，输入字段的值会发生临时更改 | false \| hover | hover | - | × |
| renderExtraFooter | 选择框底部显示自定义的内容 | () => VueNode | - |  | × |
| secondStep | 秒选项间隔 | number | 1 |  | × |
| showNow | 面板是否显示“此刻”按钮 | boolean | - | - | × |
| size | 输入框大小，`large` 高度为 40px，`small` 为 24px，默认是 32px | `large` \| `medium` \| `small` | - |  | × |
| status | 设置校验状态 | 'error' \| 'warning' \| 'success' \| 'validating' | - | - | × |
| styles | 用于自定义组件内部各语义化结构的行内 style，支持对象或函数 | Record<[SemanticDOM](#semantic-dom), CSSProperties> \| (info: \{ props \})=> Record<[SemanticDOM](#semantic-dom), CSSProperties> | - |  | ✓ |
| suffix | 自定义后缀 | VueNode | - | 1.8.0 | 1.8.0 |
| ~~suffixIcon~~ | 自定义的选择框后缀图标，请使用 `suffix` 替代 | VueNode | - |  | ✓ |
| use12Hours | 使用 12 小时制，为 true 时 `format` 默认为 `h:mm:ss a` | boolean | false |  | × |
| value | 当前时间，支持 `v-model:value` | [dayjs](http://day.js.org/) | - |  | × |
| variant | 形态变体 | `outlined` \| `borderless` \| `filled` \| `underlined` | `outlined` | - | ✓ |

### AllowClearConfig {#allowclearconfig}

支持全局配置的字段按组件配置、全局配置、默认值的顺序取值。`allowClear` 为 `true` 时继承全局配置；`disabled: false` 和 `tabIndex: 0` 可覆盖全局值。

| 参数 | 说明 | 类型 | 默认值 | 版本 | [全局配置](/components/config-provider#component-config) |
| --- | --- | --- | --- | --- | --- |
| clearIcon | 自定义清除图标 | VueNode | - | - | ✓ |
| disabled | `true` 时等同于 `allowClear: false` | boolean | false | 1.8.0 | 1.8.0 |
| label | 清除按钮的无障碍名称 | string | 组件的本地化文案 | 1.8.0 | 1.8.0 |
| tabIndex | 清除按钮的 Tab 键顺序。`-1` 表示不参与 Tab 键导航 | number | 0 | 1.8.0 | 1.8.0 |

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


#### 方法 {#methods}

| 名称          | 描述                        | 版本 |
| ------------- | --------------------------- | ---- |
| blur()        | 移除焦点                    |      |
| focus()       | 获取焦点                    |      |
| nativeElement | 返回 TimePicker 的 DOM 节点 |      |

#### 插槽 {#slots}

| 插槽 | 说明 | 类型 | 版本 |
| --- | --- | --- | --- |
| ~~addon~~ | 已弃用，请使用 `renderExtraFooter` | () => any | - |
| renderExtraFooter | 在时间选择面板底部显示自定义内容 | (mode: PickerMode) => any | - |
| suffix | 自定义后缀 | () => any | 1.8.0 |
| ~~suffixIcon~~ | 自定义的选择框后缀图标，请使用 `suffix` 替代 | () => any | - |
| prefix | 自定义前缀 | () => any | - |

### RangePicker

属性与 DatePicker 的 [RangePicker](/components/date-picker#rangepicker) 相同。还包含以下属性：

| 参数         | 说明                 | 类型                                    | 默认值 | 版本   |
| ------------ | -------------------- | --------------------------------------- | ------ | ------ |
| disabledTime | 不可选择的时间       | [RangeDisabledTime](#rangedisabledtime) | -      | - |
| order        | 始末时间是否自动排序 | boolean                                 | true   | -  |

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

### 事件 {#events}

| 事件 | 说明 | 类型 | 版本 |
| --- | --- | --- | --- |
| calendarChange | 待选时间发生变化的回调。支持 `info` 参数 | (date: Dayjs \| Dayjs[], dateString: string \| string[], info: { range: 'start' \| 'end' }) => void | - |
| change | 时间发生变化的回调 | (date: Dayjs \| Dayjs[] \| null, dateString: string \| string[] \| null) => void | - |
| clear | 点击清除按钮时的回调 | () => void | 1.4.0 |
| ok | 点击确定按钮时的回调 | (date: Dayjs \| Dayjs[]) => void | - |
| openChange | 面板打开/关闭时的回调 | (open: boolean) => void | - |

## 语义化 DOM {#semantic-dom}

<demo src="./demo/_semantic.vue" simplify></demo>

## 主题变量（Design Token）{#design-token}

<ComponentTokenTable component="DatePicker"></ComponentTokenTable>

## FAQ

- [如何在 TimePicker 中使用自定义日期库（如 Moment.js ）](/docs/vue/use-custom-date-library#timepicker)
