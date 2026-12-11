import type { LiteralUnion } from '@v-c/util/dist/type'
import type { CSSProperties, SlotsType } from 'vue'
import type { PresetColorType } from '../_util/colors.ts'
import type { SemanticClassNamesType, SemanticStylesType } from '../_util/hooks'
import type { EmptyEmit, VueNode } from '../_util/type.ts'
import type { ComponentBaseProps } from '../config-provider/context.ts'
import { clsx } from '@v-c/util'
import { computed, defineComponent, shallowRef, toRaw } from 'vue'
import { isPresetColor } from '../_util/colors.ts'
import { getAttrStyleAndClass, useMergeSemantic, useSemanticRootStyle, useToArr, useToProps } from '../_util/hooks'
import { getSlotPropsFnRun, toPropsRefs } from '../_util/tools.ts'
import { useComponentBaseConfig } from '../config-provider/context.ts'
import useStyle from './style/ribbon.ts'

type RibbonPlacement = 'start' | 'end'

export type RibbonSemanticName = keyof RibbonSemanticClassNames & keyof RibbonSemanticStyles

export interface RibbonSemanticClassNames {
  root?: string
  content?: string
  indicator?: string
}

export interface RibbonSemanticStyles {
  root?: CSSProperties
  content?: CSSProperties
  indicator?: CSSProperties
}

export type RibbonClassNamesType = SemanticClassNamesType<RibbonProps, RibbonSemanticClassNames>

export type RibbonStylesType = SemanticStylesType<RibbonProps, RibbonSemanticStyles>

export interface RibbonProps extends ComponentBaseProps {
  text?: VueNode
  color?: LiteralUnion<PresetColorType>
  placement?: RibbonPlacement
  classes?: RibbonClassNamesType
  styles?: RibbonStylesType
}

export interface RibbonRef {
  nativeElement: HTMLDivElement
}

export interface RibbonSlots {
  default?: () => any
  text?: () => any
}

const defaults = {
  placement: 'end',
} as any

export default defineComponent<
  RibbonProps,
  EmptyEmit,
  string,
  SlotsType<RibbonSlots>
>(
  (props = defaults, { slots, attrs, expose }) => {
    const {
      styles,
      classes: ribbonClassNames,
    } = toPropsRefs(props, 'classes', 'styles')
    const {
      prefixCls,
      class: contextClassName,
      style: contextStyle,
      direction,
      classes: contextClassNames,
      styles: contextStyles,
    } = useComponentBaseConfig('ribbon', props)
    const wrapperCls = computed(() => `${prefixCls.value}-wrapper`)
    const [hashId, cssVarCls] = useStyle(prefixCls, wrapperCls)

    // =========== Merged Props for Semantic ===========
    const mergedProps = computed(() => {
      return props
    })

    // The legacy inline `style` of Ribbon targets the indicator node, not the root.
    const contextIndicatorStyle = useSemanticRootStyle(contextStyle, 'indicator')
    const indicatorStyle = useSemanticRootStyle(
      computed(() => (attrs as any).style as CSSProperties | undefined),
      'indicator',
    )

    const [mergedClassNames, mergedStyles] = useMergeSemantic<
      RibbonClassNamesType,
      RibbonStylesType,
      RibbonProps
    >(
      useToArr(contextClassNames, ribbonClassNames),
      useToArr(contextStyles, contextIndicatorStyle as any, styles, indicatorStyle as any),
      useToProps(mergedProps),
    )

    const nativeElementRef = shallowRef<HTMLDivElement>()
    expose({
      nativeElement: nativeElementRef,
    })

    return () => {
      const rawProps = toRaw(props)
      const { placement = 'end', color } = rawProps
      const { className, restAttrs } = getAttrStyleAndClass(attrs)
      const colorInPreset = isPresetColor(rawProps.color, false)

      const ribbonCls = clsx(
        prefixCls.value,
        `${prefixCls.value}-placement-${placement}`,
        {
          [`${prefixCls.value}-rtl`]: direction.value === 'rtl',
          [`${prefixCls.value}-color-${color}`]: colorInPreset,
        },
        className,
        contextClassName.value,
        mergedClassNames.value.indicator,
      )

      const colorStyle: CSSProperties = {}
      const cornerColorStyle: CSSProperties = {}
      if (rawProps.color && !colorInPreset) {
        colorStyle.background = rawProps.color
        cornerColorStyle.color = rawProps.color
      }

      const textNodes = getSlotPropsFnRun(slots, rawProps, 'text')
      const children = slots.default?.()

      return (
        <div
          ref={nativeElementRef}
          class={clsx(wrapperCls.value, rawProps.rootClass, hashId.value, cssVarCls.value, mergedClassNames.value?.root)}
          style={mergedStyles.value?.root}
        >
          {children}
          <div
            {...restAttrs}
            class={clsx(ribbonCls, hashId.value)}
            style={[colorStyle, mergedStyles.value?.indicator]}
          >
            <span
              class={clsx(`${prefixCls.value}-content`, mergedClassNames.value.content)}
              style={mergedStyles.value?.content}
            >
              {Array.isArray(textNodes) ? textNodes : textNodes ?? rawProps.text}
            </span>
            <div class={`${prefixCls.value}-corner`} style={cornerColorStyle} />
          </div>
        </div>
      )
    }
  },
  {
    name: 'ABadgeRibbon',
    inheritAttrs: false,
  },
)
