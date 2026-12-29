import type { LiteralUnion } from '@v-c/util/dist/type'
import type { App, CSSProperties, SlotsType, VNode } from 'vue'
import type { PresetStatusColorType } from '../_util/colors.ts'
import type { SemanticClassNamesType, SemanticStylesType } from '../_util/hooks'
import type { EmptyEmit, VueNode } from '../_util/type.ts'
import type { ComponentBaseProps } from '../config-provider/context.ts'
import type { SizeType } from '../config-provider/SizeContext.tsx'
import type { PresetColorKey } from '../theme/interface'
import type { RibbonProps, RibbonRef } from './Ribbon.tsx'
import { classNames } from '@v-c/util'
import { filterEmpty } from '@v-c/util/dist/props-util'
import { getTransitionProps } from '@v-c/util/dist/utils/transition'
import { cloneVNode, computed, defineComponent, shallowRef, toRaw, Transition, watchEffect } from 'vue'
import { isPresetColor } from '../_util/colors.ts'
import {
  useMergeSemantic,
  useSemanticRootStyle,
  useToArr,
  useToProps,
} from '../_util/hooks'

import { useTrackedSlots } from '../_util/hooks/useTrackedSlots'
import { isRenderable } from '../_util/is.ts'
import { formatUnit } from '../_util/styleUtils.ts'
import { clsx, getSlotPropsFnRun, toPropsRefs } from '../_util/tools.ts'
import { devUseWarning, isDev } from '../_util/warning'
import { useComponentBaseConfig } from '../config-provider/context.ts'

import Ribbon from './Ribbon.tsx'
import ScrollNumber from './ScrollNumber.tsx'
import useStyle from './style'

export type BadgeSemanticName = keyof BadgeSemanticClassNames & keyof BadgeSemanticStyles

export interface BadgeSemanticClassNames {
  root?: string
  indicator?: string
}

export interface BadgeSemanticStyles {
  root?: CSSProperties
  indicator?: CSSProperties
}

export type BadgeClassNamesType = SemanticClassNamesType<BadgeProps, BadgeSemanticClassNames>

export type BadgeStylesType = SemanticStylesType<BadgeProps, BadgeSemanticStyles>

export interface BadgeProps extends ComponentBaseProps {
  /** Number to show in badge */
  count?: VueNode
  showZero?: boolean
  /** Max count to show */
  overflowCount?: number
  /** Whether to show red dot without number */
  dot?: boolean
  scrollNumberPrefixCls?: string
  status?: PresetStatusColorType
  color?: LiteralUnion<PresetColorKey>
  text?: VueNode
  size?: Exclude<SizeType, 'large'> | 'default'
  offset?: [number | string, number | string]
  /** Set `null` or `false` to remove the native tooltip title. */
  title?: string | null | false
  classes?: BadgeClassNamesType
  styles?: BadgeStylesType
}

export interface BadgeSlots {
  default?: () => any
  count?: () => any
  text?: () => any
}

export interface BadgeRef {
  nativeElement: HTMLSpanElement
}

const defaultProps = {
  count: null,
  overflowCount: 99,
  size: 'medium',
} as BadgeProps

const InternalBadge = defineComponent<
  BadgeProps,
  EmptyEmit,
  string,
  SlotsType<BadgeSlots>
>(
  (props = defaultProps, { slots, attrs, expose }) => {
    const trackedSlots = useTrackedSlots(slots)
    const {
      class: contextClassName,
      style: contextStyle,
      classes: contextClassNames,
      styles: contextStyles,
      prefixCls,
      direction,
      getPrefixCls,
    } = useComponentBaseConfig('badge', props)
    const { classes, styles } = toPropsRefs(props, 'classes', 'styles')

    // =========== Merged Props for Semantic ===========
    const mergedProps = computed(() => props)

    const nativeElementRef = shallowRef<HTMLSpanElement>()
    expose({ nativeElement: nativeElementRef })
    const [hashId, cssVarCls] = useStyle(prefixCls)

    if (isDev) {
      const warning = devUseWarning('Badge')
      warning.deprecated(props.size !== 'default', 'size="default"', 'size="medium"')
    }

    const numberedDisplayCount = computed(() => {
      const { count, overflowCount } = props
      return ((count as number) > (overflowCount as number) ? `${overflowCount}+` : count) as string | number | null
    })

    const isZero = computed(() => numberedDisplayCount.value === '0' || numberedDisplayCount.value === 0 || props.text === '0' || props.text === 0)
    const countNodes = computed(() => {
      const result = getSlotPropsFnRun(trackedSlots, props, 'count')
      if (!result) {
        return [] as VueNode[]
      }
      return Array.isArray(result) ? result : [result]
    })
    const textNodes = computed(() => {
      const result = getSlotPropsFnRun(trackedSlots, props, 'text')
      if (!result) {
        return [] as VueNode[]
      }
      return Array.isArray(result) ? result : [result]
    })
    const ignoreCount = computed(() => props.count === null || (isZero.value && !props.showZero))
    const hasStatus = computed(() => {
      const { status, color } = props
      return ((status !== null && status !== undefined) || (color !== null && color !== undefined)) && ignoreCount.value
    })
    const hasStatusValue = computed(() => (props.status !== null && props.status !== undefined) || !isZero.value)
    const showAsDot = computed(() => props.dot && !isZero.value)

    const mergedCount = computed(() => (showAsDot.value ? '' : numberedDisplayCount.value))
    const isHidden = computed(() => {
      const isEmpty = !isRenderable(mergedCount.value) && countNodes.value.length === 0
        && !isRenderable(props.text) && textNodes.value.length === 0
      return (isEmpty || (isZero.value && !props.showZero)) && !showAsDot.value
    })

    const displayCountRef = shallowRef(mergedCount.value)
    const countCacheRef = shallowRef<VueNode | null>(props.count ?? null)
    const isDotRef = shallowRef(showAsDot.value)

    watchEffect(() => {
      if (!isHidden.value) {
        displayCountRef.value = mergedCount.value
      }
    })

    watchEffect(() => {
      if (!isHidden.value) {
        countCacheRef.value = countNodes.value[0] ?? null
      }
    })

    watchEffect(() => {
      if (!isHidden.value) {
        isDotRef.value = showAsDot.value
      }
    })

    // =============================== Styles ===============================
    const childrenNodes = computed(() => filterEmpty(trackedSlots.default?.() ?? []))
    const hasTextSlot = computed(() => textNodes.value.length > 0)
    const showStatusTextNode = computed(() => !isHidden.value
      && (hasTextSlot.value || (props.text === 0 ? props.showZero : !!props.text && props.text !== true)))
    const isStatusBadge = computed(() => Boolean(
      !childrenNodes.value.length
      && hasStatus.value
      && (hasTextSlot.value || !!props.text || hasStatusValue.value),
    ))

    const offsetStyle = computed<CSSProperties | undefined>(() => {
      if (!props.offset) {
        return undefined
      }

      const horizontalOffset = Number.parseFloat(props.offset[0] as string)

      return {
        marginTop: formatUnit(props.offset[1]),
        insetInlineEnd: formatUnit(-horizontalOffset)!,
      }
    })

    // The legacy inline `style` of Badge targets the indicator node, except for the
    // status badge where the indicator is rendered inside the root node.
    const legacyStyleKey = computed<'root' | 'indicator'>(() => (isStatusBadge.value ? 'root' : 'indicator'))
    const contextLegacyStyle = useSemanticRootStyle(contextStyle, legacyStyleKey)
    const componentLegacyStyle = useSemanticRootStyle(
      computed(() => attrs.style as CSSProperties | undefined),
      legacyStyleKey,
    )

    const [mergedClassNames, mergedStyles] = useMergeSemantic<
      BadgeClassNamesType,
      BadgeStylesType,
      BadgeProps
    >(
      useToArr(contextClassNames, classes),
      useToArr(contextStyles, contextLegacyStyle as any, styles, componentLegacyStyle as any),
      useToProps(mergedProps),
    )

    const displayCount = computed(() => displayCountRef.value)
    const isInternalColor = computed(() => isPresetColor(props.color, false))

    return () => {
      const rawProps = toRaw(props)
      const { class: attrClass, style: attrStyle, ...restAttrs } = attrs
      const children = childrenNodes.value
      let livingCount: any = countCacheRef.value
      if (typeof livingCount === 'function') {
        livingCount = livingCount()
      }
      const fallbackTitleNode = typeof livingCount === 'string' || typeof livingCount === 'number' ? livingCount : undefined
      const titleNode = rawProps.title === null || rawProps.title === false ? undefined : (rawProps.title ?? fallbackTitleNode)

      const statusCls = clsx(
        mergedClassNames.value.indicator,
        {
          [`${prefixCls.value}-status-dot`]: hasStatus.value,
          [`${prefixCls.value}-status-${rawProps.status}`]: !!rawProps.status,
          [`${prefixCls.value}-color-${rawProps.color}`]: isInternalColor.value,
        },
      )

      const badgeClassName = classNames(
        prefixCls.value,
        {
          [`${prefixCls.value}-status`]: hasStatus.value,
          [`${prefixCls.value}-not-a-wrapper`]: children.length === 0,
          [`${prefixCls.value}-rtl`]: direction.value === 'rtl',
        },
        (attrs as any).class,
        rawProps.rootClass,
        contextClassName.value,
        mergedClassNames.value?.root,
        hashId.value,
        cssVarCls.value,
      )

      const statusStyle: CSSProperties = {}
      if (rawProps.color && !isInternalColor.value) {
        statusStyle.background = rawProps.color
        statusStyle.color = rawProps.color
      }

      const renderStatusText = (style?: CSSProperties) => {
        if (!showStatusTextNode.value) {
          return null
        }
        return (
          <span class={`${prefixCls.value}-status-text`} style={style}>
            {hasTextSlot.value ? textNodes.value : props.text}
          </span>
        )
      }

      if (isStatusBadge.value) {
        const statusTextColor = mergedStyles.value.root?.color
        return (
          <span
            {...restAttrs}
            ref={nativeElementRef}
            title={typeof rawProps.title === 'string' ? rawProps.title : undefined}
            class={badgeClassName}
            style={[offsetStyle.value, mergedStyles.value.root]}
          >
            <span
              class={statusCls}
              style={[mergedStyles.value.indicator, statusStyle]}
            />
            {renderStatusText({ color: statusTextColor })}
          </span>
        )
      }

      const scrollNumberCls = classNames(
        mergedClassNames.value.indicator,
        {
          [`${prefixCls.value}-dot`]: isDotRef.value,
          [`${prefixCls.value}-count`]: !isDotRef.value,
          [`${prefixCls.value}-count-sm`]: rawProps.size === 'small',
          [`${prefixCls.value}-multiple-words`]: !isDotRef.value && displayCount.value && displayCount.value.toString().length > 1,
          [`${prefixCls.value}-status-${rawProps.status}`]: !!rawProps.status,
          [`${prefixCls.value}-color-${rawProps.color}`]: isInternalColor.value,
        },
      )

      const scrollNumberPrefixCls = getPrefixCls('scroll-number', rawProps.scrollNumberPrefixCls)

      const livingVNode = (livingCount && typeof livingCount === 'object') ? livingCount as VNode : null
      const clonedNode = livingVNode
        ? cloneVNode(livingVNode, {
            class: mergedClassNames.value.indicator,
            // The own style of the node goes last to keep its priority
            style: [offsetStyle.value, mergedStyles.value.indicator, livingVNode.props?.style],
          })
        : undefined
      const scrollNumberStyle: CSSProperties = {}
      if (rawProps.color && !isInternalColor.value) {
        scrollNumberStyle.background = rawProps.color
      }

      return (
        <span
          {...restAttrs}
          ref={nativeElementRef}
          class={badgeClassName}
          style={mergedStyles.value.root}
        >
          {children}
          <Transition
            {
              ...getTransitionProps(`${prefixCls.value}-zoom`, { appear: false })
            }
          >
            {{
              default: () => (!isHidden.value
                ? (
                    <ScrollNumber
                      key="scrollNumber"
                      prefixCls={scrollNumberPrefixCls}
                      show={!isHidden.value}
                      class={scrollNumberCls}
                      count={displayCount.value}
                      title={titleNode}
                      style={[offsetStyle.value, mergedStyles.value?.indicator, scrollNumberStyle]}
                    >
                      {clonedNode}
                    </ScrollNumber>
                  )
                : null),
            }}
          </Transition>
          {renderStatusText()}
        </span>
      )
    }
  },
  {
    name: 'ABadge',
    inheritAttrs: false,
  },
)

const Badge = InternalBadge as typeof InternalBadge & {
  Ribbon: typeof Ribbon
}

Badge.Ribbon = Ribbon

export const BadgeRibbon = Ribbon

;(Badge as any).install = (app: App) => {
  app.component(InternalBadge.name, Badge)
  app.component(Ribbon.name, Ribbon)
}

export default Badge

export type BadgeRibbonProps = RibbonProps

export type BadgeRibbonRef = RibbonRef
