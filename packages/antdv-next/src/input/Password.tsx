import type { SlotsType } from 'vue'
import type { EmitsMap, VueNode } from '../_util/type'
import type { InputEmits as BaseInputEmits, InputProps as BaseInputProps, InputRef } from './Input'
import { EyeInvisibleOutlined, EyeOutlined } from '@antdv-next/icons'
import { clsx } from '@v-c/util'
import { omit } from 'es-toolkit'
import { computed, defineComponent, shallowRef, toRaw, watch } from 'vue'
import { getSlotPropsFnRun, toPropsRefs } from '../_util/tools'
import { useComponentBaseConfig } from '../config-provider/context'
import { useDisabledContext } from '../config-provider/DisabledContext.tsx'
import useVariant from '../form/hooks/useVariant'
import { useLocaleGetter } from '../locale/useLocale'
import useRemovePasswordTimeout from './hooks/useRemovePasswordTimeout'
import Input from './Input'

type VisibilityToggle = boolean | { tabIndex?: number, visible?: boolean, onVisibleChange?: (visible: boolean) => void }

type PasswordAction = 'click' | 'hover'

export interface PasswordProps extends Omit<BaseInputProps, 'type'>,
  /* @vue-ignore */
  PasswordEmitsProps {
  inputPrefixCls?: string
  action?: PasswordAction
  visibilityToggle?: VisibilityToggle
  suffix?: VueNode
  iconRender?: (params: { visible: boolean }) => any
  iconVisible?: boolean
}

export type PasswordEmits = EmitsMap<BaseInputEmits & {
  'update:iconVisible': (visible: boolean) => void
}>
export interface PasswordEmitsProps {
  'onUpdate:iconVisible'?: PasswordEmits['update:iconVisible']
}

export interface InputPasswordRef {
  focus: (...args: Parameters<NonNullable<InputRef['focus']>>) => void
  blur: () => void
  setSelectionRange: (...args: Parameters<NonNullable<InputRef['setSelectionRange']>>) => void
  select: () => void
  input: HTMLInputElement | null
  nativeElement: HTMLElement | null
}

export interface PasswordSlots {
  prefix?: () => any
  suffix?: () => any
  addonBefore?: () => any
  addonAfter?: () => any
  clearIcon?: () => any
  default?: () => any
  iconRender?: (params: { visible: boolean }) => any
}

const defaultIconRender = (visible: boolean) => (visible ? <EyeOutlined /> : <EyeInvisibleOutlined />)

const InternalPassword = defineComponent<
  PasswordProps,
  PasswordEmits,
  string,
  SlotsType<PasswordSlots>
>(
  (props, { slots, attrs, emit, expose }) => {
    const {
      disabled: customDisabled,
      inputPrefixCls: customizeInputPrefixCls,
      variant: customizeVariant,
      bordered,
    } = toPropsRefs(props, 'disabled', 'inputPrefixCls', 'variant', 'bordered')
    const {
      getPrefixCls,
    } = useComponentBaseConfig('input', props)
    const inputPrefixCls = computed(() => getPrefixCls('input', customizeInputPrefixCls.value))
    const passwordPrefixCls = computed(() => getPrefixCls('input-password', props.prefixCls))

    const disabledContext = useDisabledContext()
    const mergedDisabled = computed(() => customDisabled.value ?? disabledContext.value)

    // `inputPassword` global config, falling back to the `input` one
    const [mergedVariant] = useVariant('inputPassword', customizeVariant, bordered, 'input')
    const getGlobalLocale = useLocaleGetter('global')

    const inputRef = shallowRef<InputRef>()
    const removePasswordTimeout = useRemovePasswordTimeout(inputRef)

    const visibilityToggle = computed<VisibilityToggle>(() => props.visibilityToggle ?? true)
    const visibilityControlled = computed(() =>
      props.iconVisible !== undefined
      || (typeof visibilityToggle.value === 'object' && visibilityToggle.value.visible !== undefined))
    const visible = shallowRef(
      props.iconVisible ?? (visibilityControlled.value ? Boolean((visibilityToggle.value as any).visible) : false),
    )

    watch([visibilityToggle, () => props.iconVisible], ([toggle, iconVisible]) => {
      if (visibilityControlled.value) {
        visible.value = iconVisible ?? Boolean((toggle as any).visible)
      }
    })

    const triggerVisibleChange = () => {
      if (mergedDisabled.value || visibilityToggle.value === false) {
        return
      }
      if (visible.value) {
        removePasswordTimeout()
      }
      const next = !visible.value
      if (!visibilityControlled.value) {
        visible.value = next
      }
      if (typeof visibilityToggle.value === 'object') {
        visibilityToggle.value.onVisibleChange?.(next)
      }
      emit('update:iconVisible', next)
    }

    const action = computed<PasswordAction>(() => props.action ?? 'click')

    const iconRender = (visible: boolean) => {
      const _iconRender = getSlotPropsFnRun(slots, props, 'iconRender', true, { visible })
      if (_iconRender) {
        return _iconRender
      }
      return defaultIconRender(visible)
    }

    const getIcon = () => {
      if (!visibilityToggle.value) {
        return null
      }
      const iconNode = iconRender(visible.value)
      const eventName = action.value === 'hover' ? 'onMouseover' : 'onClick'
      const toggle = visibilityToggle.value
      const iconTabIndex = typeof toggle === 'object' ? toggle.tabIndex : undefined
      const triggerProps = { [eventName]: () => triggerVisibleChange() }
      const { show, hide } = getGlobalLocale()
      return (
        <span
          key="passwordIcon"
          role="button"
          tabindex={mergedDisabled.value ? -1 : (iconTabIndex ?? 0)}
          class={`${passwordPrefixCls.value}-icon`}
          aria-label={visible.value ? hide : show}
          aria-disabled={mergedDisabled.value}
          aria-pressed={visible.value}
          // Prevent focused state lost
          // https://github.com/ant-design/ant-design/issues/15173
          onMousedown={(e: MouseEvent) => e.preventDefault()}
          // Prevent caret position change
          // https://github.com/ant-design/ant-design/issues/23524
          onMouseup={(e: MouseEvent) => e.preventDefault()}
          onKeydown={(e: KeyboardEvent) => {
            if (e.key === 'Enter' || e.key === ' ') {
              e.preventDefault()
              if (!e.repeat) {
                triggerVisibleChange()
              }
            }
          }}
          {...triggerProps}
        >
          {iconNode}
        </span>
      )
    }

    const handleUpdateValue = (value: any) => {
      emit('update:value', value)
    }

    const handleChange: PasswordEmits['change'] = (e) => {
      emit('change', e)
    }

    const handleFocus: PasswordEmits['focus'] = e => emit('focus', e)
    const handleBlur: PasswordEmits['blur'] = e => emit('blur', e)

    expose({
      focus: (...args: Parameters<NonNullable<InputRef['focus']>>) => inputRef.value?.focus?.(...args),
      blur: () => inputRef.value?.blur?.(),
      setSelectionRange: (...args: Parameters<NonNullable<InputRef['setSelectionRange']>>) =>
        inputRef.value?.setSelectionRange?.(...args),
      select: () => inputRef.value?.select?.(),
      input: computed(() => inputRef.value?.input ?? null),
      nativeElement: computed(() => inputRef.value?.nativeElement ?? null),
    })

    return () => {
      const rawProps = toRaw(props)
      const restInputProps = omit(rawProps, ['iconRender', 'visibilityToggle', 'action', 'suffix', 'inputPrefixCls', 'rootClass', 'prefixCls', 'iconVisible'])
      const suffixSlot = getSlotPropsFnRun(slots, props, 'suffix')
      const visibilityIcon = getIcon()
      const mergedSuffix = visibilityToggle.value && visibilityIcon
        ? (
            <>
              {visibilityIcon}
              {suffixSlot}
            </>
          )
        : suffixSlot

      return (
        <Input
          {...attrs}
          {...restInputProps}
          ref={inputRef as any}
          prefixCls={inputPrefixCls.value}
          type={visible.value ? 'text' : 'password'}
          suffix={mergedSuffix}
          disabled={mergedDisabled.value}
          variant={mergedVariant.value}
          rootClass={clsx(passwordPrefixCls.value, rawProps.rootClass, { [`${passwordPrefixCls.value}-${rawProps.size}`]: rawProps.size })}
          onChange={handleChange}
          onFocus={handleFocus}
          onBlur={handleBlur}
          onPressEnter={(e: any) => emit('pressEnter', e)}
          onClear={() => emit('clear')}
          onCompositionstart={(e: any) => emit('compositionstart', e)}
          onCompositionend={(e: any) => emit('compositionend', e)}
          onKeydown={(e: any) => emit('keydown', e)}
          onKeyup={(e: any) => emit('keyup', e)}
          v-slots={{
            ...omit(slots, ['suffix', 'iconRender']),
          }}
          {...{
            'onUpdate:value': handleUpdateValue,
          }}
        />
      )
    }
  },
  {
    name: 'AInputPassword',
    inheritAttrs: false,
  },
)

export default InternalPassword
