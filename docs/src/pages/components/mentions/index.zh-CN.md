---
category: Components
group: 数据录入
title: Mentions
subtitle: 提及
description: 用于在输入中提及某人或某事。
cover: https://mdn.alipayobjects.com/huamei_7uahnr/afts/img/A*e4bXT7Uhi9YAAAAAAAAAAAAADrJ8AQ/original
coverDark: https://mdn.alipayobjects.com/huamei_7uahnr/afts/img/A*pxR2S53P_xoAAAAAAAAAAAAADrJ8AQ/original
demo:
  cols: 2
---

## 何时使用 {#when-to-use}

用于在输入中提及某人或某事，常用于发布、聊天或评论功能。

## 示例 {#examples}

<demo-group>
  <demo src="./demo/basic.vue">基本使用</demo>
  <demo src="./demo/size.vue">尺寸</demo>
  <demo src="./demo/variant.vue">形态变体</demo>
  <demo src="./demo/async.vue">异步加载</demo>
  <demo src="./demo/form.vue">配合 Form 使用</demo>
  <demo src="./demo/prefix.vue">自定义触发字符</demo>
  <demo src="./demo/readonly.vue">无效或只读</demo>
  <demo src="./demo/placement.vue">向上展开</demo>
  <demo src="./demo/popup-render.vue">自定义弹出层</demo>
  <demo src="./demo/allow-clear.vue">带移除图标</demo>
  <demo src="./demo/auto-size.vue">自动大小</demo>
  <demo src="./demo/status.vue">自定义状态</demo>
  <demo src="./demo/style-class.vue">自定义语义结构的样式和类</demo>
  <demo src="./demo/autosize-textarea-debug.vue" debug>autoSize 调试</demo>
</demo-group>

## API

通用属性参考：[通用属性](/docs/vue/common-props)

### 属性 {#props}

| 属性 | 说明 | 类型 | 默认值 | 版本 | [全局配置](/components/config-provider#component-config) |
| --- | --- | --- | --- | --- | --- |
| loading | 加载中状态 | boolean | false | - | × |
| status | 设置校验状态 | InputStatus | - | - | × |
| options | 选项配置 | MentionsOptionProps[] | [] | - | × |
| filterOption | 自定义过滤逻辑 | false \| (input: string, option: OptionProps) =&gt; boolean | - | - | × |
| validateSearch | 自定义搜索文本的校验逻辑，返回 false 时不显示建议列表 | (text: string, split?: string) =&gt; boolean | - | - | × |
| popupClassName | 下拉菜单的 className 属性 | string | - | - | × |
| popupRender | 自定义下拉菜单渲染 | (menu: VueNode) =&gt; VueNode | - | - | × |
| variant | 形态变体 | Variant | `outlined` | - | ✓ |
| classes | 用于自定义组件内部各语义化结构的 class，支持对象或函数 | MentionsClassNamesType | - | - | ✓ |
| styles | 用于自定义组件内部各语义化结构的行内 style，支持对象或函数 | MentionsStylesType | - | - | ✓ |
| size | 控件大小 | `large` \| `medium` \| `small` | - | - | × |
| labelRender | 自定义选项内容渲染 | (ctx: &#123; option: MentionsOptionProps, index: number &#125;) =&gt; any | - | - | × |
| allowClear | 是否显示清除按钮 | boolean \| [AllowClearConfig](#allowclearconfig) | false | - | ✓ |
| disabled | 是否禁用 | boolean | - | - | × |

### 事件 {#events}

| 事件 | 说明 | 类型 | 版本 |
| --- | --- | --- | --- |
| focus | 获得焦点时触发 | (event: FocusEvent) =&gt; void | - |
| blur | 失去焦点时触发 | (event: FocusEvent) =&gt; void | - |
| change | 值改变时触发 | (value: string) =&gt; void | - |
| clear | 点击清除按钮时触发 | () =&gt; void | 1.8.7 |
| select | 选择选项时触发 | (option: MentionsOptionProps, prefix: string) =&gt; void | - |
| popupScroll | 滚动时触发 | (event: Event) =&gt; void | - |
| search | 搜索时触发 | (text: string, prefix: string) =&gt; void | - |
| resize | 文本域尺寸改变时触发 | (size: &#123; width: number, height: number &#125;) =&gt; void | 1.8.7 |

### AllowClearConfig {#allowclearconfig}

支持全局配置的字段按组件配置、全局配置、默认值的顺序取值。`allowClear` 为 `true` 时继承全局配置；`disabled: false` 和 `tabIndex: 0` 可覆盖全局值。

| 参数 | 说明 | 类型 | 默认值 | 版本 | [全局配置](/components/config-provider#component-config) |
| --- | --- | --- | --- | --- | --- |
| clearIcon | 自定义清除图标 | VueNode | - | - | ✓ |
| disabled | 禁用清除按钮 | boolean | false | - | ✓ |
| tabIndex | 清除按钮的 Tab 键顺序。`-1` 表示不参与 Tab 键导航 | number | 0 | 1.7.0 | ✓ |

### Option {#option}

| 参数 | 说明 | 类型 | 默认值 |
| --- | --- | --- | --- |
| value | 选择时填充的值 | string | - |
| key | 选项的 key 值 | string | - |
| disabled | 是否可选 | boolean | - |
| class | 选项的 class 名 | string | - |
| style | 选项样式 | CSSProperties | - |

### 插槽 {#slots}

| 插槽 | 说明 | 类型 | 版本 |
| --- | --- | --- | --- |
| suffix | 自定义后缀内容 | () =&gt; any | - |
| popupRender | 自定义下拉菜单渲染 | (menu: VueNode) =&gt; VueNode | - |
| labelRender | 自定义选项内容渲染 | (ctx: &#123; option: MentionsOptionProps, index: number &#125;) =&gt; any | - |

### 方法 {#methods}

| 名称 | 描述 | 版本 |
| --- | --- | --- |
| blur() | 移除焦点 | - |
| focus() | 获取焦点 | - |
| nativeElement | 返回 Mentions 的 DOM 节点 | - |

## 语义化 DOM {#semantic-dom}

<demo src="./demo/_semantic.vue" simplify></demo>

## 主题变量（Design Token） {#design-token}

<ComponentTokenTable component="Mentions" />

查看 [定制主题](/docs/vue/customize-theme) 了解如何使用主题变量。
