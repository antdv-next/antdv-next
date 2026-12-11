import type { CSSProperties } from 'vue'
import type { ComponentBaseProps } from '../config-provider/context.ts'
import type { SizeType } from '../config-provider/SizeContext'
import { classNames } from '@v-c/util'
import { defineComponent, toRaw } from 'vue'
import { getAttrStyleAndClass } from '../_util/hooks/useMergeSemantic'
import { devUseWarning, isDev } from '../_util/warning.ts'

export interface ElementSemanticClassNames {
  root?: string
  content?: string
}

export interface ElementSemanticStyles {
  root?: CSSProperties
  content?: CSSProperties
}

export interface SkeletonElementProps extends ComponentBaseProps {
  /**
   * Note: `default` is deprecated and will be removed in v7, please use `medium` instead.
   */
  size?: SizeType | number | 'default'
  shape?: 'circle' | 'square' | 'round' | 'default'
  active?: boolean
  classes?: ElementSemanticClassNames
  styles?: ElementSemanticStyles
}

const Element = defineComponent<SkeletonElementProps>(
  (props, { attrs }) => {
    if (isDev) {
      const warning = devUseWarning('Skeleton')
      warning.deprecated(props.size !== 'default', 'size="default"', 'size="medium"')
    }

    return () => {
      const rawProps = toRaw(props)
      const { prefixCls, size, shape, classes, styles } = rawProps
      const { className, style } = getAttrStyleAndClass(attrs)
      const sizeCls = classNames({
        [`${prefixCls}-lg`]: size === 'large',
        [`${prefixCls}-sm`]: size === 'small',
      })

      const shapeCls = classNames({
        [`${prefixCls}-circle`]: shape === 'circle',
        [`${prefixCls}-square`]: shape === 'square',
        [`${prefixCls}-round`]: shape === 'round',
      })
      const sizeStyle = typeof size === 'number'
        ? {
            width: `${size}px`,
            height: `${size}px`,
            lineHeight: `${size}px`,
          }
        : {}
      return (
        <span
          class={classNames(prefixCls, sizeCls, shapeCls, classes?.root, classes?.content, className)}
          style={[sizeStyle, styles?.root, styles?.content, style]}
        />
      )
    }
  },
  { inheritAttrs: false },
)

export default Element
