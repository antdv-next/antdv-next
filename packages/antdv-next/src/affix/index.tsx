import type { App, CSSProperties } from 'vue'
import type throttleByAnimationFrame from '../_util/throttleByAnimationFrame'
import type { EmitsMap } from '../_util/type'
import type { ComponentBaseProps } from '../config-provider/context'
import type { FlowSpace } from './utils'
import { classNames } from '@v-c/util'
import { filterEmpty } from '@v-c/util/dist/props-util'
import { unrefElement, useResizeObserver } from '@vueuse/core'
import { computed, createVNode, defineComponent, isVNode, nextTick, onBeforeUnmount, onMounted, shallowRef, toRaw, watch } from 'vue'
import { getAttrStyleAndClass } from '../_util/hooks'
import throttleByAnimationFrameFn from '../_util/throttleByAnimationFrame'
import { useComponentBaseConfig, useConfig } from '../config-provider/context'
import { useConfigField } from '../config-provider/hooks/useConfigField'
import useStyle from './style'
import { getFixedBottom, getFixedTop, getFlowSpace, getTargetRect } from './utils'

const TRIGGER_EVENTS: (keyof WindowEventMap)[] = [
  'resize',
  'scroll',
  'touchstart',
  'touchmove',
  'touchend',
  'pageshow',
  'load',
]

function getDefaultTarget() {
  return typeof window !== 'undefined' ? window : null
}

// Affix
export interface AffixProps extends ComponentBaseProps,
  /* @vue-ignore */
  AffixEmitsProps {
  /** Triggered when the specified offset is reached from the top of the window */
  offsetTop?: number
  /** Triggered when the specified offset is reached from the bottom of the window */
  offsetBottom?: number
  /** Set the element that Affix needs to listen to its scroll event, the value is a function that returns the corresponding DOM element */
  target?: () => Window | HTMLElement | null
}

export type AffixEmits = EmitsMap<{
  change: (affixed: boolean) => void
}>
export interface AffixEmitsProps {
  onChange?: AffixEmits['change']
}

const affixDefaultProps = {} as any

interface AffixState {
  affixStyle?: CSSProperties
  placeholderStyle?: CSSProperties
  lastAffix: boolean
}

export interface AffixRef {
  updatePosition: ReturnType<typeof throttleByAnimationFrame>
}

type InternalAffixProps = AffixProps & { onTestUpdatePosition?: any }

export const Affix = defineComponent<
  InternalAffixProps,
  AffixEmits,
  string
>(
  (props = affixDefaultProps, { slots, attrs, expose, emit }) => {
    const getTargetContainer = useConfigField(useConfig(), 'getTargetContainer')

    const {
      prefixCls: affixPrefixCls,
      class: contextClassName,
      style: contextStyle,
    } = useComponentBaseConfig('affix', props)

    const lastAffix = shallowRef(false)
    const affixStyle = shallowRef<CSSProperties>()
    const placeholderStyle = shallowRef<CSSProperties>()

    let prevTarget: Window | HTMLElement | null = null
    let prevListener: EventListener | null = null
    let flowSpace: FlowSpace | undefined
    let fixedHeight = 0

    const placeholderNodeRef = shallowRef<HTMLDivElement>()
    const fixedNodeRef = shallowRef<HTMLDivElement>()
    const contextRef = shallowRef<HTMLElement>()
    const timer = shallowRef<ReturnType<typeof setTimeout> | null>(null)

    const targetFunc = computed(() => props.target ?? getTargetContainer.value ?? getDefaultTarget)
    const resolvedTarget = computed(() => targetFunc.value())

    const internalOffsetTop = computed(() => {
      const { offsetTop, offsetBottom } = props
      return offsetBottom === undefined && offsetTop === undefined ? 0 : offsetTop
    })

    // =================== Measure ===================
    const measure = () => {
      if (!fixedNodeRef.value || !placeholderNodeRef.value) {
        return
      }

      const targetNode = targetFunc.value()
      if (targetNode) {
        const newState: Partial<AffixState> = {}
        const placeholderRect = getTargetRect(placeholderNodeRef.value)
        const contentRect = getTargetRect(contextRef.value || fixedNodeRef.value)
        // The placeholder can be higher than the content, so content that gets hidden while it is
        // fixed keeps its last height. Taking the height of the root would grow it on each measure.
        const contentHeight = contentRect.height
          || (affixStyle.value && fixedHeight)
          || placeholderRect.height

        if (
          placeholderRect.top === 0
          && placeholderRect.left === 0
          && placeholderRect.width === 0
          && placeholderRect.height === 0
        ) {
          return
        }

        const targetRect = getTargetRect(targetNode)
        const fixedTop = getFixedTop(placeholderRect, targetRect, internalOffsetTop.value)
        const fixedBottom = getFixedBottom(placeholderRect, targetRect, props.offsetBottom)
        if (fixedTop !== undefined || fixedBottom !== undefined) {
          // The placeholder has to take exactly the space of the content. Otherwise fixing the
          // content moves the measured root over the threshold again and the state keeps flipping.
          if (!affixStyle.value || !flowSpace) {
            flowSpace = getFlowSpace(fixedNodeRef.value, contentHeight)
          }
          fixedHeight = contentHeight
          const { marginTop, marginBottom, extraHeight } = flowSpace

          newState.affixStyle = {
            position: 'fixed',
            ...(fixedTop !== undefined ? { top: `${fixedTop}px` } : { bottom: `${fixedBottom}px` }),
            width: `${placeholderRect.width}px`,
            height: `${contentHeight}px`,
          }
          newState.placeholderStyle = {
            width: `${placeholderRect.width}px`,
            height: `${contentHeight + extraHeight}px`,
            ...(marginTop ? { marginTop: `${marginTop}px` } : {}),
            ...(marginBottom ? { marginBottom: `${marginBottom}px` } : {}),
          }
        }

        newState.lastAffix = !!newState.affixStyle

        if (lastAffix.value !== newState.lastAffix) {
          emit('change', newState.lastAffix)
        }

        affixStyle.value = newState.affixStyle
        placeholderStyle.value = newState.placeholderStyle
        lastAffix.value = newState.lastAffix
      }
    }

    const prepareMeasure = () => {
      measure()
    }

    const updatePosition = throttleByAnimationFrameFn(() => {
      prepareMeasure()
    })

    const lazyUpdatePosition = throttleByAnimationFrameFn(() => {
      // Check position change before measure to make Safari smooth
      if (affixStyle.value) {
        const targetNode = targetFunc.value()
        if (targetNode && placeholderNodeRef.value) {
          const targetRect = getTargetRect(targetNode)
          const placeholderRect = getTargetRect(placeholderNodeRef.value)
          const fixedTop = getFixedTop(placeholderRect, targetRect, internalOffsetTop.value)
          const fixedBottom = getFixedBottom(placeholderRect, targetRect, props.offsetBottom)

          if (
            (fixedTop !== undefined && affixStyle.value.top === `${fixedTop}px`)
            || (fixedBottom !== undefined && affixStyle.value.bottom === `${fixedBottom}px`)
          ) {
            return
          }
        }
      }

      // Directly call prepare measure since it's already throttled.
      prepareMeasure()
    })

    const addListeners = () => {
      const listenerTarget = targetFunc.value()

      // Detach first so a target that becomes unavailable does not leave stale listeners.
      const previousTarget = prevTarget
      const previousListener = prevListener
      if (previousListener) {
        TRIGGER_EVENTS.forEach((eventName) => {
          previousTarget?.removeEventListener(eventName, previousListener)
        })
        prevTarget = null
        prevListener = null
      }

      if (!listenerTarget) {
        return
      }
      TRIGGER_EVENTS.forEach((eventName) => {
        listenerTarget.addEventListener(eventName, lazyUpdatePosition)
      })
      prevTarget = listenerTarget
      prevListener = lazyUpdatePosition
    }

    const removeListeners = (newTarget = targetFunc.value()) => {
      TRIGGER_EVENTS.forEach((eventName) => {
        newTarget?.removeEventListener(eventName, lazyUpdatePosition)
        if (prevListener) {
          prevTarget?.removeEventListener(eventName, prevListener)
        }
      })
      updatePosition.cancel()
      lazyUpdatePosition.cancel()
    }

    expose({ updatePosition })

    // mount & unmount
    onMounted(() => {
      // [Legacy] Wait for parent component ref has its value.
      // We should use target as directly element instead of function which makes element check hard.
      timer.value = setTimeout(addListeners)
    })

    let unmounted = false
    onBeforeUnmount(() => {
      unmounted = true
      if (timer.value) {
        clearTimeout(timer.value)
        timer.value = null
      }
      removeListeners()
    })

    watch([
      () => props.target,
      resolvedTarget,
      affixStyle,
      lastAffix,
      () => props.offsetTop,
      () => props.offsetBottom,
    ], async (_new, _old, onCleanup) => {
      await nextTick()
      // 等待期间已卸载时不再添加监听，否则这里注册的 cleanup 永远不会执行
      if (unmounted) {
        return
      }
      addListeners()
      // 卸载时 onCleanup 在父组件的渲染 effect 中执行，若在其中读 targetFunc 等
      // computed，父组件会订阅到它而让已卸载的 Affix 无法回收，所以先取成普通值
      const target = prevTarget
      onCleanup(() => removeListeners(target))
    })

    watch([() => props.target, resolvedTarget, () => props.offsetTop, () => props.offsetBottom], async () => {
      await nextTick()
      updatePosition()
    })

    const [hashId, cssVarCls] = useStyle(affixPrefixCls)

    useResizeObserver(placeholderNodeRef, () => {
      updatePosition()
    })

    useResizeObserver(contextRef, () => {
      updatePosition()
    })

    return () => {
      const rawProps = toRaw(props)
      const { rootClass } = rawProps

      const rootCls = classNames(
        rootClass,
        hashId.value,
        affixPrefixCls.value,
        cssVarCls.value,
      )

      const mergedCls = classNames({ [rootCls]: affixStyle.value })
      const children = filterEmpty(slots?.default?.() ?? [])
      const node = children?.[0]
      let childNode: any = null
      if (isVNode(node)) {
        childNode = createVNode(node, {
          ref: (el: any) => {
            const _el = unrefElement(el)
            if (_el) {
              // Text, or the anchor of a component with several roots, cannot be measured or observed
              contextRef.value = _el instanceof Element ? _el as HTMLElement : undefined
            }
          },
        })
      }
      const { className, style, restAttrs } = getAttrStyleAndClass(attrs)
      return (
        <div
          {...restAttrs}
          ref={placeholderNodeRef}
          class={classNames(className, contextClassName.value)}
          style={{ ...contextStyle.value, ...style }}
        >
          {affixStyle.value && <div style={placeholderStyle.value} aria-hidden="true" />}
          <div class={mergedCls} ref={fixedNodeRef} style={affixStyle.value}>
            {childNode}
          </div>
        </div>
      )
    }
  },
  {
    name: 'AAffix',
    inheritAttrs: false,
  },
)

;(Affix as any).install = (app: App) => {
  app.component(Affix.name, Affix)
}

export default Affix
