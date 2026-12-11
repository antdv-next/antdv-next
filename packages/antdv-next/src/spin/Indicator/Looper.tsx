import { classNames } from '@v-c/util'
import { defineComponent, toRaw } from 'vue'
import Progress from './Progress'

export interface IndicatorProps {
  prefixCls: string
  percent?: number
}

export const Looper = defineComponent<IndicatorProps>(
  (props, { attrs }) => {
    return () => {
      const rawProps = toRaw(props)
      const { prefixCls, percent = 0 } = rawProps
      const dotClassName = `${prefixCls}-dot`
      const holderClassName = `${dotClassName}-holder`
      const hideClassName = `${holderClassName}-hidden`
      // ===================== Render =====================
      return (
        <>
          <span {...attrs} class={classNames(holderClassName, percent > 0 && hideClassName)}>
            <span class={classNames(dotClassName, `${prefixCls}-dot-spin`)}>
              {[1, 2, 3, 4].map(i => (
                <i class={`${prefixCls}-dot-item`} key={i} />
              ))}
            </span>
          </span>
          <Progress prefixCls={prefixCls} percent={percent} />
        </>
      )
    }
  },
  {
    inheritAttrs: false,
  },
)
