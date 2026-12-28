// https://github.com/ant-design/ant-design/issues/14324
import type { LiteralUnion } from '@v-c/util/dist/type'
import type { App, CSSProperties } from 'vue'
import { classNames } from '@v-c/util'
import { computed, defineComponent, toRaw } from 'vue'
import { getAttrStyleAndClass } from '../_util/hooks'
import { isNumber } from '../_util/is'
import { responsiveArrayReversed } from '../_util/responsiveObserver'
import { useConfig } from '../config-provider/context.ts'
import { useConfigField } from '../config-provider/hooks/useConfigField.ts'
import { genCssVar } from '../theme/util/genStyleUtils.ts'
import { useRowContext } from './RowContext.ts'
import { useColStyle } from './style'

type ColSpanType = number | string

type FlexType = number | LiteralUnion<'none' | 'auto'>

export interface ColSize {
  flex?: FlexType
  span?: ColSpanType
  order?: ColSpanType
  offset?: ColSpanType
  push?: ColSpanType
  pull?: ColSpanType
}

export interface ColProps {
  flex?: FlexType
  span?: ColSpanType
  order?: ColSpanType
  offset?: ColSpanType
  push?: ColSpanType
  pull?: ColSpanType
  prefixCls?: string
  xs?: ColSpanType | ColSize
  sm?: ColSpanType | ColSize
  md?: ColSpanType | ColSize
  lg?: ColSpanType | ColSize
  xl?: ColSpanType | ColSize
  xxl?: ColSpanType | ColSize
  xxxl?: ColSpanType | ColSize
}

function parseFlex(flex: FlexType): string {
  if (isNumber(flex)) {
    return `${flex} ${flex} auto`
  }

  if (/^\d+(\.\d+)?(px|em|rem|%)$/.test(flex)) {
    return `0 0 ${flex}`
  }

  return flex
}

const Col = defineComponent<ColProps>(
  (props, { slots, attrs }) => {
    const configCtx = useConfig()
    const getPrefixCls = useConfigField(configCtx, 'getPrefixCls')
    const direction = useConfigField(configCtx, 'direction')
    const { gutter, wrap } = useRowContext()

    const prefixCls = computed(() => getPrefixCls.value?.('col', props.prefixCls))
    const rootPrefixCls = computed(() => getPrefixCls.value?.())
    const varName = computed(() => genCssVar(rootPrefixCls.value, 'col')[0])

    const [hashId, cssVarCls] = useColStyle(prefixCls)

    return () => {
      const rawProps = toRaw(props)
      const { span, order, offset, push, pull, flex } = rawProps
      const { className, style, restAttrs } = getAttrStyleAndClass(attrs)

      // ===================== Size ======================
      const sizeStyle: Record<string, string> = {}

      const sizeClassObj: Record<string, boolean> = {}
      responsiveArrayReversed.forEach((size) => {
        const propSize = rawProps[size]
        const sizeProps: ColSize | null | undefined = typeof propSize === 'number' ? { span: propSize } : (propSize as ColSize)
        // Most columns set few sizes or none at all
        const hasSize = !!sizeProps && typeof sizeProps === 'object'
        const sizePrefixCls = `${prefixCls.value}-${size}`

        if (hasSize) {
          if (sizeProps.span !== undefined) {
            sizeClassObj[`${sizePrefixCls}-${sizeProps.span}`] = true
          }
          (['order', 'offset', 'push', 'pull'] as const).forEach((key) => {
            if (sizeProps[key] || sizeProps[key] === 0) {
              sizeClassObj[`${sizePrefixCls}-${key}-${sizeProps[key]}`] = true
            }
          })
        }

        if (direction.value === 'rtl') {
          sizeClassObj[`${prefixCls.value}-rtl`] = true
        }

        // Responsive flex layout
        if (hasSize && (sizeProps.flex || sizeProps.flex === 0)) {
          sizeClassObj[`${sizePrefixCls}-flex`] = true
          sizeStyle[varName.value(`${size}-flex`)] = parseFlex(sizeProps.flex)
        }
      })

      // ==================== Normal =====================
      const classes = classNames(
        prefixCls.value,
        {
          [`${prefixCls.value}-${span}`]: span !== undefined,
          [`${prefixCls.value}-order-${order}`]: order,
          [`${prefixCls.value}-offset-${offset}`]: offset,
          [`${prefixCls.value}-push-${push}`]: push,
          [`${prefixCls.value}-pull-${pull}`]: pull,
        },
        sizeClassObj,
        hashId.value,
        cssVarCls.value,
        className,
      )
      const mergedStyle: CSSProperties = {}

      // Horizontal gutter use padding
      const [gutterH] = gutter?.value ?? []
      if (gutterH) {
        const horizontalGutter = isNumber(gutterH)
          ? `${gutterH / 2}px`
          : `calc(${gutterH} / 2)`
        mergedStyle.paddingLeft = horizontalGutter
        mergedStyle.paddingRight = horizontalGutter
      }
      if (flex || flex === 0) {
        mergedStyle.flex = parseFlex(flex)
        // Hack for Firefox to avoid size issue
        // https://github.com/ant-design/ant-design/pull/20023#issuecomment-564389553
        if (wrap?.value === false && !mergedStyle.minWidth) {
          mergedStyle.minWidth = 0
        }
      }

      // ==================== Render =====================

      return (
        <div
          {...restAttrs}
          class={classes}
          style={[mergedStyle, style, sizeStyle]}
        >
          {slots.default?.()}
        </div>
      )
    }
  },
  {
    name: 'ACol',
    inheritAttrs: false,
  },
)
;(Col as any).install = (app: App) => {
  app.component(Col.name, Col)
}
export default Col
