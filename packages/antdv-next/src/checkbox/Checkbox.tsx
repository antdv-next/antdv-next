import type { CheckboxChangeEvent } from '@v-c/checkbox'
import type { CSSProperties, SlotsType } from 'vue'
import type { SemanticClassNamesType, SemanticStylesType } from '../_util/hooks'
import type { EmitsMap } from '../_util/type.ts'
import type { ComponentBaseProps } from '../config-provider/context'
import VcCheckbox from '@v-c/checkbox'
import { clsx } from '@v-c/util'
import pickDefined from '@v-c/util/dist/pickDefined'
import { computed, defineComponent, nextTick, shallowRef, toRaw, toRef, watch } from 'vue'
import { getAttrStyleAndClass, useMergeSemantic, useSemanticRootStyle, useToArr, useToProps } from '../_util/hooks'
import { isValueEqual } from '../_util/isEqual'
import isNonNullable from '../_util/isNonNullable.ts'
import { toPropsRefs } from '../_util/tools'
import { checkRenderNode } from '../_util/vueNode.ts'
import { devUseWarning, isDev } from '../_util/warning'
import { useWaveTrigger } from '../_util/wave'
import { TARGET_CLS } from '../_util/wave/interface.ts'
import { useComponentBaseConfig } from '../config-provider/context'
import { useDisabledContext } from '../config-provider/DisabledContext'
import useCSSVarCls from '../config-provider/hooks/useCSSVarCls'
import { useFormItemContext, useFormItemInputContext } from '../form/context'
import { useGroupContext } from './GroupContext'
import useStyle from './style'

import useBubbleLock from './useBubbleLock.ts'

export type CheckedValueType = boolean | string | number | object

export interface AbstractCheckboxProps extends ComponentBaseProps {
  defaultChecked?: CheckedValueType
  checked?: CheckedValueType
  disabled?: boolean
  title?: string
  value?: any
  tabIndex?: number
  name?: string
  id?: string
  autoFocus?: boolean
  type?: string
  skipGroup?: boolean
  required?: boolean
  /**
   * 选中时的值
   */
  checkedValue?: CheckedValueType
  /**
   * 非选中时的值
   */
  unCheckedValue?: CheckedValueType
}

export type CheckboxEmits = EmitsMap<{
  'change': (checked: CheckboxChangeEvent) => void
  'update:checked': (checked: any) => void
  'update:value': (value: any) => void
  'mouseenter': (event: MouseEvent) => void
  'mouseleave': (event: MouseEvent) => void
  'keypress': (event: KeyboardEvent) => void
  'keydown': (event: KeyboardEvent) => void
  'focus': (event: FocusEvent) => void
  'blur': (event: FocusEvent) => void
  'click': (event: MouseEvent) => void
}>
export interface CheckboxEmitsProps {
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

export interface CheckboxSlots {
  default?: () => any
}

export type CheckboxSemanticName = keyof CheckboxSemanticClassNames & keyof CheckboxSemanticStyles

export interface CheckboxSemanticClassNames {
  root?: string
  icon?: string
  label?: string
}

export interface CheckboxSemanticStyles {
  root?: CSSProperties
  icon?: CSSProperties
  label?: CSSProperties
}

export type CheckboxClassNamesType = SemanticClassNamesType<
  CheckboxProps,
  CheckboxSemanticClassNames
>

export type CheckboxStylesType = SemanticStylesType<CheckboxProps, CheckboxSemanticStyles>

export interface CheckboxProps extends AbstractCheckboxProps,
  /* @vue-ignore */
  CheckboxEmitsProps {
  indeterminate?: boolean
  classes?: CheckboxClassNamesType
  styles?: CheckboxStylesType
}

export interface CheckboxRef {
  focus: () => void
  blur: () => void
  input: HTMLInputElement | null
}

const defaults = {
  indeterminate: false,
  skipGroup: false,
}

const InternalCheckbox = defineComponent<
  CheckboxProps,
  CheckboxEmits,
  string,
  SlotsType<CheckboxSlots>
>(
  (props = defaults, { slots, emit, attrs, expose }) => {
    const {
      direction,
      class: contextClassName,
      style: contextStyle,
      classes: contextClassNames,
      styles: contextStyles,
      prefixCls,
    } = useComponentBaseConfig('checkbox', props)
    const { classes, styles } = toPropsRefs(props, 'classes', 'styles')
    const checkboxGroup = useGroupContext()
    const formItemInputContext = useFormItemInputContext()
    const formItemContext = useFormItemContext()
    const contextDisabled = useDisabledContext()
    const mergedDisabled = computed(() => props.disabled ?? checkboxGroup?.value?.disabled ?? contextDisabled.value)

    // ===================== Checked Value =====================
    // 获取选中和非选中的值，默认为 true/false
    const mergedCheckedValue = computed(() => props.checkedValue ?? true)
    const mergedUnCheckedValue = computed(() => props.unCheckedValue ?? false)

    // 当前值（用于单独使用时，不在 Group 中）
    const currentValue = shallowRef<CheckedValueType>(
      props?.checked ?? props?.defaultChecked ?? mergedUnCheckedValue.value,
    )
    watch(
      () => props.checked,
      (newChecked) => {
        currentValue.value = newChecked ?? mergedUnCheckedValue.value
      },
    )

    // 计算是否选中（用于单独使用时）
    const isChecked = computed(() => isValueEqual(currentValue.value, mergedCheckedValue.value))
    const mergedChecked = computed(() => {
      if (checkboxGroup?.value && !props.skipGroup) {
        return checkboxGroup.value.isValueChecked(props.value)
      }
      return isChecked.value
    })

    // =========== Merged Props for Semantic ==========
    const mergedProps = computed(() => {
      return {
        ...props,
        disabled: mergedDisabled.value,
        checked: mergedChecked.value,
      } as CheckboxProps
    })

    const contextStyleRoot = useSemanticRootStyle(contextStyle)
    // Group semantic `item*` config flows to children; getter refs avoid extra computed per checkbox
    const groupClassNames = toRef(() => (props.skipGroup ? undefined : checkboxGroup?.value?.classes))
    const groupStyles = toRef(() => (props.skipGroup ? undefined : checkboxGroup?.value?.styles))
    const [mergedClassNames, mergedStyles] = useMergeSemantic<
      CheckboxClassNamesType,
      CheckboxStylesType,
      CheckboxProps
    >(
      useToArr(contextClassNames, groupClassNames, classes),
      useToArr(contextStyles, contextStyleRoot as any, groupStyles, styles),
      useToProps(mergedProps),
    )

    const checkboxRef = shallowRef()
    if (isDev) {
      const warning = devUseWarning('Checkbox')

      warning(
        'checked' in props || !!checkboxGroup?.value || !('value' in props),
        'usage',
        '`value` is not a valid prop, do you mean `checked`?',
      )
    }
    watch(
      [() => props.value, () => props.skipGroup],
      ([value, skipGroup], _prev, onCleanup) => {
        const group = checkboxGroup?.value
        if (skipGroup || !group) {
          return
        }
        group.registerValue?.(value)
        onCleanup(() => {
          group.cancelValue?.(value)
        })
      },
      { immediate: true },
    )

    watch(
      () => props.indeterminate,
      async () => {
        await nextTick()
        if (checkboxRef.value) {
          if (checkboxRef.value?.input) {
            checkboxRef.value.input.indeterminate = props.indeterminate
          }
        }
      },
      { immediate: true },
    )

    const rootCls = useCSSVarCls(prefixCls)

    // checkbox is controlled when checked prop is defined
    const isControlled = computed(() => props.checked !== undefined)

    const [hashId, cssVarCls] = useStyle(prefixCls, rootCls)
    // ============================ Event Lock ============================
    const [onLabelClick, onInputClick] = useBubbleLock((e) => {
      emit('click', e as MouseEvent)
    })
    const keys = [
      'prefixCls',
      'rootClass',
      'indeterminate',
      'skipGroup',
      'disabled',
      'classes',
      'styles',
      'checkedValue',
      'unCheckedValue',
    ] as const
    expose({
      blur: () => checkboxRef.value?.blur?.(),
      focus: () => checkboxRef.value?.focus?.(),
      input: computed(() => checkboxRef.value?.input),
    })
    const waveRef = useWaveTrigger({ component: 'Checkbox', disabled: mergedDisabled })

    // ============================== Events ==============================
    // Created once and reading the current state when they run. New functions on every render
    // would make the inner checkbox render again with its parent.
    let lastChildren: any
    // 是否在 Group 中使用
    const isInGroup = () => !!checkboxGroup?.value && !props.skipGroup
    const vcHandlers = {
      'onChange': (e: any) => {
        // Native checkbox activation clears indeterminate before firing change.
        if (checkboxRef.value?.input) {
          checkboxRef.value.input.indeterminate = !!props.indeterminate
        }
        emit('change', e)
      },
      'onUpdate:checked': (checked: boolean) => {
        if (isInGroup()) {
          // 在 Group 中使用时，保持原有行为
          emit('update:checked', checked)
          checkboxGroup?.value?.toggleOption?.({ label: lastChildren, value: props.value })
        }
        else {
          // 单独使用时，返回自定义值
          const newValue = checked ? mergedCheckedValue.value : mergedUnCheckedValue.value
          if (!isControlled.value) {
            currentValue.value = newValue
          }
          emit('update:checked', newValue)
        }
      },
      'onClick': onInputClick,
      'onKeydown': (e: KeyboardEvent) => emit('keydown', e),
      'onKeypress': (e: KeyboardEvent) => emit('keypress', e),
      'onFocus': (e: any) => emit('focus', e),
      'onBlur': (e: any) => {
        // The listener may still change the value, so the rules run after it
        emit('blur', e)
        formItemContext?.triggerBlur?.(e)
      },
    }
    const onMouseenter = (e: MouseEvent) => emit('mouseenter', e)
    const onMouseleave = (e: MouseEvent) => emit('mouseleave', e)
    return () => {
      const rawProps = toRaw(props)
      const { rootClass, indeterminate } = rawProps
      const children = checkRenderNode(slots?.default?.() ?? [])
      const { className, style, restAttrs } = getAttrStyleAndClass(attrs)

      lastChildren = children
      const inGroup = isInGroup()

      const classString = clsx(
        `${prefixCls.value}-wrapper`,
        {
          [`${prefixCls.value}-rtl`]: direction.value === 'rtl',
          [`${prefixCls.value}-wrapper-checked`]: mergedChecked.value,
          [`${prefixCls.value}-wrapper-disabled`]: mergedDisabled.value,
          [`${prefixCls.value}-wrapper-in-form-item`]: formItemInputContext.value?.isFormItemInput,
        },
        contextClassName.value,
        className,
        mergedClassNames.value.root,
        rootClass,
        cssVarCls.value,
        rootCls.value,
        hashId.value,
      )

      const checkboxClass = clsx(
        mergedClassNames.value.icon,
        { [`${prefixCls.value}-indeterminate`]: indeterminate },
        TARGET_CLS,
        hashId.value,
      )
      // One plain object instead of a spread plus attributes: merging those creates a new `style`
      // on every render, and the inner checkbox would render again without any change.
      const vcCheckboxProps: any = {
        ...pickDefined(rawProps, keys),
        ...vcHandlers,
        name: inGroup ? checkboxGroup?.value?.name : rawProps.name,
        checked: mergedChecked.value,
        prefixCls: prefixCls.value,
        class: checkboxClass,
        style: mergedStyles.value.icon,
        disabled: mergedDisabled.value,
        ref: checkboxRef,
        value: rawProps.value,
      }
      // ============================== Render ==============================
      return (
        <label
          ref={waveRef as any}
          class={classString}
          style={[mergedStyles.value.root, style]}
          onMouseenter={onMouseenter}
          onMouseleave={onMouseleave}
          onClick={onLabelClick}
          {...restAttrs}
        >
          <VcCheckbox {...vcCheckboxProps} />
          {isNonNullable(children) && (
            <span
              class={clsx(`${prefixCls.value}-label`, mergedClassNames.value?.label)}
              style={mergedStyles.value?.label}
            >
              {children}
            </span>
          )}
        </label>
      )
    }
  },
  {
    name: 'ACheckbox',
    inheritAttrs: false,
  },
)

export default InternalCheckbox
