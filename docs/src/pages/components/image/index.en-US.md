---
category: Components
group: Data Display
title: Image
description: Preview-able image.
cols: 2
cover: https://mdn.alipayobjects.com/huamei_7uahnr/afts/img/A*FbOCS6aFMeUAAAAAAAAAAAAADrJ8AQ/original
coverDark: https://mdn.alipayobjects.com/huamei_7uahnr/afts/img/A*LVQ3R5JjjJEAAAAAAAAAAAAADrJ8AQ/original
---

## When To Use {#when-to-use}

- When you need to display pictures.
- Display when loading a large image or fault tolerant handling when loading fail.

## Examples {#examples}

<demo-group>
  <demo src="./demo/basic.vue">Basic Usage</demo>
  <demo src="./demo/fallback.vue">Fault tolerant</demo>
  <demo src="./demo/placeholder.vue">Progressive Loading</demo>
  <demo src="./demo/preview-group.vue">Multiple image preview</demo>
  <demo src="./demo/preview-group-visible.vue">Preview from one image</demo>
  <demo src="./demo/previewSrc.vue">Custom preview image</demo>
  <demo src="./demo/controlled-preview.vue">Controlled Preview</demo>
  <demo src="./demo/toolbarRender.vue">Custom toolbar render</demo>
  <demo src="./demo/imageRender.vue">Custom preview render</demo>
  <demo src="./demo/mask.vue">preview mask</demo>
  <demo src="./demo/style-class.vue">Custom semantic dom styling</demo>
  <demo src="./demo/nested.vue">nested</demo>
</demo-group>

## API

### Props

Common props ref：[Common props](/docs/vue/common-props)

| Property | Description | Type | Default | Version | [Global Config](/components/config-provider#component-config) |
| --- | --- | --- | --- | --- | --- |
| preview | Preview configuration; set to false to disable | boolean \| PreviewConfig | true | - | ✓ |
| wrapperStyle | Deprecated. | CSSProperties | - | - | × |
| classes | Customize class for each semantic structure inside the component. Supports object or function. | ImageClassNamesType | - | - | ✓ |
| styles | Customize inline style for each semantic structure inside the component. Supports object or function. | ImageStylesType | - | - | ✓ |
| rootClass | - | string | - | - | × |
| alt | Image description | string | - | - | × |
| fallback | Fallback URL when load fails | string | - | - | ✓ |
| height | Image height | string \| number | - | - | × |
| src | Image URL | string | - | - | × |
| width | Image width | string \| number | - | - | × |

### Events

| Event | Description | Type | Version |
| --- | --- | --- | --- |
| error | Callback when loading error occurs | NonNullable&lt;VcImageProps['onError']&gt; | - |
| click | - | NonNullable&lt;VcImageProps['onClick']&gt; | - |

### Slots

| Slot | Description | Type | Version |
| --- | --- | --- | --- |
| actionsRender | Custom toolbar render | (originalNode: any, info: ToolbarRenderInfoType) =&gt; any | 1.8.6 |
| cover | Custom preview mask | () =&gt; any | - |
| imageRender | Custom preview content | (originalNode: any, info: &#123; transform: [TransformType](#transformtype), image: [ImgInfo](#imginfo) &#125;) =&gt; any | - |
| placeholder | Loading placeholder; if true, uses default placeholder | () =&gt; any | - |

Other Property ref [&lt;img>](https://developer.mozilla.org/en-US/docs/Web/HTML/Element/img#Attributes)

### PreviewType

| Property | Description | Type | Default | Version |
| --- | --- | --- | --- | --- |
| actionsRender | Custom toolbar render | (originalNode: VNode, info: ToolbarRenderInfoType) => VNode | - | - |
| closeIcon | Custom close icon | VNode | - | - |
| cover | Custom preview mask | VNode \| [CoverConfig](#coverconfig) | - | - |
| focusTrap | Whether to trap focus within the preview when open | boolean | true | - |
| getContainer | Specify container for preview mounting; still full screen; false mounts at current location | string \| HTMLElement \| (() => HTMLElement) \| false | - | - |
| imageRender | Custom preview content | (originalNode: VNode, info: { transform: [TransformType](#transformtype), image: [ImgInfo](#imginfo) }) => VNode | - | - |
| mask | preview mask effect | boolean \| \{ enabled?: boolean, blur?: boolean, closable?: boolean \} | true | - |
| maxScale | Maximum zoom scale | number | 50 | - |
| minScale | Minimum zoom scale | number | 1 | - |
| movable | Whether the preview image can be dragged when it is larger than the viewport | boolean | true | - |
| open | Whether to display preview | boolean | - | - |
| rootClassName | Root DOM class name for preview; applies to both image and preview wrapper | string | - | - |
| scaleStep | Each step's zoom multiplier is 1 + scaleStep | number | 0.5 | - |
| src | Custom preview src | string | - | - |
| styles | Custom semantic structure styles | Record<[SemanticDOM](#semantic-dom), CSSProperties> | - | - |
| wheel | Whether to enable mouse wheel zoom | boolean | true | - |
| onOpenChange | Callback when preview open state changes | (open: boolean) => void | - | - |
| onTransform | Callback for preview transform changes | { transform: [TransformType](#transformtype), action: [TransformAction](#transformaction) } | - | - |

### PreviewGroup

| Property | Description | Type | Default | Version |
| --- | --- | --- | --- | --- |
| classes | Customize class for each semantic structure inside the component. Supports object or function. | Record<[SemanticDOM](#semantic-dom), string> \| (info: { props })=> Record<[SemanticDOM](#semantic-dom), string> | - | - |
| fallback | Fallback URL for load error | string | - | - |
| items | Array of preview items | string[] \| { src: string, crossOrigin: string, ... }[] | - | - |
| preview | Preview configuration; disable by setting to false | boolean \| [PreviewGroupType](#previewgrouptype) | true | - |

### PreviewGroupType

| Property | Description | Type | Default | Version |
| --- | --- | --- | --- | --- |
| actionsRender | Custom toolbar render | (originalNode: VNode, info: ToolbarRenderInfoType) => VNode | - | - |
| closeIcon | Custom close icon | VNode | - | - |
| countRender | Custom preview count render | (current: number, total: number) => VNode | - | - |
| focusTrap | Whether to trap focus within the preview when open | boolean | true | - |
| current | Index of the current preview image | number | - | - |
| getContainer | Specify container for preview mounting; still full screen; false mounts at current location | string \| HTMLElement \| (() => HTMLElement) \| false | - | - |
| imageRender | Custom preview content | (originalNode: VNode, info: { transform: [TransformType](#transformtype), image: [ImgInfo](#imginfo), current: number }) => VNode | - | - |
| mask | preview mask effect | boolean \| \{ enabled?: boolean, blur?: boolean, closable?: boolean \} | true | - |
| minScale | Minimum zoom scale | number | 1 | - |
| maxScale | Maximum zoom scale | number | 50 | - |
| movable | Whether the preview image can be dragged when it is larger than the viewport | boolean | true | - |
| open | Whether to display preview | boolean | - | - |
| styles | Custom semantic structure styles | Record<[SemanticDOM](#semantic-dom), CSSProperties> | - | - |
| scaleStep | Each step's zoom multiplier is 1 + scaleStep | number | 0.5 | - |
| wheel | Whether to enable mouse wheel zoom | boolean | true | - |
| onOpenChange | Callback when preview open state changes, includes current preview index | (open: boolean, info: { current: number }) => void | - | - |
| onChange | Callback when changing preview image | (current: number, prevCurrent: number) => void | - | - |
| onTransform | Callback for preview transform changes | { transform: [TransformType](#transformtype), action: [TransformAction](#transformaction) } | - | - |

## Interface

### TransformType

```typescript
{
  x: number
  y: number
  rotate: number
  scale: number
  flipX: boolean
  flipY: boolean
}
```

### TransformAction

```typescript
type TransformAction
  = | 'flipY'
    | 'flipX'
    | 'rotateLeft'
    | 'rotateRight'
    | 'zoomIn'
    | 'zoomOut'
    | 'close'
    | 'prev'
    | 'next'
    | 'wheel'
    | 'doubleClick'
    | 'move'
    | 'dragRebound'
    | 'touchZoom'
    | 'reset'
```

### ToolbarRenderInfoType

```ts
{
  icons: {
    flipYIcon: VNode;
    flipXIcon: VNode;
    rotateLeftIcon: VNode;
    rotateRightIcon: VNode;
    zoomOutIcon: VNode;
    zoomInIcon: VNode;
  };
  actions: {
    onActive?: (index: number) => void;
    onFlipY: () => void;
    onFlipX: () => void;
    onRotateLeft: () => void;
    onRotateRight: () => void;
    onZoomOut: () => void;
    onZoomIn: () => void;
    onReset: () => void;
    onClose: () => void;
  };
  transform: TransformType,
  current: number;
  total: number;
  image: ImgInfo
}
```

### ImgInfo

```ts
{
  url: string
  alt: string
  width: string | number
  height: string | number
}
```

### CoverConfig

```ts
interface CoverConfig {
  coverNode?: VNode // The custom node of preview mask
  placement?: 'top' | 'bottom' | 'center' // Set the position of the preview mask display.
};
```

## Semantic DOM

<demo src="./demo/_semantic.vue" simplify></demo>

## Design Token

<ComponentTokenTable component="Image" />

See [Customize Theme](/docs/vue/customize-theme) to learn how to use Design Token.
