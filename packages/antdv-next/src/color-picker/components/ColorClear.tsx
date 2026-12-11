import type { AggregationColor } from '../color'
import { defineComponent, toRaw } from 'vue'
import { getAttrStyleAndClass } from '../../_util/hooks'
import { generateColor } from '../util'

export interface ColorClearProps {
  prefixCls: string
  value?: AggregationColor
  onChange?: (value: AggregationColor) => void
  disabled?: boolean
}

export default defineComponent<ColorClearProps>(
  (props, { attrs }) => {
    const handleClick = () => {
      if (props.disabled || !props.onChange || !props.value || props.value.cleared) {
        return
      }
      const hsba = props.value.toHsb()
      hsba.a = 0
      const genColor = generateColor(hsba)
      genColor.cleared = true
      props.onChange(genColor)
    }

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Enter' || e.key === ' ') {
        e.preventDefault()
        handleClick()
      }
    }

    return () => {
      const rawProps = toRaw(props)
      const { className, style } = getAttrStyleAndClass(attrs)
      return (
        <div
          role="button"
          aria-label="Clear color"
          aria-disabled={rawProps.disabled ? 'true' : undefined}
          tabindex={rawProps.disabled ? -1 : 0}
          class={[
            `${rawProps.prefixCls}-clear`,
            className,
            { [`${rawProps.prefixCls}-clear-disabled`]: rawProps.disabled },
          ]}
          style={style}
          onClick={handleClick}
          onKeydown={handleKeyDown}
        />
      )
    }
  },
  {
    name: 'ColorClear',
    inheritAttrs: false,
  },
)
