import type { App, CSSProperties, SlotsType } from 'vue'
import type { EmptyEmit } from '../_util/type.ts'
import type { FlexProps } from './interface.ts'
import { classNames } from '@v-c/util'
import { omit } from 'es-toolkit'
import { computed, createVNode, defineComponent, toRaw } from 'vue'
import { isPresetSize } from '../_util/gapSize'
import { useConfig } from '../config-provider/context'
import { useConfigField } from '../config-provider/hooks/useConfigField'
import useStyle from './style'
import createFlexClassNames from './utils'

const defaultFlexProps = {
  vertical: undefined,
}

export interface FlexSlots {
  default: () => any
}
const Flex = defineComponent<FlexProps, EmptyEmit, string, SlotsType<FlexSlots>>(
  (props = defaultFlexProps, { slots, attrs }) => {
    const configCtx = useConfig()
    const getPrefixCls = useConfigField(configCtx, 'getPrefixCls')
    const direction = useConfigField(configCtx, 'direction')
    const contextFlex = useConfigField(configCtx, 'flex')
    const prefixCls = computed(() => getPrefixCls.value('flex', props.prefixCls))
    const [hashId, cssVarCls] = useStyle(prefixCls)

    return () => {
      const rawProps = toRaw(props)
      const {
        rootClass,
        flex,
        gap,
        vertical,
        component = 'div',
      } = rawProps
      const ctxFlex = contextFlex.value
      const mergedVertical = vertical ?? ctxFlex?.vertical

      const mergedCls = classNames(
        rootClass,
        ctxFlex?.class,
        prefixCls.value,
        hashId.value,
        cssVarCls.value,
        createFlexClassNames(prefixCls.value, { ...rawProps, vertical: mergedVertical }),
        {
          [`${prefixCls.value}-rtl`]: direction.value === 'rtl',
          [`${prefixCls.value}-gap-${gap}`]: isPresetSize(gap),
          [`${prefixCls.value}-vertical`]: mergedVertical,
        },
      )
      const mergedStyle: CSSProperties = { ...ctxFlex?.style }
      if (flex) {
        mergedStyle.flex = flex
      }
      if (gap && !isPresetSize(gap)) {
        // 判断是否为数字
        mergedStyle.gap = /\d/.test(`${gap}`) ? `${gap}px` : gap
      }

      return createVNode(
        component,
        {
          class: [mergedCls, attrs.class],
          style: [mergedStyle, attrs.style],
          ...omit(attrs, ['class', 'style']),
        },
        {
          default: slots.default,
        },
      )
    }
  },
  {
    inheritAttrs: false,
    name: 'AFlex',
  },
)

;(Flex as any).install = (app: App) => {
  app.component(Flex.name, Flex)
}

export default Flex

export type { FlexProps }
