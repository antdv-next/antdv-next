import type { SwitchChangeEventHandler, SwitchClickEventHandler } from '@v-c/switch'
import type { App, CSSProperties, SlotsType } from 'vue'
import type { SemanticClassNamesType, SemanticStylesType } from '../_util/hooks'
import type { EmitsMap, VueNode } from '../_util/type'
import type { ComponentBaseProps } from '../config-provider/context'
import type { SizeType } from '../config-provider/SizeContext.tsx'
import { LoadingOutlined } from '@antdv-next/icons'
import VcSwitch from '@v-c/switch'
import { clsx } from '@v-c/util'
import { omit } from 'es-toolkit/compat'
import { computed, defineComponent, shallowRef, toRaw, watch } from 'vue'
import { getAttrStyleAndClass, useMergeSemantic, useSemanticRootStyle, useToArr, useToProps } from '../_util/hooks'
import { isValueEqual } from '../_util/isEqual'
import { getSlotPropsFnRun, toPropsRefs } from '../_util/tools.ts'
import { devUseWarning, isDev } from '../_util/warning'
import Wave from '../_util/wave'
import { useComponentBaseConfig } from '../config-provider/context'
import { useDisabledContext } from '../config-provider/DisabledContext.tsx'
import { useSize } from '../config-provider/hooks/useSize.ts'
import useStyle from './style'

export type SwitchSize = Exclude<SizeType, 'large'> | 'default'

export type SwitchSemanticName = keyof SwitchSemanticClassNames & keyof SwitchSemanticStyles

export interface SwitchSemanticClassNames {
  root?: string
  content?: string
  indicator?: string
}

export interface SwitchSemanticStyles {
  root?: CSSProperties
  content?: CSSProperties
  indicator?: CSSProperties
}

export type SwitchClassNamesType = SemanticClassNamesType<SwitchProps, SwitchSemanticClassNames>

export type SwitchStylesType = SemanticStylesType<SwitchProps, SwitchSemanticStyles>

export type CheckedValueType = boolean | string | number | object

export interface SwitchProps extends ComponentBaseProps,
  /* @vue-ignore */
  SwitchEmitsProps {
  size?: SwitchSize
  checked?: CheckedValueType
  defaultChecked?: CheckedValueType
  /**
   * Alias for `checked`.
   */
  value?: CheckedValueType
  /**
   * Alias for `defaultChecked`.
   */
  defaultValue?: CheckedValueType
  /**
   * 选中时的值
   */
  checkedValue?: CheckedValueType
  /**
   * 非选中时的值
   */
  unCheckedValue?: CheckedValueType
  // 这两个给插槽
  checkedChildren?: VueNode
  unCheckedChildren?: VueNode
  disabled?: boolean
  loading?: boolean
  autoFocus?: boolean
  title?: string
  tabIndex?: number
  id?: string
  classes?: SwitchClassNamesType
  styles?: SwitchStylesType
}

export interface SwitchRef {
  nativeElement: HTMLButtonElement
  focus: () => void
  blur: () => void
}

export type SwitchEmits = EmitsMap<{
  'change': SwitchChangeEventHandler
  'click': SwitchClickEventHandler
  'update:checked': (checked: CheckedValueType) => void
  'update:value': (checked: CheckedValueType) => void
}>
export interface SwitchEmitsProps {
  onChange?: SwitchEmits['change']
  onClick?: SwitchEmits['click']
  'onUpdate:checked'?: SwitchEmits['update:checked']
  'onUpdate:value'?: SwitchEmits['update:value']
}

export interface SwitchSlots {
  checkedChildren: () => any
  unCheckedChildren: () => any
}

const keys = [
  'prefixCls',
  'size',
  'disabled',
  'loading',
  'rootClass',
  'style',
  'checked',
  'value',
  'defaultChecked',
  'defaultValue',
  'checkedValue',
  'unCheckedValue',
  'styles',
  'classes',
  'checkedChildren',
  'unCheckedChildren',
]

const Switch = defineComponent<
  SwitchProps,
  SwitchEmits,
  string,
  SlotsType<SwitchSlots>
>(
  (props, { slots, emit, attrs, expose }) => {
    // 获取选中和非选中的值，默认为 true/false
    const mergedCheckedValue = computed(() => props.checkedValue ?? true)
    const mergedUnCheckedValue = computed(() => props.unCheckedValue ?? false)

    // 获取当前值
    const currentValue = shallowRef<CheckedValueType>(
      props?.checked ?? props?.value ?? props?.defaultChecked ?? props?.defaultValue ?? mergedUnCheckedValue.value,
    )
    watch(
      [() => props.checked, () => props.value],
      ([newChecked, newValue]) => {
        if (newChecked !== undefined) {
          currentValue.value = newChecked
        }
        else if (newValue !== undefined) {
          currentValue.value = newValue
        }
        else {
          currentValue.value = mergedUnCheckedValue.value
        }
      },
    )

    // 计算是否选中（用于传递给底层 VcSwitch）
    const isChecked = computed(() => isValueEqual(currentValue.value, mergedCheckedValue.value))

    const {
      prefixCls,
      direction,
      class: contextClassName,
      style: contextStyle,
      classes: contextClassNames,
      styles: contextStyles,
    } = useComponentBaseConfig('switch', props)
    const { classes, styles, size: customizeSize } = toPropsRefs(props, 'size', 'classes', 'styles')
    // ===================== Disabled =====================
    const disabled = useDisabledContext()
    const mergedDisabled = computed(() => (props.disabled ?? disabled.value) || props.loading)
    // const formItemContext = useFormItemContext()

    // Style
    const [hashId, cssVarCls] = useStyle(prefixCls)

    const mergedSize = useSize(customizeSize)

    if (isDev) {
      const warning = devUseWarning('Switch')
      warning.deprecated(props.size !== 'default', 'size="default"', 'size="medium"')
    }

    const mergedProps = computed(() => {
      return {
        ...props,
        size: mergedSize.value,
        disabled: mergedDisabled.value,
      } as SwitchProps
    })

    const contextStyleRoot = useSemanticRootStyle(contextStyle)
    const [mergedClassNames, mergedStyles] = useMergeSemantic<
      SwitchClassNamesType,
      SwitchStylesType,
      SwitchProps
    >(useToArr(contextClassNames, classes), useToArr(contextStyles, contextStyleRoot as any, styles), useToProps(mergedProps))

    const changeHandler: SwitchChangeEventHandler = (...args) => {
      emit('change', ...args)
    }
    const clickHandler: SwitchClickEventHandler = (...args) => {
      emit('click', ...args)
    }
    const handleVMHandler = (checked: boolean) => {
      // 根据 checked 状态返回对应的自定义值
      const newValue = checked ? mergedCheckedValue.value : mergedUnCheckedValue.value
      if (props.checked === undefined && props.value === undefined) {
        currentValue.value = newValue
      }
      emit('update:checked', newValue)
      emit('update:value', newValue)
    }

    const switchRef = shallowRef<HTMLButtonElement>()
    expose({
      nativeElement: switchRef,
      focus: () => switchRef.value?.focus?.(),
      blur: () => switchRef.value?.blur?.(),
    })
    return () => {
      const rawProps = toRaw(props)
      const {
        loading,
        rootClass,
      } = rawProps
      const checkedChildren = getSlotPropsFnRun(slots, props, 'checkedChildren')
      const unCheckedChildren = getSlotPropsFnRun(slots, props, 'unCheckedChildren')
      const { className, style, restAttrs } = getAttrStyleAndClass(attrs)
      const loadingIcon = (
        <div
          class={clsx(`${prefixCls.value}-handle`, mergedClassNames.value.indicator)}
          style={mergedStyles.value.indicator}
        >
          {loading && <LoadingOutlined class={`${prefixCls.value}-loading-icon`} />}
        </div>
      )

      const classes = clsx(
        contextClassName.value,
        {
          [`${prefixCls.value}-small`]: mergedSize.value === 'small',
          [`${prefixCls.value}-loading`]: loading,
          [`${prefixCls.value}-rtl`]: direction.value === 'rtl',
        },
        className,
        rootClass,
        mergedClassNames.value.root,
        hashId.value,
        cssVarCls.value,
      )

      const mergedStyle: any = {
        ...mergedStyles.value.root,
        ...style,
      }

      const restProps = omit(rawProps, keys)
      // Created here instead of in the slot of `Wave`, whose render would track the same state again
      const node = (
        <VcSwitch
          ref={switchRef}
          {...restAttrs}
          {...restProps as any}
          classNames={mergedClassNames.value}
          styles={mergedStyles.value}
          checked={isChecked.value}
          onChange={changeHandler}
          onClick={clickHandler}
          prefixCls={prefixCls.value}
          className={classes}
          style={mergedStyle}
          disabled={mergedDisabled.value}
          loadingIcon={loadingIcon}
          unCheckedChildren={unCheckedChildren}
          checkedChildren={checkedChildren}
          {
            ...{
              'onUpdate:checked': handleVMHandler,
            }
          }
        />
      )
      return <Wave component="Switch" disabled={mergedDisabled.value}>{node}</Wave>
    }
  },
  {
    name: 'ASwitch',
    inheritAttrs: false,
  },
)

;(Switch as any).install = (app: App) => {
  app.component(Switch.name, Switch)
}

export default Switch
