import type { ButtonProps } from '../button'
import { defineComponent, toRaw } from 'vue'
import Button from '../button'

const PickerButton = defineComponent<ButtonProps>(
  (props, { slots }) => {
    return () => {
      const rawProps = toRaw(props)
      const { size = 'small', type = 'primary', ...restProps } = rawProps
      return (
        <Button size={size} type={type} {...restProps}>
          {slots.default?.()}
        </Button>
      )
    }
  },
  {
    name: 'APickerButton',
  },
)

export default PickerButton
