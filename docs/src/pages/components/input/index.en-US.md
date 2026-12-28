---
category: Components
group: Data Entry
title: Input
description: Through mouse or keyboard input content, it is the most basic form field wrapper.
cover: https://mdn.alipayobjects.com/huamei_7uahnr/afts/img/A*Y3R0RowXHlAAAAAAAAAAAAAADrJ8AQ/original
coverDark: https://mdn.alipayobjects.com/huamei_7uahnr/afts/img/A*sBqqTatJ-AkAAAAAAAAAAAAADrJ8AQ/original
demo:
  cols: 2
---

## When To Use {#when-to-use}

- A user input in a form field is needed.
- A search input is required.

## Examples {#examples}

<demo-group>
  <demo src="./demo/basic.vue">Basic usage</demo>
  <demo src="./demo/value-modifiers.vue">Modifiers</demo>
  <demo src="./demo/size.vue">Three sizes of Input</demo>
  <demo src="./demo/variant.vue" >Variants</demo>
  <demo src="./demo/subcomponent-variant.vue">Subcomponent variant config</demo>
  <demo src="./demo/compact-style.vue">Compact Style</demo>
  <demo src="./demo/search-input.vue">Search box</demo>
  <demo src="./demo/search-input-loading.vue">Search box with loading</demo>
  <demo src="./demo/textarea.vue">TextArea</demo>
  <demo src="./demo/autosize-textarea.vue">Autosizing the height to fit the content</demo>
  <demo src="./demo/otp.vue">OTP</demo>
  <demo src="./demo/tooltip.vue">Format Tooltip Input</demo>
  <demo src="./demo/presuffix.vue">prefix and suffix</demo>
  <demo src="./demo/password-input.vue">Password box</demo>
  <demo src="./demo/allowClear.vue">With clear icon</demo>
  <demo src="./demo/show-count.vue">With character counting</demo>
  <demo src="./demo/advance-count.vue">Custom count logic</demo>
  <demo src="./demo/status.vue">Status</demo>
  <demo src="./demo/focus.vue">Focus</demo>
  <demo src="./demo/style-class.vue">Custom semantic dom styling</demo>
</demo-group>

## API

Common props ref：[Common props](/docs/vue/common-props)

### Input

#### Props {#input-props}

| Property | Description | Type | Default | Version | [Global Config](/components/config-provider#component-config) |
| --- | --- | --- | --- | --- | --- |
| ~~addonAfter~~ | The label text displayed after (on the right side of) the input field, please use Space.Compact instead | VueNode | - | - | × |
| ~~addonBefore~~ | The label text displayed before (on the left side of) the input field, please use Space.Compact instead | VueNode | - | - | × |
| allowClear | Whether to show a clear button | boolean \| [AllowClearConfig](#allowclearconfig) | false | - | ✓ |
| ~~bordered~~ | Whether has border style, please use `variant` instead | boolean | true | - | × |
| classes | Customize class for each semantic structure inside the component. Supports object or function. | Record&lt;[SemanticDOM](#semantic-input), string&gt; \| (info: &#123; props &#125;) =&gt; Record&lt;[SemanticDOM](#semantic-input), string&gt; | - | - | ✓ |
| count | Character count config | [CountConfig](#countconfig) | - | - | × |
| defaultValue | The initial input content | string | - | - | × |
| disabled | Whether the input is disabled | boolean | false | - | × |
| id | The ID for input | string | - | - | × |
| maxlength | The maximum number of characters in Input | number | - | - | × |
| prefix | The prefix icon for the Input | VueNode | - | - | × |
| showCount | Whether to show character count | boolean \| &#123; formatter: (info: &#123; value: string, count: number, maxLength?: number &#125;) =&gt; VueNode &#125; | false | - | × |
| status | Set validation status | 'error' \| 'warning' | - | - | × |
| styles | Customize inline style for each semantic structure inside the component. Supports object or function. | Record&lt;[SemanticDOM](#semantic-input), CSSProperties&gt; \| (info: &#123; props &#125;) =&gt; Record&lt;[SemanticDOM](#semantic-input), CSSProperties&gt; | - | - | ✓ |
| size | The size of the input box. Note: in the context of a form, the `medium` size is used | `large` \| `medium` \| `small` | - | - | × |
| suffix | The suffix icon for the Input | VueNode | - | - | × |
| type | The type of input, see: [MDN](https://developer.mozilla.org/docs/Web/HTML/Element/input#Form_%3Cinput%3E_types)( use `Input.TextArea` instead of `type="textarea"`) | string | `text` | - | × |
| value | The input content value, support `v-model:value` | string | - | - | × |
| variant | Variants of Input | `outlined` \| `borderless` \| `filled` \| `underlined` | `outlined` | - | ✓ |

Input and TextArea support `v-model:value.trim`, `v-model:value.number`, and `v-model:value.lazy`. With `lazy`, the value updates after the native change event, which is useful for trimming on blur.

> When `Input` is used in a `Form.Item` context, if the `Form.Item` has the `id` props defined then `value`, `defaultValue`, and `id` props of `Input` are automatically set.

The rest of the props of Input are exactly the same as the original [input](https://cn.vuejs.org/guide/essentials/forms.html).

#### Events {#input-events}

| Event | Description | Type | Version |
| --- | --- | --- | --- |
| change | Callback when user input | function(e) | - |
| pressEnter | The callback function that is triggered when Enter key is pressed | function(e) | - |
| clear | Callback when click the clear button | () =&gt; void | - |

#### Methods {#input-methods}

| Name | Description | Parameters | Version |
| --- | --- | --- | --- |
| blur | Remove focus | - | - |
| focus | Get focus | (option?: &#123; preventScroll?: boolean, cursor?: 'start' \| 'end' \| 'all' &#125;) | - |
| setSelectionRange | Set the start and end position of the text selection | (start: number, end: number, direction?: 'forward' \| 'backward' \| 'none') | - |
| select | Select the contents of the input | - | - |
| input | The native `input` element | - | - |
| nativeElement | The native DOM element | - | - |

#### Slots {#input-slots}

| Slot | Description | Type | Version |
| --- | --- | --- | --- |
| prefix | Customize prefix icon | - | - |
| suffix | Customize suffix icon | - | - |
| clearIcon | Customize clear icon (to be used with allowClear attribute) | - | - |

### TextArea {#input-textarea}

#### Props {#input-textarea-props}

Same as Input, and more:

| Property | Description | Type | Default | Version | [Global Config](/components/config-provider#component-config) |
| --- | --- | --- | --- | --- | --- |
| autoSize | Height auto size feature, can be set to true \| false or an object &#123; minRows: 2, maxRows: 6 &#125; | boolean \| object | false | - | × |
| classes | Customize class for each semantic structure inside the component. Supports object or function. | Record&lt;[SemanticDOM](#semantic-textarea), string&gt; \| (info: &#123; props &#125;) =&gt; Record&lt;[SemanticDOM](#semantic-textarea), string&gt; | - | - | ✓ |
| styles | Customize inline style for each semantic structure inside the component. Supports object or function. | Record&lt;[SemanticDOM](#semantic-textarea), CSSProperties&gt; \| (info: &#123; props &#125;) =&gt; Record&lt;[SemanticDOM](#semantic-textarea), CSSProperties&gt; | - | - | ✓ |

The rest of the props of `Input.TextArea` are the same as the original [textarea](https://developer.mozilla.org/en-US/docs/Web/HTML/Element/textarea).

#### Methods {#input-textarea-methods}

| Name | Description | Parameters | Version |
| --- | --- | --- | --- |
| blur | Remove focus | - | - |
| focus | Get focus | (option?: &#123; preventScroll?: boolean, cursor?: 'start' \| 'end' \| 'all' &#125;) | - |
| resizableTextArea | The resizable textarea instance, whose `textArea` property is the native `textarea` element | - | - |
| nativeElement | The wrapper element, or the native `textarea` element when no wrapper | - | - |

### InputSearch {#input-search}

#### Props {#input-search-props}

| Property | Description | Type | Default | Version | [Global Config](/components/config-provider#component-config) |
| --- | --- | --- | --- | --- | --- |
| classes | Customize class for each semantic structure inside the component. Supports object or function. | Record&lt;[SemanticDOM](#semantic-search), string&gt; \| (info: &#123; props &#125;) =&gt; Record&lt;[SemanticDOM](#semantic-search), string&gt; | - | - | ✓ |
| enterButton | false displays the default button color, true uses the primary color, or you can provide a custom button. Conflicts with addonAfter. | VueNode | false | - | × |
| loading | Search box with loading | boolean | false | - | × |
| searchIcon | Customize the search icon | VueNode | - | - | ✓ |
| styles | Customize inline style for each semantic structure inside the component. Supports object or function. | Record&lt;[SemanticDOM](#semantic-search), CSSProperties&gt; \| (info: &#123; props &#125;) =&gt; Record&lt;[SemanticDOM](#semantic-search), CSSProperties&gt; | - | - | ✓ |
| variant | Variants of Input | `outlined` \| `borderless` \| `filled` \| `underlined` | `outlined` | - | ✓ |

Supports all props of `Input`.

#### Events {#input-search-events}

| Event | Description | Type | Version |
| --- | --- | --- | --- |
| search | The callback function triggered when you click on the search-icon, the clear-icon or press the Enter key | function(value, event, &#123; source: "input" \| "clear" &#125;) | - |

#### Slots {#input-search-slots}

| Slot | Description | Type | Version |
| --- | --- | --- | --- |
| searchIcon | Customize the search icon, effective when `enterButton` is a boolean, takes priority over the `searchIcon` prop | - | - |

Supports all slots of `Input`.

### InputPassword {#input-password}

#### Props {#input-password-props}

| Property | Description | Type | Default | Version | [Global Config](/components/config-provider#component-config) |
| --- | --- | --- | --- | --- | --- |
| classes | Semantic DOM class | Record&lt;[SemanticDOM](#semantic-password), string&gt; | - | - | × |
| iconRender | Custom toggle button | (visible) =&gt; VueNode | (visible) =&gt; (visible ? &lt;EyeOutlined /> : &lt;EyeInvisibleOutlined />) | - | × |
| iconVisible | Whether the password is visible, support `v-model:icon-visible` | boolean | false | - | × |
| styles | Semantic DOM style | Record&lt;[SemanticDOM](#semantic-password), CSSProperties&gt; | - | - | × |
| variant | Variants of Input | `outlined` \| `borderless` \| `filled` \| `underlined` | `outlined` | - | ✓ |
| visibilityToggle | Whether show toggle button or control password visible | boolean \| [VisibilityToggle](#visibilitytoggle) | true | - | × |

### InputOTP {#input-otp}


> Notes for developers
>
> When the `mask` prop is string, we recommend receiving a single character or a single emoji. If multiple characters or multiple emoji are passed, a warning will be thrown.

#### Props {#input-otp-props}

| Property | Description | Type | Default | Version | [Global Config](/components/config-provider#component-config) |
| --- | --- | --- | --- | --- | --- |
| autoComplete | The autocomplete attribute for input elements, e.g. `one-time-code` for OTP autofill | string | - | 1.9.0 | × |
| classes | Customize class for each semantic structure inside the component. Supports object or function. | Record&lt;[SemanticDOM](#semantic-otp), string&gt; \| (info: &#123; props &#125;) =&gt; Record&lt;[SemanticDOM](#semantic-otp), string&gt; | - | - | ✓ |
| defaultValue | Default value | string | - | - | × |
| disabled | Whether the input is disabled | boolean | false | - | × |
| formatter | Format display, blank fields will be filled with ` ` | (value: string) =&gt; string | - | - | × |
| separator | render the separator after the input box of the specified index | VueNode \| ((i: number) =&gt; VueNode) | - | - | × |
| styles | Customize inline style for each semantic structure inside the component. Supports object or function. | Record&lt;[SemanticDOM](#semantic-otp), CSSProperties&gt; \| (info: &#123; props &#125;) =&gt; Record&lt;[SemanticDOM](#semantic-otp), CSSProperties&gt; | - | - | ✓ |
| mask | Custom display, the original value will not be modified | boolean \| string | `false` | - | × |
| length | The number of input elements | number | 6 | - | × |
| status | Set validation status | 'error' \| 'warning' | - | - | × |
| size | The size of the input box | `small` \| `medium` \| `large` | `medium` | - | × |
| type | The type of input, see: [MDN](https://developer.mozilla.org/docs/Web/HTML/Element/input#Form_%3Cinput%3E_types). Defaults to `password` when `mask` is set | string | `text` | - | × |
| variant | Variants of Input | `outlined` \| `borderless` \| `filled` \| `underlined` | `outlined` | - | ✓ |
| value | The input content value | string | - | - | × |

#### Events {#input-otp-events}

| Event | Description | Type | Version |
| --- | --- | --- | --- |
| change | Trigger when all the fields are filled | (value: string) =&gt; void | - |
| focus | Trigger when an input gets focus | (event: FocusEvent) =&gt; void | - |
| blur | Trigger when the focus leaves the whole control | (event: FocusEvent) =&gt; void | 1.9.0 |
| input | Trigger when the input value changes | (value: string[]) =&gt; void | - |

#### Methods {#input-otp-methods}

| Name | Description | Parameters | Version |
| --- | --- | --- | --- |
| blur | Remove focus | - | - |
| focus | Get focus | - | - |
| nativeElement | The outermost `div` element | - | - |

### Types {#types}

#### AllowClearConfig {#allowclearconfig}

Fields that support global configuration use component values first, then global values, then defaults. `allowClear: true` inherits the global configuration; `disabled: false` and `tabIndex: 0` override global values.

| Property | Description | Type | Default | Version | [Global Config](/components/config-provider#component-config) |
| --- | --- | --- | --- | --- | --- |
| clearIcon | Custom clear icon | VueNode | - | - | ✓ |
| disabled | Disable the clear button | boolean | false | - | ✓ |
| tabIndex | Tab order of the clear button. `-1` excludes it from Tab navigation | number | 0 | 1.7.0 | ✓ |

#### CountConfig

```tsx
interface CountConfig {
  // Max character count. Different from the native `maxLength`, it will be marked warning but not truncated
  max?: number
  // Custom character count, for example, the standard emoji length is greater than 1, you can customize the counting strategy to change it to 1
  strategy?: (value: string) => number
  // Same as `showCount`
  show?: boolean | ((args: { value: string, count: number, maxLength?: number }) => VueNode)
  // Custom clipping logic when the number of characters exceeds `count.max`, no clipping when not configured
  exceedFormatter?: (value: string, config: { max: number }) => string
}
```

#### VisibilityToggle

```tsx
interface VisibilityToggle {
  // tabIndex of the visibility toggle button (1.4.0)
  tabIndex?: number
  // Whether the password is show or hide
  visible?: boolean
  // Callback executed when visibility of the password is changed
  onVisibleChange?: (visible: boolean) => void
}
```

## Semantic DOM

### Input {#semantic-input}

<demo src="./demo/_semantic.vue" simplify></demo>

### TextArea {#semantic-textarea}

<demo src="./demo/_semantic-textarea.vue" simplify></demo>

### InputSearch {#semantic-search}

<demo src="./demo/_semantic-search.vue" simplify></demo>

### InputPassword {#semantic-password}

<demo src="./demo/_semantic-password.vue" simplify></demo>

### InputOTP {#semantic-otp}

<demo src="./demo/_semantic-otp.vue" simplify></demo>

## Design Token

<ComponentTokenTable component="Input"></ComponentTokenTable>

See [Customize Theme](/docs/vue/customize-theme) to learn how to use Design Token.

## FAQ

### Why does Input lose focus when `prefix/suffix/showCount` is changed dynamically? {#faq-lose-focus}

When Input dynamically adds or removes `prefix/suffix/showCount`, Vue will re-create the DOM structure and the new input is not focused. You can preset an empty `<span />` to keep the DOM structure unchanged:

```vue
<template>
  <a-input>
    <template #suffix>
      <template v-if="condition">
        <Icon type="smile" />
      </template>
      <template v-else>
        <span />
      </template>
    </template>
  </a-input>
</template>
```

### Why can `value` exceed `maxLength` when TextArea is controlled? {#faq-textarea-exceed-max}

When controlled, the component should display according to the controlled content, to prevent the displayed value from differing from the submitted value when used inside a form component.
