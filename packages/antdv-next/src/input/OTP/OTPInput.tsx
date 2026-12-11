import type { SlotsType } from 'vue'
import type { EmptyEmit } from '../../_util/type.ts'
import type { InputEmits, InputProps, InputRef } from '../Input'
import { clsx } from '@v-c/util'
import raf from '@v-c/util/dist/raf'
import { omit } from 'es-toolkit'
import { computed, defineComponent, shallowRef, toRaw } from 'vue'
import { getAttrStyleAndClass } from '../../_util/hooks'
import Input from '../Input'

const DEFAULT_MASK_VALUE = '•'

export interface OTPInputProps extends Omit<InputProps, 'onChange'> {
  prefixCls: string
  index: number
  value?: string
  onChange: (index: number, value: string) => void
  onActiveChange: (nextIndex: number) => void
  onFocus?: InputEmits['focus']
  mask?: boolean | string
}

const OTPInput = defineComponent<
  OTPInputProps,
  EmptyEmit,
  string,
  SlotsType<{ default?: () => any }>
>(
  (props, { attrs, expose, slots }) => {
    const inputRef = shallowRef<InputRef>()
    expose({
      focus: (...args: Parameters<NonNullable<InputRef['focus']>>) => inputRef.value?.focus?.(...args),
      blur: () => inputRef.value?.blur?.(),
      input: computed(() => inputRef.value?.input ?? null),
    })

    const syncSelection = () => {
      raf(() => {
        const inputEle = inputRef.value?.input
        if (document.activeElement === inputEle && inputEle) {
          inputEle.select()
        }
      })
    }

    const handleChange: InputEmits['change'] = (e) => {
      props.onChange(props.index, (e?.target as HTMLInputElement)?.value ?? '')
    }

    const handleInternalFocus: InputEmits['focus'] = (e) => {
      props.onFocus?.(e)
      syncSelection()
    }

    const handleKeyDown: InputEmits['keydown'] = (event: KeyboardEvent) => {
      const { key, ctrlKey, metaKey } = event
      if (key === 'ArrowLeft') {
        props.onActiveChange(props.index - 1)
      }
      else if (key === 'ArrowRight') {
        props.onActiveChange(props.index + 1)
      }
      else if (key === 'z' && (ctrlKey || metaKey)) {
        event.preventDefault()
      }
      else if (key === 'Backspace' && !props.value) {
        props.onActiveChange(props.index - 1)
      }
      syncSelection()
    }

    return () => {
      const rawProps = toRaw(props)
      // Read attrs and props during render so updates (status, disabled, aria-*) reach the cell
      const { className, style, restAttrs } = getAttrStyleAndClass(attrs)
      const restInputProps = omit(rawProps, ['prefixCls', 'index', 'onChange', 'onActiveChange', 'onFocus', 'mask'])
      return (
        <span class={`${rawProps.prefixCls}-input-wrapper`} role="presentation">
          {rawProps.mask && rawProps.value !== '' && rawProps.value !== undefined && (
            <span class={`${rawProps.prefixCls}-mask-icon`} aria-hidden="true">
              {typeof rawProps.mask === 'string' ? rawProps.mask : DEFAULT_MASK_VALUE}
            </span>
          )}
          <Input
            {...restAttrs}
            {...restInputProps}
            ref={inputRef as any}
            value={rawProps.value}
            type={rawProps.type ?? (rawProps.mask ? 'password' : 'text')}
            class={clsx(className, { [`${rawProps.prefixCls}-mask-input`]: rawProps.mask })}
            style={style}
            onChange={handleChange}
            htmlSize={1}
            onKeydown={handleKeyDown}
            onFocus={handleInternalFocus}
            onMousedown={() => syncSelection()}
            onMouseup={() => syncSelection()}
            v-slots={slots}
          />
        </span>
      )
    }
  },
  {
    name: 'AInputOTPInput',
    inheritAttrs: false,
  },
)

export default OTPInput
