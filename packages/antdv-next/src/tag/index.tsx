import type { LiteralUnion } from '@v-c/util/dist/type'
import type { App, CSSProperties, SlotsType } from 'vue'
import type { PresetColorType, PresetStatusColorType } from '../_util/colors.ts'
import type { SemanticClassNamesType, SemanticStylesType } from '../_util/hooks'
import type { ClosableType } from '../_util/hooks/useClosable.tsx'
import type { EmitsMap, VueNode } from '../_util/type.ts'
import type { ComponentBaseProps } from '../config-provider/context.ts'
import { classNames } from '@v-c/util'
import { filterEmpty } from '@v-c/util/dist/props-util'
import { computed, createVNode, defineComponent, shallowRef, toRaw } from 'vue'
import { pureAttrs, useMergeSemantic, useSemanticRootStyle, useToArr, useToProps } from '../_util/hooks'
import useClosable, { pickClosable } from '../_util/hooks/useClosable.tsx'
import { useTrackedSlots } from '../_util/hooks/useTrackedSlots'
import { normalizeStyle } from '../_util/styleUtils'
import { getSlotPropsFnRun, toPropsRefs } from '../_util/tools.ts'
import { replaceElement } from '../_util/vueNode.ts'
import Wave from '../_util/wave'
import { useComponentBaseConfig, useConfig } from '../config-provider/context.ts'
import { useDisabledContext } from '../config-provider/DisabledContext.tsx'
import { useConfigField } from '../config-provider/hooks/useConfigField.ts'
import useVariant from '../form/hooks/useVariant'
import CheckableTag from './CheckableTag.tsx'
import CheckableTagGroup from './CheckableTagGroup.tsx'
import useColor from './hooks/useColor.ts'
import useStyle from './style'
import PresetCmp from './style/presetCmp.ts'
import StatusCmp from './style/statusCmp.ts'

export type {
  CheckableTagEmits,
  CheckableTagEmitsProps,
  CheckableTagProps,
  CheckableTagSlots,
} from './CheckableTag.tsx'
export type {
  CheckableTagGroupEmits,
  CheckableTagGroupEmitsProps,
  CheckableTagGroupProps,
  CheckableTagGroupRef,
  CheckableTagOption,
} from './CheckableTagGroup.tsx'

export type TagSemanticName = keyof TagSemanticClassNames & keyof TagSemanticStyles

export interface TagSemanticClassNames {
  root?: string
  icon?: string
  content?: string
  close?: string
}

export interface TagSemanticStyles {
  root?: CSSProperties
  icon?: CSSProperties
  content?: CSSProperties
  close?: CSSProperties
}

export type TagClassNamesType = SemanticClassNamesType<TagProps, TagSemanticClassNames>

export type TagStylesType = SemanticStylesType<TagProps, TagSemanticStyles>

export interface TagProps extends ComponentBaseProps,
  /* @vue-ignore */
  TagEmitsProps {
  color?: LiteralUnion<PresetColorType | PresetStatusColorType>
  /** Configure the close button and its accessibility attributes. */
  closable?: ClosableType
  closeIcon?: VueNode
  icon?: VueNode
  onClick?: (e: MouseEvent) => void
  href?: string
  target?: string
  disabled?: boolean
  bordered?: boolean
  styles?: TagStylesType
  classes?: TagClassNamesType
  variant?: 'filled' | 'solid' | 'outlined'
}

export interface TagRef {
  tagRef: HTMLElement
}

export interface TagSlots {
  default?: () => any
  icon?: () => any
  closeIcon?: () => any
}

export type TagEmits = EmitsMap<{
  close: (ev: MouseEvent) => void
}>
export interface TagEmitsProps {
  onClose?: TagEmits['close']
}

const defaultProps: Partial<TagProps> = {
  bordered: true,
  closable: undefined,
}
const InternalTag = defineComponent<
  TagProps,
  TagEmits,
  string,
  SlotsType<TagSlots>
>(
  (props = defaultProps, { slots, attrs, emit, expose }) => {
    const trackedSlots = useTrackedSlots(slots)
    const contextTag = useConfigField(useConfig(), 'tag')
    const {
      prefixCls,
      direction,
      class: contextClassName,
      style: contextStyle,
      classes: contextClassNames,
      styles: contextStyles,
    } = useComponentBaseConfig('tag', props)
    const { variant, href, target, disabled: customDisabled, color, bordered, classes, styles } = toPropsRefs(props, 'classes', 'styles', 'variant', 'href', 'target', 'disabled', 'color', 'bordered')
    const [hashId, cssVarCls] = useStyle(prefixCls)

    // ====================== Colors ======================
    const [contextVariant] = useVariant('tag', undefined, {
      variants: ['filled', 'solid', 'outlined'],
      defaultVariant: 'filled',
    })
    const [mergedVariant, mergedColor, isPreset, isStatus, customTagStyle] = useColor(
      { bordered, variant, color },
      contextVariant,
    )

    const isInternalColor = computed(() => isPreset.value || isStatus.value)
    // ===================== Disabled =====================
    const disabled = useDisabledContext()
    const mergedDisabled = computed(() => customDisabled?.value ?? disabled.value)
    const visible = shallowRef(true)
    const tagRef = shallowRef<HTMLElement>()
    // =========== Merged Props for Semantic ===========
    const mergedProps = computed(() => {
      return {
        ...props,
        color: mergedColor?.value,
        variant: mergedVariant?.value,
        disabled: mergedDisabled?.value,
      } as TagProps
    })

    // ====================== Styles ======================
    const contextStyleRoot = useSemanticRootStyle(contextStyle)

    const [mergedClassNames, mergedStyles] = useMergeSemantic<
      TagClassNamesType,
      TagStylesType,
      TagProps
    >(
      useToArr(contextClassNames, classes),
      useToArr(contextStyles, contextStyleRoot as any, styles),
      useToProps(mergedProps),
    )
    expose({ tagRef })

    const triggerClose = (e: MouseEvent | KeyboardEvent) => {
      if (mergedDisabled.value) {
        return
      }
      e.stopPropagation()
      emit('close', e as MouseEvent)
      if (e.defaultPrevented) {
        return
      }
      if (href.value) {
        e.preventDefault()
      }
      visible.value = false
    }

    const handleCloseKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Enter' || e.key === ' ') {
        e.preventDefault()
        if (!e.repeat) {
          ;(e.currentTarget as HTMLElement)?.click()
        }
      }
    }

    const closableInfo = useClosable(
      computed(() => ({
        closable: props.closable,
        closeIcon: getSlotPropsFnRun(trackedSlots, props, 'closeIcon', false),
      })) as any,
      pickClosable(contextTag as any) as any,
      computed(() => {
        return {
          closable: false,
          closeIconRender(iconNode) {
            const replacement = (
              <span
                role="button"
                tabindex={mergedDisabled.value ? -1 : 0}
                aria-disabled={mergedDisabled.value || undefined}
                class={classNames(`${prefixCls.value}-close-icon`, mergedClassNames.value?.close)}
                style={mergedStyles.value?.close}
                onClick={triggerClose}
                onKeydown={handleCloseKeyDown}
              >
                {iconNode}
              </span>
            )
            return replaceElement(iconNode, replacement, (originProps) => {
              return {
                onClick(e: MouseEvent) {
                  originProps?.onClick?.(e)
                  triggerClose(e)
                },
                onKeydown(e: KeyboardEvent) {
                  originProps?.onKeydown?.(e)
                  if (!e.defaultPrevented) {
                    handleCloseKeyDown(e)
                  }
                },
                role: 'button',
                // camelCase is required when the close icon is an icon component
                // like CloseOutlined — AntdIcon declares `tabIndex` as a typed
                // prop and renders `<span tabindex={iconTabIndex}>` after its
                // attr spread, so a lowercase `tabindex` lands only in attrs
                // and is then overridden back to `-1` by that hardcoded
                // assignment. `tabIndex` flows into the component prop and
                // drives `iconTabIndex` directly. Vue normalizes camelCase to
                // the lowercase HTML attribute for plain <span> close icons too.
                tabIndex: mergedDisabled.value ? -1 : 0,
                'aria-disabled': mergedDisabled.value || undefined,
                class: classNames(
                  originProps?.class,
                  `${prefixCls.value}-close-icon`,
                  mergedClassNames.value?.close,
                ),
                style: { ...(originProps?.style as any), ...mergedStyles.value?.close },
              }
            })
          },
        }
      }),
    )

    const tagStyle = computed(() => {
      let nextTagStyle: any = { ...mergedStyles.value?.root, ...(normalizeStyle((attrs as any).style) || {}) }
      if (!mergedDisabled.value) {
        nextTagStyle = { ...customTagStyle.value, ...nextTagStyle }
      }
      return nextTagStyle as CSSProperties
    })

    // `attrs` is tracked by Vue, so a changed class is picked up here as well
    const tagClassName = computed(() => classNames(
      prefixCls.value,
      contextClassName.value,
      mergedClassNames.value.root,
      `${prefixCls.value}-${mergedVariant.value}`,
      {
        [`${prefixCls.value}-${mergedColor.value}`]: isInternalColor.value,
        [`${prefixCls.value}-hidden`]: !visible.value,
        [`${prefixCls.value}-rtl`]: direction.value === 'rtl',
        [`${prefixCls.value}-disabled`]: mergedDisabled.value,
      },
      (attrs as any).class,
      props.rootClass,
      hashId.value,
      cssVarCls.value,
    ))

    return () => {
      const rawProps = toRaw(props)
      const children = filterEmpty(slots?.default?.())
      // ====================== Render ======================
      const isNeedWave = (children.length === 1 && children[0].type === 'a') || typeof rawProps.onClick === 'function'
      const iconNode = getSlotPropsFnRun(slots, props, 'icon')
      let iconNodes = iconNode
      if (iconNode) {
        iconNodes = createVNode(iconNode, {
          class: mergedClassNames.value?.icon,
          style: mergedStyles.value?.icon,
        })
      }

      const kids = iconNodes
        ? (
            <>
              {iconNodes}
              {children.length > 0 && (
                <span
                  class={mergedClassNames.value.content}
                  style={mergedStyles.value.content}
                >
                  {children}
                </span>
              )}
            </>
          )
        : children
      const TagWrapper = href.value ? 'a' : 'span'

      const mergedCloseIcon = closableInfo.value?.[1]
      const isDisabled = mergedDisabled.value
      const tagProps: Record<string, any> = {
        ...pureAttrs(attrs),
        class: tagClassName.value,
        style: tagStyle.value,
        href: isDisabled ? undefined : href.value,
        target: target.value,
        onClick: isDisabled ? undefined : rawProps.onClick,
      }
      if (href.value && isDisabled) {
        tagProps['aria-disabled'] = true
      }
      const tagNode = (
        <TagWrapper ref={tagRef} {...tagProps}>
          {kids}
          {mergedCloseIcon}
          {isPreset.value && <PresetCmp key="preset" prefixCls={prefixCls.value} />}
          {isStatus.value && <StatusCmp key="status" prefixCls={prefixCls.value} />}
        </TagWrapper>
      )
      return isNeedWave ? <Wave component="Tag">{tagNode}</Wave> : tagNode
    }
  },
  {
    name: 'ATag',
    inheritAttrs: false,
  },
)

const Tag = InternalTag as typeof InternalTag & {
  CheckableTag: typeof CheckableTag
}

Tag.CheckableTag = CheckableTag

;(Tag as any).install = (app: App) => {
  app.component(InternalTag.name, Tag)
  app.component(CheckableTag.name, CheckableTag)
  app.component(CheckableTagGroup.name, CheckableTagGroup)
}
export {
  CheckableTag,
  CheckableTagGroup,
}

export default Tag
