import type { SlotsType } from 'vue'
import type {
  RadioChangeEvent,
  RadioGroupClassNamesType,
  RadioGroupEmits,
  RadioGroupProps,
  RadioGroupSlots,
  RadioGroupStylesType,
} from './interface'
import { clsx } from '@v-c/util'
import pickAttrs from '@v-c/util/dist/pickAttrs'
import { filterEmpty } from '@v-c/util/dist/props-util'
import { computed, defineComponent, shallowRef, toRaw, toRef, useId, watch } from 'vue'
import { isFocusMoveInside } from '../_util/focus.ts'
import { getAttrStyleAndClass, useMergeSemantic, useOrientation, useToArr, useToProps } from '../_util/hooks'
import { toPropsRefs } from '../_util/tools.ts'
import { checkRenderNode } from '../_util/vueNode.ts'
import { useComponentBaseConfig } from '../config-provider/context'
import { useDisabledContext } from '../config-provider/DisabledContext'
import useCSSVarCls from '../config-provider/hooks/useCSSVarCls'
import { useSize } from '../config-provider/hooks/useSize.ts'
import { useFormItemContext, useFormItemInputContext } from '../form/context'
import { toNamePathStr } from '../form/hooks/useForm'
import { isSameValue, useRadioGroupContextProvider } from './context.ts'
import Radio from './radio.tsx'
import useStyle from './style'

const defaults = {
  buttonStyle: 'outline',
  block: false,
} as any

export interface InternalRadioGroupProps extends RadioGroupProps,
  /* @vue-ignore */
  RadioGroupEmitsProps {}

export interface RadioGroupEmitsProps {
  onChange?: RadioGroupEmits['change']
  'onUpdate:value'?: RadioGroupEmits['update:value']
  onMouseenter?: RadioGroupEmits['mouseenter']
  onMouseleave?: RadioGroupEmits['mouseleave']
  onFocus?: RadioGroupEmits['focus']
  onBlur?: RadioGroupEmits['blur']
}

const RadioGroup = defineComponent<
  InternalRadioGroupProps,
  RadioGroupEmits,
  string,
  SlotsType<RadioGroupSlots>
>(
  (props = defaults, { slots, attrs, emit, expose }) => {
    const { prefixCls, direction } = useComponentBaseConfig('radio', props)
    const nativeElementRef = shallowRef<HTMLDivElement>()
    expose({
      nativeElement: nativeElementRef,
    })
    const formItemInputContext = useFormItemInputContext()
    const defaultName = computed(() => toNamePathStr(formItemInputContext.value?.name ?? '') || useId())
    const name = computed(() => props?.name ?? defaultName.value)
    const { size: customizeSize, orientation, vertical } = toPropsRefs(props, 'size', 'orientation', 'vertical')
    const formItemContext = useFormItemContext(true)

    // A shallow ref keeps an object value as given. Values are compared through `toRaw`,
    // since a value read from reactive state (a `ref`, reactive options) is a proxy.
    const value = shallowRef(props?.value ?? props?.defaultValue)

    const onRadioChange = (e: RadioChangeEvent) => {
      const lastValue = value.value
      const val = e.target.value
      emit('update:value', val)
      if (!isSameValue(val, lastValue)) {
        emit('change', e)
      }
      if (props.value === undefined) {
        value.value = val
      }
    }

    watch(
      () => props.value,
      () => {
        value.value = props.value
      },
    )
    const groupPrefixCls = computed(() => `${prefixCls.value}-group`)

    // Style
    const rootCls = useCSSVarCls(prefixCls)
    const [hashId, cssVarCls] = useStyle(prefixCls, rootCls)
    const mergedSize = useSize(customizeSize)
    const [mergedOrientation, mergedVertical] = useOrientation(orientation, vertical)

    // =========== Merged Props for Semantic ==========
    const contextDisabled = useDisabledContext()
    const mergedProps = computed(() => ({
      ...props,
      value: value.value,
      disabled: props.disabled ?? contextDisabled.value,
      size: mergedSize.value,
      buttonStyle: props.buttonStyle,
      block: props.block,
      name: name.value,
      optionType: props.optionType ?? 'default',
      orientation: mergedOrientation.value,
      vertical: mergedVertical.value,
    }) as RadioGroupProps)

    const [mergedClassNames, mergedStyles] = useMergeSemantic<
      RadioGroupClassNamesType,
      RadioGroupStylesType,
      RadioGroupProps
    >(
      useToArr(toRef(() => props.classes)),
      useToArr(toRef(() => props.styles)),
      useToProps(mergedProps),
    )

    const memoizedValue = computed(() => {
      return {
        onChange: onRadioChange,
        value: value.value,
        disabled: props?.disabled,
        name: name.value,
        optionType: props?.optionType,
        block: props?.block,
        classes: {
          root: mergedClassNames.value.item,
          icon: mergedClassNames.value.itemIcon,
          label: mergedClassNames.value.itemLabel,
        },
        styles: {
          root: mergedStyles.value.item,
          icon: mergedStyles.value.itemIcon,
          label: mergedStyles.value.itemLabel,
        },
      }
    })
    useRadioGroupContextProvider(memoizedValue)

    return () => {
      const rawProps = toRaw(props)
      const { buttonStyle, block, rootClass, id, options, disabled } = rawProps
      const children = checkRenderNode(filterEmpty(slots?.default?.() ?? []))
      const { className, restAttrs, style } = getAttrStyleAndClass(attrs)

      const classString = clsx(
        groupPrefixCls.value,
        `${groupPrefixCls.value}-${buttonStyle}`,
        {
          [`${groupPrefixCls.value}-large`]: mergedSize.value === 'large',
          [`${groupPrefixCls.value}-small`]: mergedSize.value === 'small',
          [`${groupPrefixCls.value}-rtl`]: direction.value === 'rtl',
          [`${groupPrefixCls.value}-block`]: block,
        },
        className,
        rootClass,
        mergedClassNames.value.root,
        hashId.value,
        cssVarCls.value,
        rootCls.value,
      )
      let childrenToRender: any = children

      const labelRender = slots?.labelRender ?? rawProps?.labelRender
      // If exists options, render options
      if (options && options.length) {
        childrenToRender = options.map((option, index) => {
          if (typeof option === 'string' || typeof option === 'number') {
            const _label = labelRender ? labelRender({ item: { label: option, value: option }, index }) : option
            return (
              <Radio
                key={`${typeof option}:${String(option)}`}
                prefixCls={prefixCls.value}
                disabled={disabled}
                value={option}
                checked={isSameValue(value.value, option)}
              >
                {_label}
              </Radio>
            )
          }
          const _label = labelRender ? labelRender({ item: option, index }) : option.label

          return (
            <Radio
              key={`radio-group-value-options-${typeof option.value}:${String(option.value)}`}
              prefixCls={prefixCls.value}
              disabled={option.disabled || disabled}
              value={option.value}
              checked={isSameValue(value.value, option.value)}
              title={option.title}
              style={option.style}
              class={option.class}
              id={option.id}
              required={option.required}
              {
                ...{
                  onChange: option.onChange,
                }
              }
            >
              {_label}
            </Radio>
          )
        })
      }
      return (
        // `focus` and `blur` of the radios do not bubble, `focusin` and `focusout` do.
        // Picking another radio moves the focus before the value changes, which is not a blur of the group.
        <div
          ref={nativeElementRef}
          {...pickAttrs(restAttrs, { aria: true, data: true })}
          class={clsx(classString, {
            [`${prefixCls.value}-group-vertical`]: mergedVertical.value,
          })}
          style={[mergedStyles.value.root, style]}
          onMouseenter={(e) => {
            emit('mouseenter', e)
          }}
          onMouseleave={(e) => {
            emit('mouseleave', e)
          }}
          onFocusin={(e) => {
            if (!isFocusMoveInside(e)) {
              emit('focus', e)
            }
          }}
          onFocusout={(e) => {
            if (!isFocusMoveInside(e)) {
              // The listener may still change the value, so the rules run after it
              emit('blur', e)
              formItemContext?.triggerBlur?.(e)
            }
          }}
          id={id}
        >
          {childrenToRender}
        </div>
      )
    }
  },
  {
    name: 'ARadioGroup',
    inheritAttrs: false,
  },
)

export default RadioGroup
