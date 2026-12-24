---
category: Components
group: 布局
title: Grid
subtitle: 栅格
description: 24 栅格系统。
cover: https://mdn.alipayobjects.com/huamei_7uahnr/afts/img/A*mfJeS6cqZrEAAAAAAAAAAAAADrJ8AQ/original
coverDark: https://mdn.alipayobjects.com/huamei_7uahnr/afts/img/A*DLUwQ4B2_zQAAAAAAAAAAAAADrJ8AQ/original
demo:
  class: grid-demo-box
---

## 设计理念 {#design-concept}

<div class="grid-demo">
  <img draggable="false" src="https://gw.alipayobjects.com/zos/bmw-prod/9189c9ef-c601-40dc-9960-c11dbb681888.svg" alt="grid design" />
</div>

在多数业务情况下，Antdv Next 需要在设计区域内解决大量信息收纳的问题，因此在 12 栅格系统的基础上，我们将整个设计建议区域按照 24 等分的原则进行划分。

划分之后的信息区块我们称之为『盒子』。建议横向排列的盒子数量最多四个，最少一个。『盒子』在整个屏幕上占比见上图。设计部分基于盒子的单位定制盒子内部的排版规则，以保证视觉层面的舒适感。

## 概述 {#overview}

布局的栅格化系统，我们是基于行（row）和列（col）来定义信息区块的外部框架，以保证页面的每个区域能够稳健地排布起来。下面简单介绍一下它的工作原理：

- 通过 `row` 在水平方向建立一组 `column`（简写 col）。
- 你的内容应当放置于 `col` 内，并且，只有 `col` 可以作为 `row` 的直接元素。
- 栅格系统中的列是指 1 到 24 的值来表示其跨越的范围。例如，三个等宽的列可以使用 `<a-col :span="8" />` 来创建。
- 如果一个 `row` 中的 `col` 总和超过 24，那么多余的 `col` 会作为一个整体另起一行排列。

我们的栅格化系统基于 Flex 布局，允许子元素在父节点内的水平对齐方式 - 居左、居中、居右、等宽排列、分散排列。子元素与子元素之间，支持顶部对齐、垂直居中对齐、底部对齐的方式。同时，支持使用 order 来定义元素的排列顺序。

布局是基于 24 栅格来定义每一个『盒子』的宽度，但不拘泥于栅格。

## 示例 {#examples}

<demo-group>
  <demo src="./demo/basic.vue">基础栅格</demo>
  <demo src="./demo/gutter.vue">区块间隔</demo>
  <demo src="./demo/offset.vue">左右偏移</demo>
  <demo src="./demo/sort.vue">栅格排序</demo>
  <demo src="./demo/flex.vue">排版</demo>
  <demo src="./demo/flex-align.vue">对齐</demo>
  <demo src="./demo/flex-order.vue">排序</demo>
  <demo src="./demo/flex-stretch.vue">Flex 填充</demo>
  <demo src="./demo/responsive.vue">响应式布局</demo>
  <demo src="./demo/responsive-flex.vue">Flex 响应式布局</demo>
  <demo src="./demo/responsive-more.vue">其他属性的响应式</demo>
  <demo src="./demo/playground.vue">栅格配置器</demo>
  <demo src="./demo/useBreakpoint.vue">useBreakpoint Hook</demo>
</demo-group>

## API

通用属性参考：[通用属性](/docs/vue/common-props)

### Row

#### 属性 {#row-props}


| 参数 | 说明 | 类型 | 默认值 | 版本 | [全局配置](/components/config-provider#component-config) |
| --- | --- | --- | --- | --- | --- |
| align | 垂直对齐方式 | `top` \| `middle` \| `bottom` \| `stretch` \| `{[key in 'xs' \| 'sm' \| 'md' \| 'lg' \| 'xl' \| 'xxl' \| 'xxxl']: 'top' \| 'middle' \| 'bottom' \| 'stretch'}` | `stretch` | | × |
| gutter | 栅格间隔，可以写成[字符串CSS单位](https://developer.mozilla.org/zh-CN/docs/Web/CSS/CSS_Values_and_Units)或支持响应式的对象写法来设置水平间隔 { xs: 8, sm: 16, md: 24}。或者使用数组形式同时设置 `[水平间距, 垂直间距]` | number \| string \| object \| array | 0 | `string`: 1.8.8 | × |
| justify | 水平排列方式 | `start` \| `end` \| `center` \| `space-around` \| `space-between` \| `space-evenly` \| `{[key in 'xs' \| 'sm' \| 'md' \| 'lg' \| 'xl' \| 'xxl' \| 'xxxl']: 'start' \| 'end' \| 'center' \| 'space-around' \| 'space-between' \| 'space-evenly'}` | `start` |  | × |
| wrap | 是否自动换行 | boolean | true | | × |

### Col

#### 属性 {#col-props}

| 参数 | 说明 | 类型 | 默认值 | 版本 | [全局配置](/components/config-provider#component-config) |
| --- | --- | --- | --- | --- | --- |
| flex | flex 布局属性。数字类型对应 'flex: n n auto'；字符串类型直接透传（例如纯数字字符串 'n' 对应 'flex: n 1 0'） | string \| number | - |  | × |
| offset | 栅格左侧的间隔格数，间隔内不可以有栅格 | number | 0 |  | × |
| order | 栅格顺序 | number | 0 |  | × |
| pull | 栅格向左移动格数 | number | 0 |  | × |
| push | 栅格向右移动格数 | number | 0 |  | × |
| span | 栅格占位格数，为 0 时相当于 `display: none` | number | - |  | × |
| xs | `窗口宽度 < 576px` 响应式栅格，可为栅格数或一个包含其他属性的对象 | number \| object | - |  | × |
| sm | `窗口宽度 ≥ 576px` 响应式栅格，可为栅格数或一个包含其他属性的对象 | number \| object | - |  | × |
| md | `窗口宽度 ≥ 768px` 响应式栅格，可为栅格数或一个包含其他属性的对象 | number \| object | - |  | × |
| lg | `窗口宽度 ≥ 992px` 响应式栅格，可为栅格数或一个包含其他属性的对象 | number \| object | - |  | × |
| xl | `窗口宽度 ≥ 1200px` 响应式栅格，可为栅格数或一个包含其他属性的对象 | number \| object | - |  | × |
| xxl | `窗口宽度 ≥ 1600px` 响应式栅格，可为栅格数或一个包含其他属性的对象 | number \| object | - |  | × |
| xxxl | `窗口宽度 ≥ 1920px` 响应式栅格，可为栅格数或一个包含其他属性的对象 | number \| object | - | 1.0.3 | × |

您可以使用 [主题定制](/docs/vue/customize-theme) 修改 `screen[XS|SM|MD|LG|XL|XXL|XXXL]` 来修改断点值。

响应式栅格的断点扩展自 [BootStrap 4 的规则](https://getbootstrap.com/docs/4.0/layout/overview/#responsive-breakpoints)（不包含链接里 `occasionally` 的部分）。

### useBreakpoint {#use-breakpoint}

`type useBreakpoint = () => Ref<Partial<Record<Breakpoint, boolean>> | null>`

获取当前窗口命中的响应式断点，需在 `setup` 中调用。返回值是一个 `Ref`，在 `<script>` 中需通过 `.value` 读取，窗口尺寸或主题断点变化时会自动更新。初始值为 `{}`，组件挂载后才会填充各断点的匹配结果。

```ts
import { useBreakpoint } from 'antdv-next'

const screens = useBreakpoint()
// screens.value => { xs: false, sm: true, md: true, lg: false, xl: false, xxl: false, xxxl: false }
```

## 主题变量（Design Token） {#design-token}

<ComponentTokenTable component="Grid" />

查看 [定制主题](/docs/vue/customize-theme) 了解如何使用主题变量。
