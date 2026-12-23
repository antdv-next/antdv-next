import type { App, CSSProperties, Ref } from 'vue'
import type { Breakpoint, ScreenMap } from '../_util/responsiveObserver.ts'
import { classNames } from '@v-c/util'
import { computed, defineComponent, toRaw } from 'vue'
import { getAttrStyleAndClass } from '../_util/hooks'
import { isNumber, isPlainObject } from '../_util/is'
import { responsiveArray } from '../_util/responsiveObserver.ts'
import { useConfig } from '../config-provider/context.ts'
import { useConfigField } from '../config-provider/hooks/useConfigField.ts'
import { useBreakpoint } from './hooks/useBreakpoint.tsx'
import useGutter from './hooks/useGutter.ts'
import { useRowContextProvider } from './RowContext.ts'
import { useRowStyle } from './style'

const _RowAligns = ['top', 'middle', 'bottom', 'stretch'] as const
const _RowJustify = [
  'start',
  'end',
  'center',
  'space-around',
  'space-between',
  'space-evenly',
] as const

type ResponsiveLike<T> = {
  [key in Breakpoint]?: T;
}

export type Gutter = number | string | undefined | Partial<Record<Breakpoint, number>>

type ResponsiveAligns = ResponsiveLike<(typeof _RowAligns)[number]>
type ResponsiveJustify = ResponsiveLike<(typeof _RowJustify)[number]>
export interface RowProps {
  gutter?: Gutter | [Gutter, Gutter]
  align?: (typeof _RowAligns)[number] | ResponsiveAligns
  justify?: (typeof _RowJustify)[number] | ResponsiveJustify
  prefixCls?: string
  wrap?: boolean
}

function useMergedPropByScreen(
  oriProp: Ref<RowProps['align'] | RowProps['justify']>,
  screen: Ref<ScreenMap | null>,
) {
  return computed(() => {
    const value = oriProp.value
    if (typeof value === 'string') {
      return value
    }

    if (typeof value === 'object') {
      for (let i = 0; i < responsiveArray.length; i++) {
        const breakpoint: Breakpoint = responsiveArray[i]!
        if (!screen.value || !screen.value[breakpoint]) {
          continue
        }
        const curVal = value[breakpoint]
        if (curVal !== undefined) {
          return curVal
        }
      }
    }

    return ''
  })
}
const defaults = {
  gutter: 0,
} as any

const Row = defineComponent<RowProps>(
  (props = defaults, { attrs, slots }) => {
    const configCtx = useConfig()
    const getPrefixCls = useConfigField(configCtx, 'getPrefixCls')
    const direction = useConfigField(configCtx, 'direction')
    const needsBreakpoints = computed(() => {
      const { align, justify, gutter } = props
      return isPlainObject(align)
        || isPlainObject(justify)
        || (Array.isArray(gutter) ? gutter.some(isPlainObject) : isPlainObject(gutter))
    })
    const screens = useBreakpoint(true, null, needsBreakpoints)

    const mergedAlign = useMergedPropByScreen(computed(() => props.align), screens)
    const mergedJustify = useMergedPropByScreen(computed(() => props.justify), screens)
    const prefixCls = computed(() => getPrefixCls.value?.('row', props.prefixCls))
    const [hashId, cssVarCls] = useRowStyle(prefixCls)

    const gutters = useGutter(computed(() => props.gutter), screens)

    useRowContextProvider({
      gutter: gutters,
      wrap: computed(() => props.wrap),
    })

    return () => {
      const rawProps = toRaw(props)
      const { wrap } = rawProps
      const { className, style, restAttrs } = getAttrStyleAndClass(attrs)
      const classes = classNames(
        prefixCls.value,
        {
          [`${prefixCls.value}-no-wrap`]: wrap === false,
          [`${prefixCls.value}-${mergedJustify.value}`]: mergedJustify.value,
          [`${prefixCls.value}-${mergedAlign.value}`]: mergedAlign.value,
          [`${prefixCls.value}-rtl`]: direction.value === 'rtl',
        },
        hashId.value,
        cssVarCls.value,
        className,
      )

      // Add gutter related style
      const rowStyle: CSSProperties = {}
      // "gutters" is a new array in each rendering phase, it'll make 'React.useMemo' effectless.
      // So we deconstruct "gutters" variable here.
      const [gutterH, gutterV] = gutters.value
      if (gutterH) {
        const horizontalGutter = isNumber(gutterH)
          ? `${gutterH / -2}px`
          : `calc(${gutterH} / -2)`
        rowStyle.marginLeft = horizontalGutter
        rowStyle.marginRight = horizontalGutter
      }
      if (gutterV) {
        rowStyle.rowGap = isNumber(gutterV) ? `${gutterV}px` : gutterV
      }

      return (
        <div {...restAttrs} class={classes} style={[rowStyle, style]}>
          {slots?.default?.()}
        </div>
      )
    }
  },
  {
    name: 'ARow',
    inheritAttrs: false,
  },
)
;(Row as any).install = (app: App) => {
  app.component(Row.name, Row)
}

export default Row
