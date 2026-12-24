import type { RateProps as VcRateProps } from '@v-c/rate'
import type { App, CSSProperties } from 'vue'
import type { EmitsMap } from '../_util/type.ts'
import type { SizeType } from '../config-provider/SizeContext.tsx'
import type { TooltipProps } from '../tooltip'
import { StarFilled } from '@antdv-next/icons'
import VcRate from '@v-c/rate'
import { clsx } from '@v-c/util'
import pickDefined from '@v-c/util/dist/pickDefined'
import { defineComponent, shallowRef, toRaw } from 'vue'
import { getAttrStyleAndClass, useStableObject } from '../_util/hooks'
import { useComponentBaseConfig } from '../config-provider/context.ts'
import { useDisabledContext } from '../config-provider/DisabledContext.tsx'
import { useSize } from '../config-provider/hooks/useSize.ts'
import Tooltip from '../tooltip'

import useStyle from './style'

function isTooltipProps(item: TooltipProps | string): item is TooltipProps {
  return typeof item === 'object' && item !== null
}

const defaults = {
  character: <StarFilled />,
} as any
export interface RateProps extends Omit<
  VcRateProps,
'onChange' | 'onHoverChange' | 'onFocus' | 'onBlur' | 'onKeyDown' | 'onMouseLeave' | 'onUpdate:value' | 'direction'
>,
  /* @vue-ignore */
  RateEmitsProps {
  rootClass?: string
  size?: SizeType
  tooltips?: (TooltipProps | string)[]
}

export interface RateRef {
  focus: () => void
  blur: () => void
}

export type RateEmits = EmitsMap<{
  'update:value': (value: number) => void
  'change': (value: number) => void
  'hoverChange': (value: number) => void
  'focus': () => void
  'blur': () => void
  'keydown': (e: KeyboardEvent) => void
  'mouseleave': (e: FocusEvent) => void
}>
export interface RateEmitsProps {
  'onUpdate:value'?: RateEmits['update:value']
  onChange?: RateEmits['change']
  onHoverChange?: RateEmits['hoverChange']
  onFocus?: RateEmits['focus']
  onBlur?: RateEmits['blur']
  onKeydown?: RateEmits['keydown']
  onMouseleave?: RateEmits['mouseleave']
}

const omitKeys = ['disabled', 'rootClass', 'characterRender', 'size'] as const

const Rate = defineComponent<
  RateProps,
  RateEmits,
  string
>(
  (props = defaults, { attrs, emit, expose }) => {
    const rateRef = shallowRef()
    const characterRender: VcRateProps['characterRender'] = (node, { index }) => {
      const { tooltips } = props
      if (!tooltips) {
        return node
      }

      const tooltipsItem = tooltips[index as number]!

      if (isTooltipProps(tooltipsItem)) {
        return <Tooltip {...tooltipsItem}>{node}</Tooltip>
      }
      return <Tooltip title={tooltipsItem as string}>{node}</Tooltip>
    }
    const {
      prefixCls: ratePrefixCls,
      direction,
      class: contextClassName,
      style: contextStyle,
    } = useComponentBaseConfig('rate', props)

    // Style
    const [hashId, cssVarCls] = useStyle(ratePrefixCls)

    const disabled = useDisabledContext()
    const mergedSize = useSize(ctx => props.size ?? ctx)
    const exposed: RateRef = {
      focus: () => {
        rateRef.value?.focus?.()
      },
      blur: () => {
        rateRef.value?.blur?.()
      },
    }
    expose(exposed)
    // Created once: new functions and a new `style` on every render make the inner component render again.
    const vcHandlers: Partial<VcRateProps> = {
      onFocus: () => emit('focus'),
      onBlur: () => emit('blur'),
      onChange: (...args) => {
        emit('change', ...args)
        emit('update:value', ...args)
      },
      onKeyDown: e => emit('keydown', e),
      onMouseLeave: e => emit('mouseleave', e),
      onHoverChange: (...args) => emit('hoverChange', ...args),
    }
    const getStableStyle = useStableObject<CSSProperties>()
    return () => {
      const rawProps = toRaw(props)
      const { disabled: customDisabled, rootClass } = rawProps
      const mergedDisabled = customDisabled ?? disabled.value
      const { className, style, restAttrs } = getAttrStyleAndClass(attrs)
      return (
        <VcRate
          {...{
            ...restAttrs,
            ...pickDefined(rawProps, omitKeys),
            ...vcHandlers,
            ref: rateRef,
            disabled: mergedDisabled,
            characterRender,
            class: clsx(
              {
                [`${ratePrefixCls.value}-large`]: mergedSize.value === 'large',
                [`${ratePrefixCls.value}-small`]: mergedSize.value === 'small',
              },
              className,
              rootClass,
              hashId.value,
              cssVarCls.value,
              contextClassName.value,
            ),
            style: getStableStyle({ ...contextStyle.value, ...style }),
            prefixCls: ratePrefixCls.value,
            direction: direction.value,
          } as any}
        />
      )
    }
  },
  {
    name: 'ARate',
    inheritAttrs: false,
  },
)
;(Rate as any).install = (app: App) => {
  app.component(Rate.name, Rate)
}

export default Rate
