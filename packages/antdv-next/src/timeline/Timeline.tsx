import type { LiteralUnion } from '@v-c/util/dist/type'
import type { App, CSSProperties, Ref, SlotsType } from 'vue'
import type { SemanticClassNamesType, SemanticStylesType } from '../_util/hooks'
import type { EmptyEmit, VueNode } from '../_util/type.ts'
import type { ComponentBaseProps } from '../config-provider/context.ts'
import type { StepItem, StepsProps, StepsSemanticClassNames, StepsSemanticName, StepsSemanticStyles } from '../steps'
import { useUnstableProvider } from '@v-c/steps/dist/UnstableContext.js'
import { classNames as clsx } from '@v-c/util'
import { filterEmpty } from '@v-c/util/dist/props-util'
import { omit } from 'es-toolkit'
import { computed, defineComponent, ref, toRaw, toRef, toRefs } from 'vue'
import { useMergeSemantic, useSemanticRootStyle, useToArr, useToProps } from '../_util/hooks'
import { useTrackedSlots } from '../_util/hooks/useTrackedSlots'
import isNonNullable from '../_util/isNonNullable.ts'
import { getSlotPropsFnRun, toPropsRefs } from '../_util/tools'
import { resolveSlotsNode } from '../_util/vnode'
import { getVNode } from '../_util/vueNode'
import { useBaseConfig, useComponentBaseConfig } from '../config-provider/context.ts'
import useCSSVarCls from '../config-provider/hooks/useCSSVarCls'
import useVariant from '../form/hooks/useVariant'
import Steps from '../steps'
import { provideInternalContext } from '../steps/context.ts'
import { genCssVar } from '../theme/util/genStyleUtils.ts'
import useStyle from './style'
import { TIMELINE_ITEM_MARK, TimelineItem } from './TimelineItem'
import useItems from './useItems'

type Color = 'blue' | 'red' | 'green' | 'gray'

export type ItemPlacement = 'start' | 'end'

export type ItemPosition = 'left' | 'right' | 'start' | 'end'

export interface TimelineItemType {
  // Style
  color?: LiteralUnion<Color>
  className?: string
  class?: string
  style?: CSSProperties
  classes?: NonNullable<StepItem['classes']>
  styles?: NonNullable<StepItem['styles']>

  // Design
  placement?: ItemPlacement
  /** @deprecated please use `placement` instead */
  position?: ItemPosition
  loading?: boolean

  // Data
  key?: string | number
  title?: VueNode
  content?: VueNode
  /** @deprecated Please use `title` instead */
  label?: VueNode
  /** @deprecated Please use `content` instead */
  children?: VueNode

  // Icon
  icon?: VueNode
  /** @deprecated Please use `icon` instead */
  dot?: VueNode
}

export type TimelineSemanticName = StepsSemanticName

export type TimelineSemanticClassNames = StepsSemanticClassNames

export type TimelineSemanticStyles = StepsSemanticStyles

export type TimelineClassNamesType = SemanticClassNamesType<
  TimelineProps,
  TimelineSemanticClassNames
>

export type TimelineMode = ItemPosition | 'alternate'

export interface TimelineProps extends ComponentBaseProps {
  pending?: VueNode
  pendingDot?: VueNode
  reverse?: boolean
  mode?: 'left' | 'alternate' | 'right' | 'start' | 'end'
  items?: TimelineItemType[]
  dotRender?: (params: { item: TimelineItemType, index: number }) => VueNode
  labelRender?: (params: { item: TimelineItemType, index: number }) => VueNode
  contentRender?: (params: { item: TimelineItemType, index: number }) => VueNode
  orientation?: 'horizontal' | 'vertical'
  variant?: StepsProps['variant']
  classes?: TimelineClassNamesType
  styles?: TimelineStylesType
  titleSpan?: string | number
}

export type TimelineStylesType = SemanticStylesType<TimelineProps, TimelineSemanticStyles>

export interface TimelineSlots {
  pending?: () => any
  pendingDot?: () => any
  dotRender?: (params: { item: TimelineItemType, index: number }) => any
  labelRender?: (params: { item: TimelineItemType, index: number }) => any
  contentRender?: (params: { item: TimelineItemType, index: number }) => any
}

const defaults = {
  orientation: 'vertical',
} as any

const Timeline = defineComponent<
  TimelineProps,
  EmptyEmit,
  string,
  SlotsType<TimelineSlots>
>(
  (props = defaults, { slots, attrs }) => {
    const trackedSlots = useTrackedSlots(slots)
    provideInternalContext(ref({
      rootComponent: 'ol',
      itemComponent: 'li',
    }))

    const { reverse } = toRefs(props)
    const orientation = computed(() => props.orientation || 'vertical')
    useUnstableProvider({ railFollowPrevStatus: reverse as Ref<boolean> })

    const {
      classes: contextClassNames,
      styles: contextStyles,
      style: contextStyle,
      class: contextClassName,
    } = useComponentBaseConfig('timeline', props)

    const { prefixCls, timeline, direction, getPrefixCls } = useBaseConfig('timeline', props)
    const rootPrefixCls = computed(() => getPrefixCls())
    const [mergedVariant] = useVariant('timeline', toRef(() => props.variant), {
      variants: ['filled', 'outlined'],
      defaultVariant: 'outlined',
    })

    const { classes, styles } = toPropsRefs(props, 'classes', 'styles')
    const items = computed(() => props.items || resolveSlotsNode(trackedSlots, 'default', undefined, TIMELINE_ITEM_MARK))
    const pending = computed(() => trackedSlots.pending ? getSlotPropsFnRun(trackedSlots, {}, 'pending') : props.pending)
    const pendingDot = computed(() => trackedSlots.pendingDot ? getSlotPropsFnRun(trackedSlots, {}, 'pendingDot') : props.pendingDot)

    // ===================== Mode =======================
    const mergedMode = computed(() => {
      // Deprecated
      if (props.mode === 'left') {
        return 'start'
      }

      if (props.mode === 'right') {
        return 'end'
      }

      // Fill
      const modeList: (string | undefined)[] = ['alternate', 'start', 'end']
      return (modeList.includes(props.mode) ? props.mode : 'start') as TimelineMode
    })

    // ==================== Styles ======================
    const rootCls = useCSSVarCls(prefixCls)
    const [hashId, cssVarCls] = useStyle(prefixCls)
    const varName = computed(() => genCssVar(rootPrefixCls.value, 'timeline')[0])

    const stepsClassNames = computed<StepsProps['classes']>(() => ({
      item: `${prefixCls.value}-item`,
      itemTitle: `${prefixCls.value}-item-title`,
      itemIcon: `${prefixCls.value}-item-icon`,
      itemContent: `${prefixCls.value}-item-content`,
      itemRail: `${prefixCls.value}-item-rail`,
      itemWrapper: `${prefixCls.value}-item-wrapper`,
      itemSection: `${prefixCls.value}-item-section`,
      itemHeader: `${prefixCls.value}-item-header`,
    }))

    // ===================== Data =======================
    // 插槽优先，其次 props(与 getSlotPropFnRun 的约定一致)。
    // 插槽结果是规范化后的 VNode 数组(条件不渲染时为注释节点),须过滤后
    // 判空,空结果返回 undefined 以触发 item 自身字段的回退。
    const wrapRender = (fn: any): TimelineProps['dotRender'] => {
      if (typeof fn !== 'function')
        return undefined
      return (params) => {
        const node = fn(params)
        const nodes = filterEmpty(Array.isArray(node) ? node : [node])
          .filter(n => n !== undefined && n !== null)
        if (!nodes.length)
          return undefined
        return nodes.length === 1 ? nodes[0] : nodes
      }
    }
    const itemRenders = computed(() => ({
      dotRender: wrapRender(trackedSlots.dotRender ?? props.dotRender),
      labelRender: wrapRender(trackedSlots.labelRender ?? props.labelRender),
      contentRender: wrapRender(trackedSlots.contentRender ?? props.contentRender),
    }))
    const rawItems = useItems(rootPrefixCls, prefixCls, mergedMode, items, pending, pendingDot, itemRenders)

    const mergedItems = computed(() => {
      return (props.reverse ? [...rawItems.value].reverse() : rawItems.value) as StepItem[]
    })

    // =========== Merged Props for Semantic ===========
    const mergedProps = computed(() => {
      return {
        ...props,
        variant: mergedVariant.value,
        mode: mergedMode.value,
        orientation: orientation.value,
        items: mergedItems.value,
      } as TimelineProps
    })

    const contextStyleRoot = useSemanticRootStyle(contextStyle)
    const styleRoot = useSemanticRootStyle(computed(() => (attrs as any).style as CSSProperties | undefined))

    const [mergedClassNames, mergedStyles] = useMergeSemantic<
      TimelineClassNamesType,
      TimelineStylesType,
      TimelineProps
    >(
      useToArr(stepsClassNames, contextClassNames, classes),
      useToArr(contextStyles, contextStyleRoot as any, styles, styleRoot as any),
      useToProps(mergedProps),
    )

    // ==================== Design ======================
    const layoutAlternate = computed(
      () => {
        return mergedMode.value === 'alternate'
          || (orientation.value === 'vertical' && mergedItems.value.some(item => getVNode(item.title)))
      },
    )

    return () => {
      const rawProps = toRaw(props)
      const { titleSpan } = rawProps

      // ==================== Styles ======================
      const stepStyle: CSSProperties = {}

      if (isNonNullable(titleSpan) && mergedMode.value !== 'alternate') {
        if (typeof titleSpan === 'number' && !Number.isNaN(titleSpan)) {
          (stepStyle as any)[varName.value('head-span')] = titleSpan
        }
        else {
          (stepStyle as any)[varName.value('head-span-ptg')] = titleSpan
        }
      }

      return (
        <Steps
          {...omit(attrs, ['class', 'style'])}
          {...omit(rawProps, ['items', 'prefixCls', 'titleSpan', 'mode', 'reverse', 'pending', 'pendingDot', 'dotRender', 'labelRender', 'contentRender'])}
          class={clsx(
            contextClassName.value,
            timeline.value?.class,
            (attrs as any).class,
            rootCls.value,
            hashId.value,
            cssVarCls.value,
            prefixCls.value,
            {
              [`${prefixCls.value}-${orientation.value}`]: orientation.value === 'horizontal',
              [`${prefixCls.value}-layout-alternate`]: layoutAlternate.value,
              [`${prefixCls.value}-rtl`]: direction.value === 'rtl',
            },
          )}
          classes={mergedClassNames.value}
          styles={mergedStyles.value}
          style={stepStyle}
          // Design
          variant={mergedVariant.value}
          orientation={orientation.value}
          // Layout
          type="dot"
          items={mergedItems.value}
          v-slots={slots}
          current={mergedItems.value.length - 1}
        />
      )
    }
  },
  {
    name: 'ATimeline',
    inheritAttrs: false,
  },
)

;(Timeline as any).install = (app: App) => {
  app.component(Timeline.name, Timeline)
  app.component(TimelineItem.name, TimelineItem)
}

export default Timeline
