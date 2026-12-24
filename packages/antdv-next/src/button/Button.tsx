import type { AnchorHTMLAttributes, App, ButtonHTMLAttributes, CSSProperties, SlotsType } from 'vue'
import type { SemanticClassNamesType, SemanticStylesType } from '../_util/hooks'
import type { EmitsMap, RenderNodeFn, VueNode } from '../_util/type.ts'
import type { ComponentBaseProps } from '../config-provider/context.ts'
import type { SizeType } from '../config-provider/SizeContext'
import type { ButtonColorType, ButtonHTMLType, ButtonShape, ButtonType, ButtonVariantType } from './buttonHelper.tsx'
import { classNames } from '@v-c/util'
import useDelayState from '@v-c/util/dist/hooks/useDelayState'
import { filterEmpty } from '@v-c/util/dist/props-util'
import { omit } from 'es-toolkit'
import { toArray } from 'es-toolkit/compat'
import { computed, defineComponent, nextTick, onBeforeUnmount, onMounted, ref, shallowRef, toRaw, toRef, watch } from 'vue'
import {
  useMergeSemantic,
  useSemanticRootStyle,
  useToArr,
  useToProps,
} from '../_util/hooks'
import { getSlotPropsFnRun, toPropsRefs } from '../_util/tools'
import Wave, { useWaveTrigger } from '../_util/wave'
import { useComponentBaseConfig } from '../config-provider/context.ts'
import { useDisabledContext } from '../config-provider/DisabledContext.tsx'
import { useSize } from '../config-provider/hooks/useSize.ts'
import useVariant from '../form/hooks/useVariant'
import { useCompactItemContext } from '../space/Compact.tsx'
import {
  _ButtonVariantTypes,
  isTwoCNChar,
  isUnBorderedButtonVariant,
  spaceChildren,
} from './buttonHelper.tsx'
import DefaultLoadingIcon from './DefaultLoadingIcon.tsx'
import IconWrapper from './IconWrapper.tsx'
import useStyle from './style'
import CompactStyle from './style/compact.ts'

export type LegacyButtonType = ButtonType | 'danger'

export type ButtonSemanticName = keyof ButtonSemanticClassNames & keyof ButtonSemanticStyles

export interface ButtonSemanticClassNames {
  root?: string
  icon?: string
  content?: string
}

export interface ButtonSemanticStyles {
  root?: CSSProperties
  icon?: CSSProperties
  content?: CSSProperties
}

export type ButtonClassNamesType = SemanticClassNamesType<
  BaseButtonProps,
  ButtonSemanticClassNames
>
export type ButtonStylesType = SemanticStylesType<BaseButtonProps, ButtonSemanticStyles>

export interface BaseButtonProps extends ComponentBaseProps {
  type?: ButtonType
  color?: ButtonColorType
  variant?: ButtonVariantType
  icon?: VueNode
  iconPlacement?: 'start' | 'end'
  shape?: ButtonShape
  size?: SizeType
  disabled?: boolean
  loading?: boolean | { delay?: number, icon?: RenderNodeFn }
  ghost?: boolean
  danger?: boolean
  block?: boolean
  [key: `data-${string}`]: string
  classes?: ButtonClassNamesType
  styles?: ButtonStylesType
  autoFocus?: boolean
  // FloatButton reuse the Button as sub component,
  // But this should not consume context semantic classNames and styles.
  // Use props here to avoid context solution cost for normal usage.
  /** @private Only for internal usage. Do not use in your production */
  _skipSemantic?: boolean
}

export function convertLegacyProps(
  type?: LegacyButtonType,
): Pick<BaseButtonProps, 'danger' | 'type'> {
  if (type === 'danger') {
    return { danger: true }
  }
  if (type) {
    return { type }
  }
  return {}
}

export interface ButtonEmitsProps {
  onClick?: ButtonEmits['click']
}

export interface ButtonProps extends BaseButtonProps,
  /* @vue-ignore */
  Omit<AnchorHTMLAttributes & ButtonHTMLAttributes, 'color' | 'disabled' | 'href' | 'target' | 'type' | keyof ButtonEmitsProps>,
  /* @vue-ignore */
  ButtonEmitsProps {
  href?: string
  htmlType?: ButtonHTMLType
  target?: '_self' | '_blank' | '_parent' | '_top' | string
  autoInsertSpace?: boolean
}

interface LoadingConfigType {
  loading: boolean
  delay: number
}

function getLoadingConfig(loading: BaseButtonProps['loading']): LoadingConfigType {
  if (typeof loading === 'object' && loading) {
    let delay = loading?.delay
    delay = !Number.isNaN(delay) && typeof delay === 'number' ? delay : 0
    return {
      loading: delay <= 0,
      delay,
    }
  }

  return {
    loading: !!loading,
    delay: 0,
  }
}

type ColorVariantPairType = [color?: ButtonColorType, variant?: ButtonVariantType]

const ButtonTypeMap: Partial<Record<ButtonType, ColorVariantPairType>> = {
  default: ['default', 'outlined'],
  primary: ['primary', 'solid'],
  dashed: ['default', 'dashed'],
  // `link` is not a real color but we should compatible with it
  link: ['link' as any, 'link'],
  text: ['default', 'text'],
}

export type ButtonEmits = EmitsMap<{
  click: (e: MouseEvent) => void
}>

export interface ButtonSlots {
  default?: () => any
  icon?: () => any
  loadingIcon?: () => any
}

const defaultButtonProps = {
  iconPlacement: 'start',
  htmlType: 'button',
  autoInsertSpace: undefined,
  disabled: undefined,
  size: undefined,
} as any

const InternalCompoundedButton = defineComponent<
  ButtonProps,
  ButtonEmits,
  string,
  SlotsType<ButtonSlots>
>(
  (props = defaultButtonProps, { slots, attrs, emit }) => {
    // https://github.com/ant-design/ant-design/issues/47605
    // Compatible with original `type` behavior
    const mergedType = computed(() => props.type || 'default')
    const {
      prefixCls,
      direction,
      class: contextClassName,
      style: contextStyle,
      classes: contextClassNames,
      styles: contextStyles,
      loadingIcon: contextLoadingIcon,
      shape: contextShape,
      color: contextColor,
      autoInsertSpace: contextAutoInsertSpace,
    } = useComponentBaseConfig('button', props, ['autoInsertSpace', 'shape', 'color', 'loadingIcon'], 'btn')
    const { classes, styles } = toPropsRefs(props, 'classes', 'styles')

    const mergedShape = computed(() => props.shape || contextShape.value || 'default')
    const [contextVariant, , isVariantConfigured] = useVariant('button', toRef(() => props.variant), {
      variants: _ButtonVariantTypes,
      defaultVariant: 'outlined',
    })

    const parsedColorVariant = computed<ColorVariantPairType>(() => {
      const { color, variant, type, danger } = props
      // >>>>> Local
      // Color & Variant
      if (color && variant) {
        return [color, variant]
      }
      // Sugar syntax
      if (type || danger) {
        const colorVariantPair = ButtonTypeMap[mergedType.value] || []
        if (danger) {
          return ['danger', colorVariantPair[1]]
        }
        return colorVariantPair
      }
      if (variant === 'solid') {
        return ['primary', variant]
      }
      // >>> Context fallback
      if (contextColor?.value && isVariantConfigured.value) {
        return [contextColor.value, contextVariant.value]
      }
      if (contextVariant.value === 'solid') {
        return ['primary', contextVariant.value]
      }
      return ['default', contextVariant.value]
    })

    const mergedColorVariant = computed<ColorVariantPairType>(() => {
      const [parsedColor, parsedVariant] = parsedColorVariant.value
      if (props.ghost && parsedVariant === 'solid') {
        return [parsedColor, 'outlined']
      }
      return [parsedColor, parsedVariant]
    })

    const mergedColor = computed(() => mergedColorVariant.value[0])
    const mergedVariant = computed(() => mergedColorVariant.value[1])

    const isDanger = computed(() => mergedColor.value === 'danger')
    const mergedColorText = computed(() => isDanger.value ? 'dangerous' : mergedColor.value)
    const mergedInsertSpace = computed(() => {
      return props?.autoInsertSpace ?? contextAutoInsertSpace?.value ?? true
    })
    const [hashId, cssVarCls] = useStyle(prefixCls)
    const disabled = useDisabledContext()
    const mergedDisabled = computed(() => {
      return props?.disabled ?? disabled.value
    })

    const loadingOrDelay = computed<LoadingConfigType>(() => {
      return getLoadingConfig(props.loading)
    })
    const [innerLoading, setInnerLoading] = useDelayState(loadingOrDelay.value.loading)
    const hasTwoCNChar = shallowRef(false)
    const buttonRef = shallowRef<HTMLButtonElement | HTMLAnchorElement>()
    // Not reactive on purpose, same as the ref upstream: it must not render the button again after mount.
    // Passed as a getter, as a changed boolean would render the loading icon again on the next update.
    let isMount = true
    const getIsMount = () => isMount
    onMounted(() => {
      isMount = false
      if (props.autoFocus && buttonRef.value) {
        buttonRef.value?.focus?.()
      }
    })
    onBeforeUnmount(() => {
      isMount = true
    })
    // Update loading state
    watch(
      [() => loadingOrDelay.value.delay, () => loadingOrDelay.value.loading],
      () => {
        if (loadingOrDelay.value.delay > 0) {
          setInnerLoading(true, { ms: loadingOrDelay.value.delay })
        }
        else {
          setInnerLoading(loadingOrDelay.value.loading, true)
        }
      },
      {
        flush: 'sync',
        immediate: true,
      },
    )

    watch(
      [mergedInsertSpace, buttonRef, mergedVariant],
      async () => {
        await nextTick()
        // FIXME: for HOC usage like <FormatMessage />
        if (!buttonRef.value || !mergedInsertSpace.value) {
          return
        }
        const buttonText = buttonRef.value.textContent || ''
        const children = filterEmpty(slots?.default?.())
        const iconChildren = toArray(getSlotPropsFnRun(slots, props, 'icon'))
        const needInserted = children.length === 1 && iconChildren.length === 0 && !isUnBorderedButtonVariant(mergedVariant.value)
        if (needInserted && isTwoCNChar(buttonText.trim())) {
          if (!hasTwoCNChar.value) {
            hasTwoCNChar.value = true
          }
        }
        else if (hasTwoCNChar.value) {
          hasTwoCNChar.value = false
        }
      },
      {
        immediate: true,
      },
    )

    // ========================= Events =========================
    const handleClick = (e: MouseEvent) => {
      // FIXME: https://github.com/ant-design/ant-design/issues/30207
      if (innerLoading.value || mergedDisabled.value) {
        e.preventDefault()
        return
      }
      emit('click', e)
    }

    // ========================== Size ==========================
    const { compactSize, compactItemClassnames } = useCompactItemContext(prefixCls, direction)

    const sizeClassNameMap = { large: 'lg', small: 'sm', middle: undefined, medium: undefined }
    const sizeFullName = useSize<SizeType>(ctxSize => (props?.size ?? compactSize.value ?? ctxSize) as SizeType)
    const mergedIconPlacement = computed(() => props?.iconPlacement ?? 'start')
    // =========== Merged Props for Semantic ===========
    const mergedProps = computed(() => {
      return {
        ...props,
        type: mergedType.value,
        color: mergedColor.value,
        variant: mergedVariant.value,
        danger: isDanger.value,
        shape: mergedShape.value,
        size: sizeFullName.value,
        disabled: mergedDisabled.value,
        loading: innerLoading.value,
        iconPlacement: mergedIconPlacement.value,
      }
    })
    // ========================= Style ==========================
    const contextStyleRoot = useSemanticRootStyle(contextStyle)
    const [mergedClassNames, mergedStyles] = useMergeSemantic<
      ButtonClassNamesType,
      ButtonStylesType,
      ButtonProps
    >(
      useToArr(...(props._skipSemantic ? [ref(), classes] : [contextClassNames, classes])),
      useToArr(...(props._skipSemantic ? [ref(), styles] : [contextStyles, contextStyleRoot as any, styles])),
      useToProps(mergedProps),
    )

    // ========================== Class =========================
    // Only `icon-only` depends on the slots. The rest is split around it to keep the order.
    // `attrs` is tracked by Vue, so a changed class is picked up here as well.
    const mergedCls = computed(() => {
      const cls = prefixCls.value
      const sizeCls = sizeFullName.value ? (sizeClassNameMap?.[sizeFullName.value] ?? '') : ''
      return [
        classNames(cls, hashId.value, cssVarCls.value, {
          [`${cls}-${mergedShape.value}`]: mergedShape.value !== 'default' && mergedShape.value,
          // Compatible with versions earlier than 5.21.0
          [`${cls}-${mergedType.value}`]: mergedType.value,
          [`${cls}-dangerous`]: props.danger,

          [`${cls}-color-${mergedColorText.value}`]: mergedColorText.value,
          [`${cls}-variant-${mergedVariant.value}`]: mergedVariant.value,
          [`${cls}-${sizeCls}`]: sizeCls,
        }),
        classNames(
          {
            [`${cls}-background-ghost`]: props.ghost && !isUnBorderedButtonVariant(mergedVariant.value),
            [`${cls}-loading`]: innerLoading.value,
            [`${cls}-two-chinese-chars`]: hasTwoCNChar.value && mergedInsertSpace.value && !innerLoading.value,
            [`${cls}-block`]: props.block,
            [`${cls}-rtl`]: direction.value === 'rtl',
            [`${cls}-icon-end`]: mergedIconPlacement.value === 'end',
          },
          compactItemClassnames.value,
          (attrs as any).class,
          props.rootClass,
          contextClassName.value,
          mergedClassNames.value.root,
        ),
      ] as const
    })

    // ========================== Wave ==========================
    // Text and link buttons have no wave, and links never use it. When one of them turns into
    // a bordered button later, `Wave` is rendered around it.
    const ownWave = props.href === undefined && !isUnBorderedButtonVariant(mergedVariant.value)
    const waveRef = ownWave
      ? useWaveTrigger({
          component: 'Button',
          disabled: () => innerLoading.value || isUnBorderedButtonVariant(mergedVariant.value),
        })
      : undefined
    const setButtonRef = (el: any) => {
      buttonRef.value = el
      waveRef?.(el)
    }

    return () => {
      const rawProps = toRaw(props)
      const { loading } = rawProps
      const iconChildren = getSlotPropsFnRun(slots, props, 'icon')
      const hasIcon = !!iconChildren
      const iconType = innerLoading.value ? 'loading' : hasIcon
      const children = filterEmpty(slots?.default?.())
      const needInserted = children.length === 1 && !hasIcon && !isUnBorderedButtonVariant(mergedVariant.value)
      const kids = children.length
        ? spaceChildren(
            children,
            needInserted && mergedInsertSpace.value,
            mergedStyles.value.content,
            mergedClassNames.value.content,
          )
        : null

      const [leadingCls, trailingCls] = mergedCls.value
      const cls = classNames(
        leadingCls,
        !children.length && !!iconType && `${prefixCls.value}-icon-only`,
        trailingCls,
      )

      const fullStyle: any[] = [
        mergedStyles.value.root,
        (attrs as any).style,
      ]
      const iconSharedProps = {
        class: mergedClassNames.value.icon,
        style: mergedStyles.value.icon,
      }

      /**
       * Extract icon node.
       * If there is a custom icon and not in loading state: show custom icon
       */
      const iconWrapperElement = (child: any) => (
        <IconWrapper prefixCls={prefixCls.value} {...iconSharedProps}>
          {child}
        </IconWrapper>
      )

      // Resolve merged loading icon: slot > loading.icon > context loadingIcon
      const slotLoadingIcon = getSlotPropsFnRun(slots, {}, 'loadingIcon')
      const propLoadingIcon = loading && typeof loading === 'object' && loading.icon
        ? (typeof loading.icon === 'function' ? loading.icon() : loading.icon)
        : null
      const contextLoadingIconNode = getSlotPropsFnRun({}, {
        loadingIcon: contextLoadingIcon.value,
      }, 'loadingIcon')
      const mergedLoadingIcon = slotLoadingIcon || propLoadingIcon || contextLoadingIconNode

      /**
       * Using if-else statements can improve code readability without affecting future expansion.
       */
      let iconNode: any
      if (hasIcon && !innerLoading.value) {
        iconNode = iconWrapperElement(iconChildren)
      }
      else if (innerLoading.value && mergedLoadingIcon) {
        iconNode = iconWrapperElement(mergedLoadingIcon)
      }
      else {
        // A single object without merging, so the icon does not render again when nothing changed
        const loadingIconProps = {
          existIcon: hasIcon,
          prefixCls: prefixCls.value,
          loading: innerLoading.value,
          isMount: getIsMount,
          ...iconSharedProps,
        }
        iconNode = <DefaultLoadingIcon {...loadingIconProps} />
      }
      const mergedHref = rawProps.href
      const htmlType = rawProps.htmlType ?? 'button'

      if (mergedHref !== undefined) {
        const customTabIndex = (attrs as any).tabindex ?? (attrs as any).tabIndex
        return (
          <a
            {...omit(attrs, ['class', 'style', 'tabindex', 'tabIndex'])}
            ref={buttonRef as any}
            class={[cls, { [`${prefixCls.value}-disabled`]: mergedDisabled.value }]}
            style={fullStyle}
            href={mergedDisabled.value ? undefined : mergedHref}
            onClick={handleClick}
            target={rawProps.target}
            tabindex={mergedDisabled.value ? -1 : (customTabIndex ?? 0)}
            aria-disabled={mergedDisabled.value}
          >
            {iconNode}
            {kids}
          </a>
        )
      }

      let buttonNodes = (
        <button
          {...omit(attrs, ['class', 'style'])}
          ref={setButtonRef}
          type={htmlType}
          class={cls}
          style={fullStyle}
          onClick={handleClick}
          disabled={mergedDisabled.value}
        >
          {iconNode}
          {kids}
          {compactItemClassnames.value ? <CompactStyle prefixCls={prefixCls.value} /> : null}
        </button>
      )
      if (!waveRef && !isUnBorderedButtonVariant(mergedVariant.value)) {
        buttonNodes = <Wave component="Button" disabled={innerLoading.value}>{buttonNodes}</Wave>
      }
      return buttonNodes
    }
  },
  {
    name: 'AButton',
    inheritAttrs: false,
  },
)
type CompoundedComponent = typeof InternalCompoundedButton & {
  /** @internal */
  __ANT_BUTTON: boolean
}

const Button = InternalCompoundedButton as CompoundedComponent

Button.__ANT_BUTTON = true

;(Button as any).install = (app: App) => {
  app.component(InternalCompoundedButton.name, Button)
}

export default Button
