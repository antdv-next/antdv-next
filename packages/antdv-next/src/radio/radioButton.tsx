import type { SlotsType } from 'vue'
import type { AbstractCheckboxProps, CheckboxEmits, CheckboxSlots } from '../checkbox/Checkbox'
import type { RadioRef } from './interface'
import { computed, defineComponent, ref, shallowRef, toRaw } from 'vue'
import { useComponentBaseConfig } from '../config-provider/context'
import { useRadioOptionTypeContextProvider } from './context'

import Radio from './radio'

export type RadioButtonProps = AbstractCheckboxProps

export interface RadioButtonEmitsProps {
  onChange?: CheckboxEmits['change']
  'onUpdate:checked'?: CheckboxEmits['update:checked']
  'onUpdate:value'?: CheckboxEmits['update:value']
  onMouseenter?: CheckboxEmits['mouseenter']
  onMouseleave?: CheckboxEmits['mouseleave']
  onKeypress?: CheckboxEmits['keypress']
  onKeydown?: CheckboxEmits['keydown']
  onFocus?: CheckboxEmits['focus']
  onBlur?: CheckboxEmits['blur']
  onClick?: CheckboxEmits['click']
}

export interface InternalRadioButtonProps extends RadioButtonProps,
  /* @vue-ignore */
  RadioButtonEmitsProps {}

const RadioButton = defineComponent<
  InternalRadioButtonProps,
  CheckboxEmits,
  string,
  SlotsType<CheckboxSlots>
>(
  (props, { slots, attrs, emit, expose }) => {
    const { prefixCls } = useComponentBaseConfig('radio', props)
    useRadioOptionTypeContextProvider(ref('button'))
    const radioRef = shallowRef<RadioRef>()
    expose({
      focus: () => radioRef.value?.focus?.(),
      blur: () => radioRef.value?.blur?.(),
      input: computed(() => radioRef.value?.input ?? null),
    })
    // Declared emits are not part of `attrs`, so each of them has to be forwarded here.
    const listeners: Required<RadioButtonEmitsProps> = {
      'onChange': e => emit('change', e),
      'onUpdate:checked': checked => emit('update:checked', checked),
      'onUpdate:value': value => emit('update:value', value),
      'onMouseenter': e => emit('mouseenter', e),
      'onMouseleave': e => emit('mouseleave', e),
      'onKeypress': e => emit('keypress', e),
      'onKeydown': e => emit('keydown', e),
      'onFocus': e => emit('focus', e),
      'onBlur': e => emit('blur', e),
      'onClick': e => emit('click', e),
    }
    return () => {
      const rawProps = toRaw(props)
      return (
        <Radio
          ref={radioRef}
          prefixCls={prefixCls.value}
          {...attrs}
          {...rawProps}
          {...listeners}
          v-slots={slots}
        />
      )
    }
  },
  {
    name: 'ARadioButton',
    inheritAttrs: false,
  },
)

export default RadioButton
