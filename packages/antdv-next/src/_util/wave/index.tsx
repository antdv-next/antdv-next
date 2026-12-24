import type { MaybeRefOrGetter, SlotsType, VNode, VNodeChild } from 'vue'
import type { EmitsMap } from '../type.ts'
import type { WaveColorSource, WaveComponent } from './interface'
import { classNames } from '@v-c/util'
import { filterEmpty } from '@v-c/util/dist/props-util'
import { unrefElement } from '@vueuse/core'
import { cloneVNode, computed, defineComponent, isVNode, onBeforeUnmount, onMounted, shallowRef, toRef, toValue, watch } from 'vue'
import { useConfig } from '../../config-provider/context.ts'
import { useConfigField } from '../../config-provider/hooks/useConfigField.ts'
import { useStyleToken } from '../../theme/util/genStyleUtils'
import useStyle from './style'

import useWave from './useWave'

export interface WaveProps extends
  /* @vue-ignore */
  WaveEmitsProps {
  disabled?: boolean
  component?: WaveComponent
  colorSource?: WaveColorSource
}

export type WaveEmits = EmitsMap<Record<never, never>>
export interface WaveEmitsProps {
}

export interface WaveSlots {
  default?: () => any
}

const isBrowser = typeof window !== 'undefined' && typeof document !== 'undefined'

const TRIGGER_TYPE_TO_EVENT_MAP = {
  click: 'click',
  mousedown: 'mousedown',
  mouseup: 'mouseup',
  pointerdown: 'pointerdown',
  pointerup: 'pointerup',
} as const

function isVisible(element: HTMLElement | null) {
  if (!isBrowser) {
    return false
  }
  if (!element) {
    return false
  }
  if (element === document.body) {
    return true
  }
  if (element.offsetWidth || element.offsetHeight || element.getClientRects().length) {
    return true
  }
  const style = getComputedStyle(element)
  return style.display !== 'none' && style.visibility !== 'hidden'
}

export interface UseWaveTriggerOptions {
  component?: MaybeRefOrGetter<WaveComponent | undefined>
  disabled?: MaybeRefOrGetter<boolean | undefined>
  colorSource?: MaybeRefOrGetter<WaveColorSource | undefined>
}

/**
 * The wave behaviour of `Wave` without its component, for components that always have a wave
 * and render the target node themselves.
 *
 * `Wave` takes its target as slot content, so it has to render again whenever the parent does.
 * Returns a permanent function ref for the target node.
 */
export function useWaveTrigger(options: UseWaveTriggerOptions) {
  const configCtx = useConfig()
  const getPrefixCls = useConfigField(configCtx, 'getPrefixCls')
  const waveConfig = useConfigField(configCtx, 'wave')
  const containerRef = shallowRef<HTMLElement | null>(null)

  const prefixCls = computed(() => getPrefixCls.value('wave'))
  // Resolve the token once for both the style hook and the wave effect.
  const tokenResult = useStyleToken()
  const hashId = useStyle(prefixCls, undefined, tokenResult)
  const waveClassName = computed(() => classNames(prefixCls.value, hashId.value))

  const showWave = useWave(
    containerRef,
    waveClassName,
    toRef(() => toValue(options.component)),
    toRef(() => toValue(options.colorSource)),
    tokenResult,
  )

  const handleEvent = (event: Event) => {
    const node = containerRef.value
    if (!node) {
      return
    }

    const target = event.target as HTMLElement
    if (!isVisible(target)) {
      return
    }

    const nodeCls = typeof node.className === 'string' ? node.className : String(node.className)
    if (
      node.getAttribute?.('disabled')
      || (node as HTMLInputElement).disabled
      || (nodeCls.includes('disabled') && !nodeCls.includes('disabled:'))
      || node.getAttribute?.('aria-disabled') === 'true'
      || nodeCls.includes('-leave')
    ) {
      return
    }

    showWave(event as MouseEvent)
  }

  let teardown: (() => void) | null = null

  const attachListener = () => {
    teardown?.()
    teardown = null

    const node = containerRef.value
    // 用字面量 1(Node.ELEMENT_NODE)而非 window.Node:该回调经 watch 异步调度,
    // 可能在环境卸载后(如 vitest 拆掉 jsdom 全局)才执行,触碰 window 会抛
    // "window is not defined" 的 unhandled rejection
    if (!node || node.nodeType !== 1 || toValue(options.disabled)) {
      return
    }

    const triggerType = waveConfig.value?.triggerType
    const eventName = triggerType && triggerType in TRIGGER_TYPE_TO_EVENT_MAP
      ? TRIGGER_TYPE_TO_EVENT_MAP[triggerType]
      : 'click'

    node.addEventListener(eventName, handleEvent, true)
    teardown = () => node.removeEventListener(eventName, handleEvent, true)
  }

  onMounted(attachListener)
  watch(
    [containerRef, () => toValue(options.disabled), () => waveConfig.value?.triggerType],
    attachListener,
  )
  onBeforeUnmount(() => {
    teardown?.()
    teardown = null
  })
  return (el: any) => {
    const node = unrefElement(el) as HTMLElement | null | undefined
    if (node) {
      containerRef.value = node
    }
  }
}

export default defineComponent<WaveProps, WaveEmits, string, SlotsType<WaveSlots>>(
  (props, { slots }) => {
    const waveRef = useWaveTrigger({
      component: () => props.component,
      disabled: () => props.disabled,
      colorSource: () => props.colorSource,
    })
    const mergedRef = (el: any, node: any) => {
      const _el = unrefElement(el)
      waveRef(_el)
      if (node.ref) {
        if (typeof node.ref === 'function') {
          node.ref(_el)
        }
        else if (typeof node.ref === 'object' && 'value' in node.ref?.r) {
          node.ref.r.value = _el
        }
      }
    }

    return () => {
      const children = filterEmpty(slots.default?.() ?? [])
      if (children.length !== 1) {
        return children as unknown as VNodeChild
      }

      const child = children[0]
      if (!isVNode(child)) {
        return child
      }

      return cloneVNode(child as VNode, { ref: el => mergedRef(el, child) })
    }
  },
)
