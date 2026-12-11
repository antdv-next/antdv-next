import { classNames } from '@v-c/util'
import { omit } from 'es-toolkit'
import { defineComponent, toRaw } from 'vue'

export interface SkeletonTitleProps {
  prefixCls?: string
  rootClass?: string
  width?: number | string
}

const Title = defineComponent<SkeletonTitleProps>(
  (props, { attrs }) => {
    return () => {
      const rawProps = toRaw(props)
      const { prefixCls, rootClass, width } = rawProps
      return (
        <h3
          class={classNames(prefixCls, rootClass, (attrs as any)?.class)}
          style={[{ width }, (attrs as any)?.style]}
          {...omit(attrs, ['class', 'style'])}
        />
      )
    }
  },
  {
    name: 'ASkeletonTitle',
    inheritAttrs: false,
  },
)

export default Title
