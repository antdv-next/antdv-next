import type { AggregationColor } from '../color'
import { defineComponent, shallowRef, toRaw, watch } from 'vue'
import Input from '../../input/Input'
import { toHexFormat } from '../color'
import { generateColor } from '../util'

export interface ColorHexInputProps {
  prefixCls: string
  value?: AggregationColor
  onChange?: (value: AggregationColor) => void
}

const hexReg = /(^#[\da-f]{6}$)|(^#[\da-f]{8}$)/i
const isHexString = (hex?: string) => hexReg.test(`#${hex}`)

export default defineComponent<ColorHexInputProps>(
  (props) => {
    const hexValue = shallowRef<string>()

    watch(
      () => props.value,
      (val) => {
        if (val) {
          hexValue.value = toHexFormat(val.toHexString())
        }
      },
      { immediate: true },
    )

    const handleHexChange = (e: Event) => {
      const originValue = (e.target as HTMLInputElement).value
      const formatted = toHexFormat(originValue)
      hexValue.value = formatted

      if (isHexString(toHexFormat(originValue, true))) {
        props.onChange?.(generateColor(originValue))
      }
    }

    return () => {
      const rawProps = toRaw(props)
      return (
        <Input
          class={`${rawProps.prefixCls}-hex-input`}
          value={hexValue.value}
          prefix="#"
          onChange={handleHexChange}
          size="small"
        />
      )
    }
  },
  {
    name: 'ColorHexInput',
    inheritAttrs: false,
  },
)
