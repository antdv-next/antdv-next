import type { SlotsType } from 'vue'
import type { SemanticClassNamesType, SemanticStylesType } from '../_util/hooks'
import type {
  RadioChangeEvent,
  RadioEmits,
  RadioProps,
  RadioRef,
  RadioSemanticClassNames,
  RadioSemanticStyles,
  RadioSlots,
} from './interface'
import VcCheckbox from '@v-c/checkbox'
import { clsx } from '@v-c/util'
import pickDefined from '@v-c/util/dist/pickDefined'
import { filterEmpty } from '@v-c/util/dist/props-util'
import { computed, defineComponent, shallowRef, toRaw, toRef } from 'vue'
import { getAttrStyleAndClass, useMergeSemantic, useSemanticRootStyle, useToArr, useToProps } from '../_util/hooks'
import { toPropsRefs } from '../_util/tools'
import { checkRenderNode } from '../_util/vueNode.ts'
import { devUseWarning, isDev } from '../_util/warning'
import { useWaveTrigger } from '../_util/wave'
import { TARGET_CLS } from '../_util/wave/interface.ts'
import useBubbleLock from '../checkbox/useBubbleLock.ts'
import { useComponentBaseConfig } from '../config-provider/context'
import { useDisabledContext } from '../config-provider/DisabledContext.tsx'
import useCSSVarCls from '../config-provider/hooks/useCSSVarCls'
import { useFormItemInputContext } from '../form/context.tsx'
import { isSameValue, useRadioGroupContext, useRadioOptionTypeContext } from './context'

import useStyle from './style'

export interface InternalRadioProps extends RadioProps,
  /* @vue-ignore */
  RadioEmitsProps {}

export interface RadioEmitsProps {
  onChange?: RadioEmits['change']
  'onUpdate:checked'?: RadioEmits['update:checked']
  'onUpdate:value'?: RadioEmits['update:value']
  onMouseenter?: RadioEmits['mouseenter']
  onMouseleave?: RadioEmits['mouseleave']
  onKeypress?: RadioEmits['keypress']
  onKeydown?: RadioEmits['keydown']
  onFocus?: RadioEmits['focus']
  onBlur?: RadioEmits['blur']
  onClick?: RadioEmits['click']
}

const omitKeys = ['rootClass', 'title', 'prefixCls', 'classes', 'styles'] as const

const InternalRadio = defineComponent<
  InternalRadioProps,
  RadioEmits,
  string,
  SlotsType<RadioSlots>
>(
  (props, { slots, expose, attrs, emit }) => {
    const groupContext = useRadioGroupContext()
    const radioOptionTypeContext = useRadioOptionTypeContext()
    const {
      prefixCls: radioPrefixCls,
      direction,
      class: contextClassName,
      style: contextStyle,
      classes: contextClassNames,
      styles: contextStyles,
    } = useComponentBaseConfig('radio', props)
    const innerRef = shallowRef<RadioRef>()
    const formItemInputContext = useFormItemInputContext()
    if (isDev) {
      const warning = devUseWarning('Radio')

      warning(!props.optionType, 'usage', '`optionType` is only support in RadioGroup.')
    }

    const onChange = (e: RadioChangeEvent) => {
      emit('change', e as any)
      groupContext?.value?.onChange?.(e)
    }

    const { classes, styles } = toPropsRefs(props, 'classes', 'styles')

    const isButtonType = computed(() => (groupContext?.value?.optionType || radioOptionTypeContext?.value) === 'button')
    const prefixCls = computed(() => isButtonType.value ? `${radioPrefixCls.value}-button` : radioPrefixCls.value)

    // Style
    const rootCls = useCSSVarCls(radioPrefixCls)
    const [hashId, cssVarCls] = useStyle(radioPrefixCls, rootCls)

    // ===================== Disabled =====================
    const disabled = useDisabledContext()

    const mergedDisabled = computed(() => props.disabled ?? groupContext?.value?.disabled ?? disabled.value)
    const mergedName = computed(() => groupContext?.value ? groupContext.value.name : props.name)

    const mergedChecked = computed(() => {
      if (groupContext?.value) {
        return isSameValue(props.value, groupContext.value?.value)
      }
      return props.checked
    })
    // =========== Merged Props for Semantic ===========
    const mergedProps = computed(() => {
      return {
        ...props,
        onChange,
        name: mergedName.value,
        disabled: mergedDisabled.value,
        checked: mergedChecked.value,
      }
    })

    const contextStyleRoot = useSemanticRootStyle(contextStyle)
    // Group semantic `item*` config flows to children; getter refs avoid extra computed per radio
    const groupClassNames = toRef(() => groupContext?.value?.classes)
    const groupStyles = toRef(() => groupContext?.value?.styles)
    const [mergedClassNames, mergedStyles] = useMergeSemantic<
      SemanticClassNamesType<RadioProps, RadioSemanticClassNames>,
      SemanticStylesType<RadioProps, RadioSemanticStyles>,
      RadioProps
    >(
      useToArr(contextClassNames, groupClassNames, classes),
      useToArr(contextStyles, contextStyleRoot as any, groupStyles, styles),
      useToProps(mergedProps),
    )

    // ============================ Event Lock ============================
    const [onLabelClick, onInputClick] = useBubbleLock((e) => {
      emit('click', e as MouseEvent)
    })
    expose({
      blur: () => innerRef.value?.blur?.(),
      focus: () => innerRef.value?.focus?.(),
      input: computed(() => innerRef.value?.input),
    })
    const waveRef = useWaveTrigger({ component: 'Radio', disabled: mergedDisabled })

    // Created once: new functions on every render would make the inner radio render again with its parent.
    const vcHandlers = {
      onChange,
      'onClick': onInputClick,
      'onKeydown': (e: KeyboardEvent) => emit('keydown', e),
      'onKeypress': (e: KeyboardEvent) => emit('keypress', e),
      'onFocus': (e: FocusEvent) => emit('focus', e),
      'onBlur': (e: FocusEvent) => emit('blur', e),
      'onUpdate:checked': (checked: boolean) => emit('update:checked', checked),
    }
    const onMouseenter = (e: MouseEvent) => emit('mouseenter', e)
    const onMouseleave = (e: MouseEvent) => emit('mouseleave', e)
    return () => {
      const rawProps = toRaw(props)
      const { rootClass, title } = rawProps
      // One plain object instead of a spread plus attributes: merging those creates a new `style`
      // on every render, and the inner radio would render again without any change.
      const radioProps: any = {
        ...pickDefined(rawProps, omitKeys),
        ...vcHandlers,
        name: mergedName.value,
        disabled: mergedDisabled.value,
        class: clsx(mergedClassNames.value.icon, {
          [TARGET_CLS]: !isButtonType.value,
        }),
        checked: mergedChecked.value,
        style: mergedStyles.value.icon,
        type: 'radio',
        prefixCls: prefixCls.value,
        ref: innerRef,
      }
      const { className, style, restAttrs } = getAttrStyleAndClass(attrs)
      const wrapperClassString = clsx(
        `${prefixCls.value}-wrapper`,
        {
          [`${prefixCls.value}-wrapper-checked`]: mergedChecked.value,
          [`${prefixCls.value}-wrapper-disabled`]: mergedDisabled.value,
          [`${prefixCls.value}-wrapper-rtl`]: direction.value === 'rtl',
          [`${prefixCls.value}-wrapper-in-form-item`]: formItemInputContext?.value?.isFormItemInput,
          [`${prefixCls.value}-wrapper-block`]: !!groupContext?.value?.block,
        },
        contextClassName.value,
        className,
        rootClass,
        mergedClassNames.value.root,
        hashId.value,
        cssVarCls.value,
        rootCls.value,
      )
      const children = checkRenderNode(filterEmpty(slots?.default?.() ?? []))
      // ============================== Render ==============================
      return (
        <label
          ref={waveRef as any}
          {...restAttrs}
          class={wrapperClassString}
          style={{ ...mergedStyles.value.root, ...style }}
          onMouseenter={onMouseenter}
          onMouseleave={onMouseleave}
          title={title}
          onClick={onLabelClick}
        >
          <VcCheckbox {...radioProps} />
          {children
            ? (
                <span
                  class={clsx(`${prefixCls.value}-label`, mergedClassNames.value.label)}
                  style={mergedStyles.value.label}
                >
                  {children}
                </span>
              )
            : null}
        </label>
      )
    }
  },
  {
    name: 'ARadio',
    inheritAttrs: false,
  },
)

export default InternalRadio
