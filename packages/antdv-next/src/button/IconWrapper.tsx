import { defineComponent, toRaw } from 'vue'

export interface IconWrapperProps {
  prefixCls: string
}

const IconWrapper = defineComponent<IconWrapperProps>(
  (props, { slots }) => {
    return () => {
      const rawProps = toRaw(props)
      const { prefixCls } = rawProps
      const iconWrapperCls = `${prefixCls}-icon`
      return (
        <span class={[iconWrapperCls]}>
          {slots?.default?.()}
        </span>
      )
    }
  },
  {
    name: 'IconWrapper',
  },
)

export default IconWrapper
