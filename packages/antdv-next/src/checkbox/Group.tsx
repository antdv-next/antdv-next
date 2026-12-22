import type { CheckboxChangeEvent } from '@v-c/checkbox'
import type { CSSProperties, SlotsType } from 'vue'
import type { SemanticClassNamesType, SemanticStylesType } from '../_util/hooks'
import type { EmitsMap, VueNode } from '../_util/type.ts'
import type { ComponentBaseProps } from '../config-provider/context.ts'
import type { CheckboxGroupContext } from './GroupContext.tsx'
import { clsx } from '@v-c/util'
import { omit } from 'es-toolkit'
import { computed, defineComponent, shallowRef, toRaw, toRef, watch } from 'vue'
import { getAttrStyleAndClass, useMergeSemantic, useToArr, useToProps } from '../_util/hooks'
import { useBaseConfig } from '../config-provider/context.ts'
import { useDisabledContext } from '../config-provider/DisabledContext'
import useCSSVarCls from '../config-provider/hooks/useCSSVarCls'
import Checkbox from './Checkbox'
import { useGroupContextProvider } from './GroupContext.tsx'
import useStyle from './style'

export interface CheckboxOptionType {
  label: VueNode
  value: any
  style?: CSSProperties
  class?: string // 👈 5.25.0+
  disabled?: boolean
  title?: string
  id?: string
  onChange?: (e: CheckboxChangeEvent) => void
  required?: boolean
}

export interface AbstractCheckboxGroupProps extends ComponentBaseProps {
  options?: (CheckboxOptionType | string | number)[]
  disabled?: boolean
}

export interface CheckboxGroupSemanticClassNames {
  root?: string
  item?: string
  itemIcon?: string
  itemLabel?: string
}

export interface CheckboxGroupSemanticStyles {
  root?: CSSProperties
  item?: CSSProperties
  itemIcon?: CSSProperties
  itemLabel?: CSSProperties
}

export type CheckboxGroupClassNamesType = SemanticClassNamesType<CheckboxGroupProps, CheckboxGroupSemanticClassNames>

export type CheckboxGroupStylesType = SemanticStylesType<CheckboxGroupProps, CheckboxGroupSemanticStyles>

export interface CheckboxGroupProps extends AbstractCheckboxGroupProps,
  /* @vue-ignore */
  CheckboxGroupEmitsProps {
  name?: string
  defaultValue?: any[]
  value?: any[]
  labelRender?: (params: { item: CheckboxOptionType, index: number }) => any
  role?: string
  classes?: CheckboxGroupClassNamesType
  styles?: CheckboxGroupStylesType
}

export type CheckboxGroupEmits = EmitsMap<{
  'change': (checkedValue: any[]) => void
  'update:value': (value: any[]) => void
}>
export interface CheckboxGroupEmitsProps {
  onChange?: CheckboxGroupEmits['change']
  'onUpdate:value'?: CheckboxGroupEmits['update:value']
}

export interface CheckboxGroupSlots {
  default: () => any
  labelRender: (params: { item: CheckboxOptionType, index: number }) => any

}

export interface CheckboxGroupRef {
  nativeElement: HTMLDivElement
}

// type InternalCheckboxValueType = string | number | boolean
const defaults = {
  options: [],
  role: 'group',
} as any
const CheckboxGroup = defineComponent<
  CheckboxGroupProps,
  CheckboxGroupEmits,
  string,
  SlotsType<CheckboxGroupSlots>
>(
  (props = defaults, { slots, emit, attrs, expose }) => {
    const { prefixCls, direction } = useBaseConfig('checkbox', props)
    const nativeElementRef = shallowRef<HTMLDivElement>()
    expose({
      nativeElement: nativeElementRef,
    })
    const value = shallowRef(props?.value ?? props?.defaultValue ?? [])
    // Values read from a deep ref are reactive proxies, so object values are compared raw.
    // Not cached: the bound array may have been changed in place, which a computed misses.
    const getCheckedValues = () => Array.from<any, any>(value.value, toRaw)
    // Only read when toggling, so a plain Map is enough. Checkbox cancels from a
    // watcher cleanup, which on unmount runs inside the parent's render effect,
    // where reading and writing a ref would re-render the parent.
    // Counts the mounted checkboxes per value, so a value stays registered
    // until its last matching checkbox unmounts. Keyed by the raw value, and
    // keeps the value as it was passed in, which is the one to emit.
    const registeredValues = new Map<any, { value: any, count: number }>()
    watch(
      () => props.value,
      () => {
        value.value = props?.value ?? []
      },
    )
    const memoizedOptions = computed(() => {
      return (props?.options ?? [])
        .map((option) => {
          if (typeof option === 'string' || typeof option === 'number') {
            return {
              label: option,
              value: option,
            }
          }
          return option
        })
        .filter((item): item is CheckboxOptionType =>
          item !== null && item !== undefined && item.value !== null && item.value !== undefined,
        )
    })

    const cancelValue = (val: any) => {
      const rawValue = toRaw(val)
      const registered = registeredValues.get(rawValue)
      if (registered && registered.count > 1) {
        registered.count -= 1
      }
      else {
        registeredValues.delete(rawValue)
      }
    }
    const registerValue = (val: any) => {
      const rawValue = toRaw(val)
      const count = registeredValues.get(rawValue)?.count ?? 0
      registeredValues.set(rawValue, { value: val, count: count + 1 })
    }

    const toggleOption: CheckboxGroupContext['toggleOption'] = (option) => {
      const optionValue = toRaw(option.value)
      const newValue = getCheckedValues()
      const optionIndex = newValue.indexOf(optionValue)
      if (optionIndex === -1) {
        newValue.push(optionValue)
      }
      else {
        newValue.splice(optionIndex, 1)
      }
      const checkedValues = newValue.filter(val => registeredValues.has(val))
      const mergedOptions = memoizedOptions.value
      if (mergedOptions.length > 0 && checkedValues.length > 1) {
        const optionOrder = new Map<any, number>(checkedValues.map(val => [val, -1]))

        // Stop once each checked value has its first matching option index.
        let remaining = optionOrder.size
        for (let i = 0; i < mergedOptions.length && remaining > 0; i += 1) {
          const val = toRaw(mergedOptions[i]!.value)
          if (optionOrder.get(val) === -1 && !Number.isNaN(val)) {
            optionOrder.set(val, i)
            remaining -= 1
          }
        }
        checkedValues.sort((a, b) => optionOrder.get(a)! - optionOrder.get(b)!)
      }
      const sortVals = checkedValues.map(val => registeredValues.get(val)!.value)
      emit('change', sortVals)
      emit('update:value', sortVals)
      if (props.value === undefined) {
        value.value = newValue
      }
    }
    const groupPrefixCls = computed(() => `${prefixCls.value}-group`)
    const rootCls = useCSSVarCls(prefixCls)
    const [hashId, cssVarCls] = useStyle(prefixCls, rootCls)
    // =========== Merged Props for Semantic ==========
    const contextDisabled = useDisabledContext()
    const mergedProps = computed(() => ({
      ...props,
      options: props.options,
      value: value.value,
      disabled: props.disabled ?? contextDisabled.value,
    }) as CheckboxGroupProps)

    const [mergedClassNames, mergedStyles] = useMergeSemantic<
      CheckboxGroupClassNamesType,
      CheckboxGroupStylesType,
      CheckboxGroupProps
    >(
      useToArr(toRef(() => props.classes)),
      useToArr(toRef(() => props.styles)),
      useToProps(mergedProps),
    )

    const memoizedContext = computed(() => {
      return {
        toggleOption,
        // A getter, so a checkbox that mounts later does not read a stale copy
        get value() {
          return getCheckedValues()
        },
        disabled: props.disabled,
        name: props.name,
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
        // https://github.com/ant-design/ant-design/issues/16376
        registerValue,
        cancelValue,
      }
    })

    useGroupContextProvider(memoizedContext)
    return () => {
      const rawProps = toRaw(props)
      const { rootClass, role } = rawProps
      const restProps = omit(rawProps, ['options', 'rootClass', 'defaultValue', 'prefixCls', 'classes', 'styles'])
      const children = slots?.default?.()
      const { restAttrs, className, style } = getAttrStyleAndClass(attrs)

      const labelRender = slots?.labelRender ?? rawProps?.labelRender
      const checkedValues = getCheckedValues()
      const childrenNode = memoizedOptions.value.length
        ? memoizedOptions.value.map((option, index) => {
            const _label = labelRender ? labelRender({ item: option, index }) : option.label
            return (
              <Checkbox
                prefixCls={prefixCls.value}
                key={`${typeof option.value}:${String(option.value)}`}
                disabled={'disabled' in option ? option.disabled : restProps.disabled}
                value={option.value as any}
                checked={checkedValues.includes(toRaw(option.value))}
                {
                  ...{
                    onChange: option.onChange,
                  }
                }
                class={clsx(`${groupPrefixCls.value}-item`, option.class)}
                style={option.style}
                title={option.title}
                id={option.id}
                required={option.required}
              >
                {_label}
              </Checkbox>
            )
          })
        : children

      const classString = clsx(
        groupPrefixCls.value,
        {
          [`${groupPrefixCls.value}-rtl`]: direction.value === 'rtl',
        },
        className,
        rootClass,
        mergedClassNames.value.root,
        cssVarCls.value,
        rootCls.value,
        hashId.value,
      )
      return (
        <div ref={nativeElementRef} class={classString} role={role} style={[mergedStyles.value.root, style]} {...restAttrs}>
          {childrenNode}
        </div>
      )
    }
  },
  {
    name: 'ACheckboxGroup',
    inheritAttrs: false,
  },
)

export default CheckboxGroup
