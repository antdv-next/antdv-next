import type { placements as Placements } from '@v-c/tooltip'
import type { ActionType, AlignType } from '@v-c/trigger'
import type { LiteralUnion } from '@v-c/util/dist/type'
import type { App, ComputedRef, CSSProperties, Ref, SlotsType } from 'vue'
import type { PresetColorType } from '../_util/colors.ts'
import type { SemanticClassNamesType, SemanticStylesType } from '../_util/hooks'
import type { AdjustOverflow } from '../_util/placements.ts'
import type { EmitsMap, VueNode } from '../_util/type.ts'
import type { ComponentBaseProps } from '../config-provider/context.ts'
import type { GlobalToken } from '../theme/internal.ts'
import VcTooltip from '@v-c/tooltip'
import { clsx } from '@v-c/util'
import { filterEmpty, removeUndefined } from '@v-c/util/dist/props-util'
import { getTransitionName } from '@v-c/util/dist/utils/transition'
import { computed, createVNode, defineComponent, effectScope, isVNode, shallowRef, toRaw, watch } from 'vue'
import { ContextIsolator } from '../_util/ContextIsolator.tsx'
import { useMergeSemantic, useSemanticRootStyle, useToArr, useToProps, useZIndex } from '../_util/hooks'
import getPlacements from '../_util/placements.ts'
import { getSlotPropsFnRun, toPropsRefs } from '../_util/tools.ts'
import { cloneIfVNode } from '../_util/vueNode.ts'
import { ZIndexProvider } from '../_util/zindexContext.ts'
import { useComponentBaseConfig } from '../config-provider/context.ts'
import useCSSVarCls from '../config-provider/hooks/useCSSVarCls.ts'
import { useTableMeasureRowContext } from '../table/TableMeasureRowContext.ts'
import { useToken } from '../theme/internal.ts'
import useMergedArrow from './hooks/useMergedArrow.ts'
import PurePanel from './PurePanel'
import useStyle from './style'
import UniqueProvider from './UniqueProvider'
import { parseColor } from './util.ts'

export interface TooltipRef {
  /** @deprecated Please use `forceAlign` instead */
  forcePopupAlign: VoidFunction
  forceAlign: VoidFunction
  /** Wrapped dom element. Not promise valid if child not support ref */
  nativeElement: HTMLElement
  /** Popup dom element */
  popupElement: HTMLDivElement
}

export type TooltipPlacement
  = | 'top'
    | 'left'
    | 'right'
    | 'bottom'
    | 'topLeft'
    | 'topRight'
    | 'bottomLeft'
    | 'bottomRight'
    | 'leftTop'
    | 'leftBottom'
    | 'rightTop'
    | 'rightBottom'

// https://github.com/react-component/tooltip
// https://github.com/yiminghe/dom-align
export interface TooltipAlignConfig {
  points?: [string, string]
  offset?: [number | string, number | string]
  targetOffset?: [number | string, number | string]
  overflow?: { adjustX: boolean, adjustY: boolean }
  useCssRight?: boolean
  useCssBottom?: boolean
  useCssTransform?: boolean
}

export type TooltipSemanticName = keyof TooltipSemanticClassNames & keyof TooltipSemanticStyles

export interface TooltipSemanticClassNames {
  root?: string
  container?: string
  arrow?: string
}

export interface TooltipSemanticStyles {
  root?: CSSProperties
  container?: CSSProperties
  arrow?: CSSProperties
}

export type TooltipClassNamesType = SemanticClassNamesType<TooltipProps, TooltipSemanticClassNames>

export type TooltipStylesType = SemanticStylesType<TooltipProps, TooltipSemanticStyles>

export interface TriggerCommonApi extends ComponentBaseProps {
  align?: AlignType
  arrow?: boolean | { pointAtCenter?: boolean }
  autoAdjustOverflow?: boolean | AdjustOverflow
  color?: LiteralUnion<PresetColorType>
  open?: boolean
  defaultOpen?: boolean
  disabled?: boolean
  getPopupContainer?: (triggerNode: HTMLElement) => HTMLElement
  destroyOnHidden?: boolean
  zIndex?: number
  placement?: TooltipPlacement
  trigger?: ActionType | ActionType[]
  fresh?: boolean
  mouseEnterDelay?: number
  mouseLeaveDelay?: number
  classes?: TooltipClassNamesType
  styles?: TooltipStylesType
  getTooltipContainer?: (node: HTMLElement) => HTMLElement
  /** Only the transition `name` is honoured; the rest of the motion config is managed internally */
  motion?: { name?: string }
}

export interface TooltipProps extends TriggerCommonApi,
  /* @vue-ignore */
  TooltipEmitsProps {
  afterOpenChange?: (open: boolean) => void
  builtinPlacements?: typeof Placements
  title?: VueNode
  overlay?: VueNode
  openClass?: string
  unique?: boolean
}

export type TooltipEmits = EmitsMap<{
  'openChange': (open: boolean) => void
  'update:open': (open: boolean) => void
}>

export interface TooltipEmitsProps {
  onOpenChange?: TooltipEmits['openChange']
  'onUpdate:open'?: TooltipEmits['update:open']
}

export interface TooltipSlots {
  title: () => any
  default: () => any
}

/**
 * @internal
 * Internal props type with hidden properties
 */
interface InternalTooltipProps extends TooltipProps {
  dataPopoverInject?: boolean
}

const defaults = {
  autoAdjustOverflow: true,
  placement: 'top',
} as any

type PlacementToken = Pick<GlobalToken, 'sizePopupArrow' | 'borderRadius' | 'marginXXS'>

const placementTokenCache = new WeakMap<object, ComputedRef<PlacementToken>>()

/**
 * `getPlacements` returns a new object, so keep the sizes it reads stable when the
 * token changes in other parts, e.g. only in its colors. The token ref is shared by
 * the components under a provider, so derive this once per ref and not per instance.
 */
function getPlacementToken(token: Ref<GlobalToken>) {
  let result = placementTokenCache.get(token)
  if (!result) {
    // Detached scope: it must outlive the tooltip that happens to create it first.
    result = effectScope(true).run(() => computed<PlacementToken>((prev) => {
      const { sizePopupArrow, borderRadius, marginXXS } = token.value
      return prev
        && prev.sizePopupArrow === sizePopupArrow
        && prev.borderRadius === borderRadius
        && prev.marginXXS === marginXXS
        ? prev
        : { sizePopupArrow, borderRadius, marginXXS }
    }))!
    placementTokenCache.set(token, result)
  }
  return result
}

const InternalTooltip = defineComponent<
  InternalTooltipProps,
  TooltipEmits,
  string,
  SlotsType<TooltipSlots>
>(
  (props = defaults, { slots, attrs, expose, emit }) => {
    const [,token] = useToken()
    const placementToken = getPlacementToken(token)
    const {
      prefixCls,
      rootPrefixCls,
      direction,
      arrow: rawContextArrow,
      class: rawContextClassName,
      style: rawContextStyle,
      classes: rawContextClassNames,
      styles: rawContextStyles,
      trigger: rawContextTrigger,
      mouseEnterDelay: rawContextMouseEnterDelay,
      mouseLeaveDelay: rawContextMouseLeaveDelay,
      getPopupContainer: getContextPopupContainer,
    } = useComponentBaseConfig('tooltip', props, ['arrow', 'trigger', 'mouseEnterDelay', 'mouseLeaveDelay'])
    const {
      arrow: tooltipArrow,
      builtinPlacements,
      autoAdjustOverflow,
      classes,
      styles,
    } = toPropsRefs(props, 'arrow', 'builtinPlacements', 'autoAdjustOverflow', 'classes', 'styles')
    const injectFromPopover = computed(() => !!props.dataPopoverInject)
    const contextArrow = computed(() => injectFromPopover.value ? undefined : rawContextArrow.value)
    const contextClassName = computed(() => injectFromPopover.value ? undefined : rawContextClassName.value)
    const contextStyle = computed(() => injectFromPopover.value ? undefined : rawContextStyle.value)
    const contextClassNames = computed(() => injectFromPopover.value ? {} : rawContextClassNames.value)
    const contextStyles = computed(() => injectFromPopover.value ? {} : rawContextStyles.value)
    const contextTrigger = computed(() => injectFromPopover.value ? undefined : rawContextTrigger.value)
    const contextMouseEnterDelay = computed(() => injectFromPopover.value ? undefined : rawContextMouseEnterDelay.value)
    const contextMouseLeaveDelay = computed(() => injectFromPopover.value ? undefined : rawContextMouseLeaveDelay.value)
    const mergedMouseEnterDelay = computed(() => props?.mouseEnterDelay ?? contextMouseEnterDelay.value ?? 0.1)
    const mergedMouseLeaveDelay = computed(() => props?.mouseLeaveDelay ?? contextMouseLeaveDelay.value ?? 0.1)
    const mergedArrow = useMergedArrow(tooltipArrow, contextArrow)
    const mergedTrigger = computed(() => props?.trigger ?? contextTrigger.value ?? 'hover')
    const mergedShowArrow = computed(() => mergedArrow.value?.show)
    // ============================== Ref ===============================
    const tooltipRef = shallowRef()
    const forceAlign = () => {
      tooltipRef.value?.forceAlign?.()
    }

    expose({
      forceAlign,
      forcePopupAlign: forceAlign,
      nativeElement: computed(() => tooltipRef.value?.nativeElement),
      popupElement: computed(() => tooltipRef.value?.popupElement),
    })

    // ============================== Open ==============================
    const open = shallowRef(props?.defaultOpen ?? false)
    watch(
      () => props.open,
      (val, prevVal) => {
        if (val !== undefined) {
          open.value = val
        }
        else if (prevVal !== undefined) {
          open.value = false
        }
      },
      { immediate: true },
    )
    let noTitle = false
    const onInternalOpenChange = (nextOpen: boolean) => {
      if (props.open === undefined) {
        open.value = noTitle ? false : nextOpen
      }
      if (!noTitle) {
        emit('openChange', nextOpen)
        emit('update:open', nextOpen)
      }
    }

    const tooltipPlacements = computed(() => {
      return (
        builtinPlacements.value
        || getPlacements({
          arrowPointAtCenter: mergedArrow?.value?.pointAtCenter ?? false,
          autoAdjustOverflow: autoAdjustOverflow.value,
          arrowWidth: mergedShowArrow.value ? placementToken.value.sizePopupArrow : 0,
          borderRadius: placementToken.value.borderRadius,
          offset: placementToken.value.marginXXS,
          visibleFirst: true,
        })
      )
    })

    // =========== Merged Props for Semantic ===========
    const mergedProps = computed(() => {
      return {
        ...props,
        trigger: mergedTrigger.value,
        mouseEnterDelay: mergedMouseEnterDelay.value,
        mouseLeaveDelay: mergedMouseLeaveDelay.value,
      } as TooltipProps
    })

    const contextStyleRoot = useSemanticRootStyle(contextStyle)

    const [mergedClassNames, mergedStyles] = useMergeSemantic<
      TooltipClassNamesType,
      TooltipStylesType,
      TooltipProps
    >(useToArr(contextClassNames, classes), useToArr(contextStyles, contextStyleRoot as any, styles), useToProps(mergedProps))
    const inTableMeasureRow = useTableMeasureRowContext()

    // Style
    const rootCls = useCSSVarCls(prefixCls)
    const [hashId, cssVarCls] = useStyle(prefixCls, rootCls, !injectFromPopover.value)

    // ============================ zIndex ============================
    const [zIndex, contextZIndex] = useZIndex('Tooltip', computed(() => props.zIndex))
    return () => {
      const rawProps = toRaw(props)
      const {
        color,
        rootClass,
        placement,
        mouseLeaveDelay: _mouseLeaveDelay,
        mouseEnterDelay: _mouseEnterDelay,
        getPopupContainer,
        getTooltipContainer,
        afterOpenChange,
        motion,
        destroyOnHidden,
        openClass,
        arrow: _arrow,
        ...restProps
      } = rawProps
      const title = getSlotPropsFnRun(slots, props, 'title')
      const overlay = getSlotPropsFnRun(slots, props, 'overlay')
      noTitle = !title && !overlay && title !== 0 // overlay for old version compatibility
      const memoOverlay = title === 0 ? title : (overlay || title || '')
      // With `destroyOnHidden` the same title is rendered again on every opening
      const memoOverlayWrapper = (
        <ContextIsolator space form>{cloneIfVNode(memoOverlay)}</ContextIsolator>
      )
      const children = filterEmpty(slots.default?.())
      const child = children.length === 1 && isVNode(children[0]) && typeof children[0].type !== 'symbol' ? children[0] : <span>{children}</span>
      const childProps = child?.props ?? {}
      const childCls = !childProps?.class || typeof childProps?.class === 'string' ? clsx(childProps.class, openClass || `${prefixCls.value}-open`) : childProps.class

      // Color
      const colorInfo = parseColor(rootPrefixCls.value, prefixCls.value, color)
      const arrowContentStyle = colorInfo.arrowStyle
      const themeCls = clsx(rootCls.value, hashId.value, cssVarCls.value)
      const rootClassNames = clsx(
        { [`${prefixCls.value}-rtl`]: direction.value === 'rtl' },
        colorInfo.className,
        rootClass,
        themeCls,
        contextClassName.value,
        mergedClassNames.value.root,
      )
      const containerStyle = {
        ...mergedStyles.value.container,
        ...colorInfo.overlayStyle,
      }

      let tempOpen = open.value
      // Hide tooltip when there is no title or the node is rendered for table measurement.
      if ((!(rawProps.open !== undefined) && noTitle) || inTableMeasureRow.value) {
        tempOpen = false
      }
      const content = (
        <VcTooltip
          unique
          {...removeUndefined(restProps)}
          {...attrs}
          trigger={mergedTrigger.value}
          zIndex={zIndex.value}
          showArrow={mergedShowArrow.value}
          placement={placement}
          mouseLeaveDelay={mergedMouseLeaveDelay.value}
          mouseEnterDelay={mergedMouseEnterDelay.value}
          prefixCls={prefixCls.value}
          classNames={{
            root: rootClassNames,
            container: mergedClassNames.value.container,
            arrow: mergedClassNames.value.arrow,
            uniqueContainer: clsx(themeCls, mergedClassNames.value.container),
          }}
          styles={{
            root: {
              ...arrowContentStyle,
              ...mergedStyles.value?.root,
            },
            container: containerStyle,
            uniqueContainer: containerStyle,
            arrow: mergedStyles.value.arrow,
          }}
          getTooltipContainer={getPopupContainer || getTooltipContainer || getContextPopupContainer}
          ref={tooltipRef}
          builtinPlacements={tooltipPlacements.value}
          overlay={memoOverlayWrapper}
          visible={tempOpen}
          onVisibleChange={onInternalOpenChange}
          afterVisibleChange={afterOpenChange}
          arrowContent={<span class={`${prefixCls.value}-arrow-content`} />}
          motion={
            {
              name: getTransitionName(
                rootPrefixCls.value,
                'zoom-big-fast',
                typeof motion?.name === 'string' ? motion?.name : undefined,
              ),
            } as any
          }
          destroyOnHidden={destroyOnHidden}
        >
          {tempOpen && !props.disabled ? createVNode(child, { class: childCls }) : child}
        </VcTooltip>
      )
      return <ZIndexProvider value={contextZIndex.value}>{content}</ZIndexProvider>
    }
  },
  {
    name: 'ATooltip',
    inheritAttrs: false,
  },
)

;(InternalTooltip as any).install = (app: App) => {
  app.component(InternalTooltip.name, InternalTooltip)
  app.component('AUniqueProvider', UniqueProvider)
}

;(InternalTooltip as any).UniqueProvider = UniqueProvider
;(InternalTooltip as any)._InternalPanelDoNotUseOrYouWillBeFired = PurePanel

export {
  UniqueProvider,
}

export default InternalTooltip as typeof InternalTooltip & {
  UniqueProvider: typeof UniqueProvider
  _InternalPanelDoNotUseOrYouWillBeFired: typeof PurePanel
}
