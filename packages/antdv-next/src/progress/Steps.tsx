import type { SlotsType } from 'vue'
import type { EmptyEmit } from '../_util/type.ts'
import type { ProgressProps, ProgressSemanticClassNames, ProgressSemanticStyles } from './progress'
import { clsx } from '@v-c/util'
import { defineComponent, toRaw } from 'vue'
import { getSize } from './utils.ts'

export interface ProgressStepsProps extends Omit<ProgressProps, 'classes' | 'styles'> {
  steps: number
  strokeColor?: string | string[]
  railColor?: string
  /** @deprecated Please use `railColor` instead */
  trailColor?: string
  classes: ProgressSemanticClassNames
  styles: ProgressSemanticStyles
}

export interface ProgressStepsSlots {
  default?: () => any
}

const Steps = defineComponent<
  ProgressStepsProps,
  EmptyEmit,
  string,
  SlotsType<ProgressStepsSlots>
>(
  (props, { slots }) => {
    return () => {
      const rawProps = toRaw(props)
      const {
        classes,
        styles,
        size,
        steps,
        rounding = Math.round,
        percent = 0,
        strokeWidth = 8,
        strokeColor,
        railColor,
        trailColor,
        prefixCls,
      } = rawProps

      // For integer percentages, multiply before dividing to avoid `percent / 100` precision loss
      // (e.g. 50 * (29 / 100) = 14.499... rounds to 14 instead of 15). For non-integer percentages,
      // keep the original order to preserve existing rounding behaviour.
      const current = Number.isInteger(percent)
        ? rounding((steps * percent) / 100)
        : rounding(steps * (percent / 100))
      const stepWidth = size === 'small' ? 2 : 14
      const mergedSize = size ?? [stepWidth, strokeWidth]
      const [width, height] = getSize(mergedSize, 'step', { steps, strokeWidth })
      const unitWidth = width / steps

      const mergedRailColor = railColor ?? trailColor

      const styledSteps = Array.from<any>({ length: steps }).map((_, index) => {
        const color = Array.isArray(strokeColor) ? strokeColor[index] : strokeColor
        return (
          <div
            key={index}
            class={clsx(
              `${prefixCls}-steps-item`,
              {
                [`${prefixCls}-steps-item-active`]: index <= current - 1,
              },
              classes.track,
            )}
            style={{
              backgroundColor: index <= current - 1 ? color : mergedRailColor,
              width: `${unitWidth}px`,
              height: `${height}px`,
              ...styles.track,
            }}
          />
        )
      })

      return (
        <div class={clsx(`${prefixCls}-steps-body`, classes.body)} style={styles.body}>
          {styledSteps}
          {slots.default?.()}
        </div>
      )
    }
  },
  {
    name: 'ProgressSteps',
    inheritAttrs: false,
  },
)

export default Steps
