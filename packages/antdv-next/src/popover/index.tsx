import type { App, CSSProperties, SlotsType } from 'vue'
import type { SemanticClassNamesType, SemanticStylesType } from '../_util/hooks'
import type { EmitsMap, VueNode } from '../_util/type'
import type { TooltipEmits, TooltipProps, TooltipRef, TooltipSemanticClassNames, TooltipSemanticStyles } from '../tooltip'
import { clsx } from '@v-c/util'
import KeyCode from '@v-c/util/dist/KeyCode'
import { filterEmpty, removeUndefined } from '@v-c/util/dist/props-util'
import { getTransitionName } from '@v-c/util/dist/utils/transition'
import { computed, createVNode, defineComponent, isVNode, shallowRef, toRaw, watch } from 'vue'
import {
  useMergeSemantic,
  useSemanticRootStyle,
  useToArr,
  useToProps,
} from '../_util/hooks'
import { isRenderable } from '../_util/is.ts'
import { getSlotPropsFnRun, toPropsRefs } from '../_util/tools.ts'
import { useComponentBaseConfig } from '../config-provider/context'
import Tooltip from '../tooltip'
import useMergedArrow from '../tooltip/hooks/useMergedArrow.ts'
import PurePanel, { Overlay } from './PurePanel.tsx'
// CSSINJS
import useStyle from './style'

export type PopoverSemanticName = keyof PopoverSemanticClassNames & keyof PopoverSemanticStyles

export type PopoverSemanticClassNames = TooltipSemanticClassNames & {
  title?: string
  content?: string
}

export type PopoverSemanticStyles = TooltipSemanticStyles & {
  title?: CSSProperties
  content?: CSSProperties
}

export type PopoverClassNamesType = SemanticClassNamesType<PopoverProps, PopoverSemanticClassNames>

export type PopoverStylesType = SemanticStylesType<PopoverProps, PopoverSemanticStyles>

export interface PopoverProps extends Omit<TooltipProps, 'onOpenChange'>,
  /* @vue-ignore */
  PopoverEmitsProps {
  title?: VueNode
  content?: VueNode
  classes?: PopoverClassNamesType
  styles?: PopoverStylesType
}

export interface PopoverRef extends TooltipRef {

}
export type PopoverEmits = EmitsMap<Omit<TooltipEmits, 'openChange'> & {
  openChange: (open: boolean, e?: MouseEvent | KeyboardEvent) => void
}>
export interface PopoverEmitsProps {
  onOpenChange?: PopoverEmits['openChange']
}

export interface PopoverSlots {
  title: () => any
  content: () => any
  default: () => any
}

const defaults = {
  placement: 'top',
} as any
const InternalPopover = defineComponent<
  PopoverProps,
  PopoverEmits,
  string,
  SlotsType<PopoverSlots>
>(
  (props = defaults, { slots, attrs, expose, emit }) => {
    const {
      getPrefixCls,
      class: contextClassName,
      style: contextStyle,
      classes: contextClassNames,
      styles: contextStyles,
      arrow: contextArrow,
      trigger: contextTrigger,
      mouseEnterDelay: contextMouseEnterDelay,
      mouseLeaveDelay: contextMouseLeaveDelay,
      prefixCls,
    } = useComponentBaseConfig('popover', props, ['arrow', 'trigger', 'mouseEnterDelay', 'mouseLeaveDelay'])
    const { arrow: popoverArrow, classes, styles } = toPropsRefs(props, 'arrow', 'classes', 'styles')
    const rootCls = computed(() => getPrefixCls())
    const [hashId, cssVarCls] = useStyle(prefixCls)
    const mergedArrow = useMergedArrow(popoverArrow, contextArrow)
    const mergedTrigger = computed(() => props?.trigger ?? contextTrigger.value ?? 'hover')
    const mergedMouseEnterDelay = computed(() => props?.mouseEnterDelay ?? contextMouseEnterDelay.value ?? 0.1)
    const mergedMouseLeaveDelay = computed(() => props?.mouseLeaveDelay ?? contextMouseLeaveDelay.value ?? 0.1)
    const popoverRef = shallowRef()

    const forceAlign = () => {
      popoverRef.value?.forceAlign?.()
    }
    expose({
      forceAlign,
      forcePopupAlign: forceAlign,
      nativeElement: computed(() => popoverRef.value?.nativeElement),
      popupElement: computed(() => popoverRef.value?.popupElement),
    })

    // ============================= Styles =============================
    const mergedProps = computed(() => ({
      ...props,
      trigger: mergedTrigger.value,
      mouseEnterDelay: mergedMouseEnterDelay.value,
      mouseLeaveDelay: mergedMouseLeaveDelay.value,
    }))
    const contextStyleRoot = useSemanticRootStyle(contextStyle)

    const [mergedClassNames, mergedStyles] = useMergeSemantic<
      PopoverClassNamesType,
      PopoverStylesType,
      PopoverProps
    >(useToArr(contextClassNames, classes), useToArr(contextStyles, contextStyleRoot as any, styles), useToProps(mergedProps))
    const open = shallowRef(props?.open ?? props?.defaultOpen ?? false)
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

    const settingOpen = (nextOpen: boolean, e?: MouseEvent | KeyboardEvent) => {
      if (props.open === undefined) {
        open.value = nextOpen
      }
      emit('openChange', nextOpen, e)
      emit('update:open', nextOpen)
    }

    const onKeyDown = (e: KeyboardEvent) => {
      if (e.keyCode === KeyCode.ESC) {
        settingOpen(false, e)
      }
    }

    const onInternalOpenChange = (nextOpen: boolean) => {
      settingOpen(nextOpen)
    }

    return () => {
      const rawProps = toRaw(props)
      const children = filterEmpty(slots?.default?.() ?? [])
      const child = children.length === 1 && isVNode(children[0]) && typeof children[0].type !== 'symbol'
        ? children[0]
        : children.length
          ? <span>{children}</span>
          : null
      const {
        placement,
        mouseLeaveDelay: _mouseLeaveDelay,
        mouseEnterDelay: _mouseEnterDelay,
        motion,
        title: _title,
        content: _content,
        ...restProps
      } = rawProps
      const titleNode = getSlotPropsFnRun(slots, props, 'title')
      const contentNode = getSlotPropsFnRun(slots, props, 'content')
      const rootClassNames = clsx(
        hashId.value,
        cssVarCls.value,
        contextClassName.value,
        mergedClassNames.value.root,
      )
      return (
        <Tooltip
          {...attrs}
          unique={false}
          arrow={mergedArrow.value}
          placement={placement}
          trigger={mergedTrigger.value}
          mouseLeaveDelay={mergedMouseLeaveDelay.value}
          mouseEnterDelay={mergedMouseEnterDelay.value}
          {...removeUndefined(restProps)}
          prefixCls={prefixCls.value}
          classes={{
            root: rootClassNames,
            container: mergedClassNames.value?.container,
            arrow: mergedClassNames.value?.arrow,
          }}
          styles={{
            root: mergedStyles.value?.root,
            container: mergedStyles.value?.container,
            arrow: mergedStyles.value?.arrow,
          }}
          open={open.value}
          onOpenChange={onInternalOpenChange}
          overlay={
            isRenderable(titleNode) || isRenderable(contentNode)
              ? (
                  <Overlay
                    prefixCls={prefixCls.value}
                    title={titleNode}
                    content={contentNode}
                    classes={mergedClassNames.value}
                    styles={mergedStyles.value}
                  />
                )
              : null
          }
          motion={{
            name: getTransitionName(
              rootCls.value,
              'zoom-big',
              typeof motion?.name === 'string' ? motion?.name : undefined,
            ),
          }}
          dataPopoverInject={true}
          ref={popoverRef}
        >
          { child ? createVNode(child, { onKeydown: onKeyDown }) : null}
        </Tooltip>
      )
    }
  },
  {
    name: 'APopover',
    inheritAttrs: false,
  },
)

const Popover = InternalPopover as typeof InternalPopover & {
  install: (app: App) => void
  _InternalPanelDoNotUseOrYouWillBeFired: any
}

Popover.install = (app: App) => {
  app.component(Popover.name, Popover)
}

Popover._InternalPanelDoNotUseOrYouWillBeFired = PurePanel

export default Popover
