import { clsx } from '@v-c/util'
import { defineComponent, toRaw } from 'vue'
import { validProgress } from '../progress/utils'
import { genCssVar } from '../theme/util/genStyleUtils'

export interface ProgressIconProps {
  prefixCls: string
  rootPrefixCls: string
  percent: number
}

const ProgressIcon = defineComponent<ProgressIconProps>(
  (props, { slots }) => {
    return () => {
      const rawProps = toRaw(props)
      const { prefixCls, rootPrefixCls } = rawProps
      const percent = validProgress(rawProps.percent)

      const progressCls = `${prefixCls}-item-progress-icon`
      const circleCls = `${progressCls}-circle`

      const [, varRef] = genCssVar(rootPrefixCls, 'cmp-steps')
      const dashArray = `calc(${varRef('progress-radius')} * 2 * ${(Math.PI * percent) / 100}) 9999`

      return (
        <>
          <svg
            class={`${progressCls}-svg`}
            viewBox="0 0 100 100"
            width="100%"
            height="100%"
            xmlns="http://www.w3.org/2000/svg"
            role="progressbar"
            aria-valuemax={100}
            aria-valuemin={0}
            aria-valuenow={percent}
          >
            <circle class={clsx(circleCls, `${circleCls}-rail`)} />
            <circle
              class={clsx(circleCls, `${circleCls}-ptg`)}
              stroke-dasharray={dashArray}
              transform="rotate(-90 50 50)"
            />
          </svg>
          {slots?.default?.()}
        </>
      )
    }
  },
  {
    name: 'ProgressIcon',
  },
)

export default ProgressIcon
