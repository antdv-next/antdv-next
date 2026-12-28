import type { StepsProps as VcStepsProps } from '@v-c/steps'
import type { App, CSSProperties, SlotsType } from 'vue'
import type { SemanticClassNamesType, SemanticStylesType } from '../_util/hooks'
import type { EmitsMap, VueNode } from '../_util/type'
import type { SizeType } from '../config-provider/SizeContext.tsx'
import { CheckOutlined, CloseOutlined } from '@antdv-next/icons'
import VcSteps from '@v-c/steps'
import { useUnstableProvider } from '@v-c/steps/dist/UnstableContext.js'
import { clsx } from '@v-c/util'
import { computed, defineComponent, getCurrentInstance, ref, toRaw, toRef } from 'vue'
import { getAttrStyleAndClass, useMergeSemantic, useSemanticRootStyle, useToArr, useToProps } from '../_util/hooks'
import { isRenderable } from '../_util/is'
import { getSlotPropsFnRun, toPropsRefs } from '../_util/tools'
import { cloneIfVNode, getVNode } from '../_util/vueNode'
import { devUseWarning, isDev } from '../_util/warning'
import Wave from '../_util/wave'
import { TARGET_CLS } from '../_util/wave/interface'
import { useComponentBaseConfig } from '../config-provider/context'
import { useSize } from '../config-provider/hooks/useSize'
import useVariant from '../form/hooks/useVariant'
import useBreakpoint from '../grid/hooks/useBreakpoint'
import { genCssVar } from '../theme/util/genStyleUtils'
import Tooltip from '../tooltip'
import { provideInternalContext, useInternalContext } from './context'
import PanelArrow from './PanelArrow'
import ProgressIcon from './ProgressIcon'
import useStyle from './style'
import useDisplaySteps from './useDisplaySteps'

type RcIconRenderTypeInfo = Parameters<NonNullable<VcStepsProps['iconRender']>>[1]

export type IconRenderType = (params: { oriNode: any, info: Pick<RcIconRenderTypeInfo, 'index' | 'active' | 'item' | 'components'> }) => any

export type StepsSemanticName = keyof StepsSemanticClassNames & keyof StepsSemanticStyles

export interface StepsSemanticClassNames {
  root?: string
  item?: string
  itemWrapper?: string
  itemIcon?: string
  itemSection?: string
  itemHeader?: string
  itemTitle?: string
  itemSubtitle?: string
  itemContent?: string
  itemRail?: string
}

export interface StepsSemanticStyles {
  root?: CSSProperties
  item?: CSSProperties
  itemWrapper?: CSSProperties
  itemIcon?: CSSProperties
  itemSection?: CSSProperties
  itemHeader?: CSSProperties
  itemTitle?: CSSProperties
  itemSubtitle?: CSSProperties
  itemContent?: CSSProperties
  itemRail?: CSSProperties
}

export type StepsClassNamesType = SemanticClassNamesType<StepsProps, StepsSemanticClassNames>

export type StepsStylesType = SemanticStylesType<StepsProps, StepsSemanticStyles>

export interface StepItem {
  key?: PropertyKey
  class?: string
  style?: CSSProperties
  classes?: NonNullable<VcStepsProps['items']>[number]['classNames']
  styles?: NonNullable<VcStepsProps['items']>[number]['styles']

  /** @deprecated Please use `content` instead */
  description?: VueNode
  content?: VueNode
  icon?: VueNode
  onClick?: (e: MouseEvent) => void
  status?: 'wait' | 'process' | 'finish' | 'error'
  disabled?: boolean
  title?: VueNode
  subTitle?: VueNode
}

export type ProgressDotRender = (
  params: {
    iconDot: any
    info: {
      index: number
      status: NonNullable<VcStepsProps['status']>
      title: any
      /** @deprecated Please use `content` instead. */
      description: any
      content: any
    }
  },
) => any

export interface BaseStepsProps {
  // Style
  rootClass?: string
  classes?: StepsClassNamesType
  styles?: StepsStylesType
  variant?: 'filled' | 'outlined'
  size?: Exclude<SizeType, 'large'> | 'default'

  // Layout
  type?: 'default' | 'navigation' | 'inline' | 'panel' | 'dot'
  /** @deprecated Please use `orientation` instead. */
  direction?: 'horizontal' | 'vertical'
  orientation?: 'horizontal' | 'vertical'
  /** @deprecated Please use `titlePlacement` instead. */
  labelPlacement?: 'horizontal' | 'vertical'
  titlePlacement?: 'horizontal' | 'vertical'
  /** @deprecated Please use `type` and `iconRender` instead. */
  progressDot?: boolean | ProgressDotRender
  responsive?: boolean
  ellipsis?: boolean
  /**
   * Maximum number of step items to display (`>= 3`).
   * Hidden step ranges are collapsed into disabled ellipsis steps.
   */
  maxCount?: number

  /**
   * Set offset cell, only work when `type` is `inline`.
   */
  offset?: number

  // Data
  current?: number
  initial?: number
  items?: StepItem[]
  percent?: number
  status?: 'wait' | 'process' | 'finish' | 'error'

  // Render
  iconRender?: IconRenderType
}

export interface StepsProps extends BaseStepsProps,
  /* @vue-ignore */
  StepsEmitsProps {
  prefixCls?: string
}

export type StepsEmits = EmitsMap<{
  'update:current': (current: number) => void
  'change': (current: number) => void
}>
export interface StepsEmitsProps {
  'onUpdate:current'?: StepsEmits['update:current']
  'onChange'?: StepsEmits['change']
}

const waveEffectClassNames: StepsProps['classes'] = {
  itemIcon: TARGET_CLS,
}

export interface StepsSlots {
  default: () => any
  iconRender?: IconRenderType
}

const itemNodeKeys = ['title', 'subTitle', 'description', 'content'] as const

/** @v-c/steps renders these fields as they are, so run render functions first. */
function resolveItemNodes(item: StepItem): StepItem {
  const fnKeys = itemNodeKeys.filter(key => typeof item[key] === 'function')
  if (!fnKeys.length) {
    return item
  }
  const resolved: Record<string, any> = { ...item }
  fnKeys.forEach((key) => {
    resolved[key] = getVNode(item[key])
  })
  return resolved
}

const defaults = {
  responsive: true,
  offset: 0,
  current: 0,
} as any

const Steps = defineComponent<
  StepsProps,
  StepsEmits,
  string,
  SlotsType<StepsSlots>
>(
  (props = defaults, { slots, attrs, emit }) => {
    const instance = getCurrentInstance()
    const internalContent = useInternalContext()
    // Only the Steps rendered by Timeline is internal, not the ones inside its content
    provideInternalContext(ref(null))
    if (!internalContent.value) {
      useUnstableProvider({})
    }
    const {
      direction: rtlDirection,
      class: stepsContextClassName,
      style: stepsContextStyle,
      classes: stepsContextClassNames,
      styles: stepsContextStyles,
      prefixCls,
      rootPrefixCls,
    } = useComponentBaseConfig('steps', props)
    // Timeline renders Steps internally and applies its own ConfigProvider config
    const contextClassName = computed(() => internalContent.value ? undefined : stepsContextClassName.value)
    const contextStyle = computed(() => internalContent.value ? undefined : stepsContextStyle.value)
    const contextClassNames = computed(() => internalContent.value ? undefined : stepsContextClassNames.value)
    const contextStyles = computed(() => internalContent.value ? undefined : stepsContextStyles.value)
    const { size, items, responsive, type, classes, styles } = toPropsRefs(props, 'size', 'items', 'responsive', 'type', 'classes', 'styles')
    const [mergedVariant] = useVariant('steps', toRef(() => props.variant), {
      variants: ['filled', 'outlined'],
      defaultVariant: 'filled',
    })
    const components = computed(() => {
      return {
        root: internalContent.value?.rootComponent,
        item: internalContent.value?.itemComponent,
      }
    })

    const itemIconCls = computed(() => `${prefixCls.value}-item-icon`)
    const [hashId, cssVarCls] = useStyle(prefixCls)
    const varName = computed(() => genCssVar(rootPrefixCls.value, 'cmp-steps')[0])
    // ============================= Size =============================
    const mergedSize = useSize(size)

    // ============================= Item =============================
    const mergedItems = computed(() => (items.value || []).filter(Boolean))

    // ========================== Max Count ==========================
    const mergedCurrent = computed(() => props.current ?? 0)
    const mergedInitial = computed(() => props.initial ?? 0)
    const mergedMaxCount = computed(() => props.maxCount)
    const { canApplyMaxCount, displaySteps, mappedDisplayCurrent, displayItems } = useDisplaySteps(
      mergedItems,
      mergedCurrent,
      mergedInitial,
      mergedMaxCount,
      prefixCls,
    )

    // ============================ Layout ============================
    const breakpoint = useBreakpoint(responsive as any)
    const xs = computed(() => breakpoint.value?.xs)

    const mergedType = computed(() => {
      if (type.value && type.value !== 'default') {
        return type.value
      }
      if (props.progressDot) {
        return 'dot'
      }
      return type.value
    })
    const isInline = computed(() => mergedType.value === 'inline')
    const isDot = computed(() => mergedType.value === 'dot' || mergedType.value === 'inline')

    const mergedOrientation = computed(() => {
      const nextOrientation = props.orientation || props.direction
      if (mergedType.value === 'panel') {
        return 'horizontal'
      }
      return (responsive.value && xs.value) || nextOrientation === 'vertical' ? 'vertical' : 'horizontal'
    })

    const mergedTitlePlacement = computed(() => {
      if (isDot.value || mergedOrientation.value === 'vertical') {
        return mergedOrientation.value === 'vertical' ? 'horizontal' : 'vertical'
      }
      if (type.value === 'navigation') {
        return 'horizontal'
      }
      return props.titlePlacement || props.labelPlacement || 'horizontal'
    })

    // ========================== Percentage ==========================
    const mergedPercent = computed(() => isInline.value ? undefined : props?.percent)

    // =========== Merged Props for Semantic ===========
    const mergedProps = computed(() => {
      return {
        ...props,
        variant: mergedVariant.value,
        size: mergedSize.value,
        type: mergedType.value,
        orientation: mergedOrientation.value,
        titlePlacement: mergedTitlePlacement.value,
        percent: mergedPercent.value,
      } as StepsProps
    })

    // ============================ Styles ============================
    const contextStyleRoot = useSemanticRootStyle(contextStyle)
    const styleRoot = useSemanticRootStyle(computed(() => (attrs as any).style as CSSProperties | undefined))

    const [mergedClassNames, mergedStyles] = useMergeSemantic<
      StepsClassNamesType,
      StepsStylesType,
      StepsProps
    >(
      useToArr(computed(() => waveEffectClassNames), contextClassNames, classes),
      useToArr(contextStyles, contextStyleRoot as any, styles, styleRoot as any),
      useToProps(mergedProps),
    )

    // =========================== Warning ============================
    if (isDev) {
      const { labelPlacement, progressDot, direction } = props
      const warning = devUseWarning('Steps')

      warning.deprecated(props.size !== 'default', 'size="default"', 'size="medium"')
      warning.deprecated(!labelPlacement, 'labelPlacement', 'titlePlacement')
      warning.deprecated(!progressDot, 'progressDot', 'type="dot"')
      warning.deprecated(!direction, 'direction', 'orientation')
      warning.deprecated(
        mergedItems.value.every(item => !item.description),
        'items.description',
        'items.content',
      )
      warning(
        props.maxCount === undefined || props.maxCount >= 3,
        'usage',
        '`maxCount` should be greater than or equal to 3.',
      )
    }
    return () => {
      const rawProps = toRaw(props)
      const variant = mergedVariant.value
      const {
        variant: _variant,
        offset,
        ellipsis,
        rootClass,
        classes: _classes,
        size: _size,
        type: _type,
        direction: _direction,
        labelPlacement: _labelPlacement,
        progressDot: _progressDot,
        responsive: _responsive,
        percent: _percent,
        current: _current,
        initial: _initial,
        maxCount: _maxCount,
        ...restProps
      } = rawProps
      const { className, restAttrs } = getAttrStyleAndClass(attrs)
      // const icon = getSlotPropsFnRun(slots,props,"icon")
      const iconRender = slots?.iconRender || rawProps?.iconRender

      // Progress Dot Render function
      const legacyProgressDotRenderFn = () => {
        return mergedType.value === 'dot' && typeof props.progressDot === 'function' ? props.progressDot : undefined
      }
      const legacyProgressDotRender = legacyProgressDotRenderFn()
      // ============================= Icon =============================
      const internalIconRender: VcStepsProps['iconRender'] = (_, info) => {
        const {
          index,
          item,
          active,
          components: { Icon: StepIcon },
        } = info

        const originIndex = displaySteps.value[index]?.originIndex
        const mappedIndex = originIndex !== undefined && originIndex >= 0 ? mergedInitial.value + originIndex : index

        const { status, icon } = item

        let iconContent: any
        if (isDot.value || isRenderable(icon)) {
          // The same item may move to another position
          iconContent = cloneIfVNode(icon)
        }
        else {
          switch (status) {
            case 'finish':
              iconContent = <CheckOutlined class={`${itemIconCls.value}-finish`} />
              break
            case 'error':
              iconContent = <CloseOutlined class={`${itemIconCls.value}-error`} />
              break
            default:{
              let numNode = <span class={`${itemIconCls.value}-number`}>{mappedIndex + 1}</span>
              if (status === 'process' && mergedPercent.value !== undefined) {
                numNode = (
                  <ProgressIcon
                    prefixCls={prefixCls.value}
                    rootPrefixCls={rootPrefixCls.value}
                    percent={mergedPercent.value}
                  >
                    {numNode}
                  </ProgressIcon>
                )
              }
              iconContent = numNode
            }
          }
        }

        let iconNode = <StepIcon>{iconContent}</StepIcon>

        // Custom Render Props
        if (iconRender) {
          iconNode = iconRender({
            oriNode: iconNode,
            info: {
              index: mappedIndex,
              active,
              item,
              components: {
                Icon: StepIcon,
              },
            },
          })
        }
        else if (typeof legacyProgressDotRender === 'function') {
          iconNode = legacyProgressDotRender({
            iconDot: iconNode,
            info: {
              index: mappedIndex,
              ...(item as any),
            },
          })
        }
        return iconNode
      }

      // ============================ Custom ============================
      const vnodeProps = instance?.vnode?.props
      const hasChangeListener = !!(
        vnodeProps?.onChange
        || vnodeProps?.onChangeOnce
        || vnodeProps?.['onUpdate:current']
        || vnodeProps?.['onUpdate:currentOnce']
      )
      const itemRender: VcStepsProps['itemRender'] = (itemNode, itemInfo) => {
        let content = itemNode
        if (isInline.value) {
          // Read the source item, so a render function gives the tooltip its own nodes
          const { content: sourceContent, description } = displayItems.value[itemInfo.index]!
          const itemContent = getSlotPropsFnRun({}, { content: sourceContent ?? description }, 'content')
          if (itemContent) {
            content = (
              <Tooltip destroyOnHidden title={itemContent}>
                {itemNode}
              </Tooltip>
            )
          }
        }

        return (
          <Wave
            component="Steps"
            disabled={itemInfo.item.disabled || !hasChangeListener}
            colorSource={variant === 'filled' ? 'color' : null}
          >
            {content}
          </Wave>
        )
      }

      const itemWrapperRender: VcStepsProps['itemWrapperRender'] = mergedType.value === 'panel'
        ? (itemNode) => {
            return (
              <>
                {itemNode}
                <PanelArrow prefixCls={prefixCls.value} />
              </>
            )
          }
        : undefined

      // ============================ Styles ============================
      const mergedStyle = {
        [varName.value('items-offset')]: `${offset}`,
      }

      const stepsClassName = clsx(
        contextClassName.value,
        `${prefixCls.value}-${variant}`,
        {
          [`${prefixCls.value}-${mergedType.value}`]: mergedType.value !== 'dot' ? mergedType.value : false,
          [`${prefixCls.value}-rtl`]: rtlDirection.value === 'rtl',
          [`${prefixCls.value}-dot`]: isDot.value,
          [`${prefixCls.value}-ellipsis`]: ellipsis,
          [`${prefixCls.value}-max-count`]: canApplyMaxCount.value,
          [`${prefixCls.value}-with-progress`]: mergedPercent.value !== undefined,
          [`${prefixCls.value}-small`]: mergedSize.value === 'small',
        },
        className,
        rootClass,
        hashId.value,
        cssVarCls.value,
      )

      // ============================ Render ============================
      return (
        <VcSteps
          {...restProps}
          {...restAttrs}
          // Style
          prefixCls={prefixCls.value}
          className={stepsClassName}
          style={mergedStyle}
          classNames={mergedClassNames.value}
          styles={mergedStyles.value as any}
          // Layout
          orientation={mergedOrientation.value}
          titlePlacement={mergedTitlePlacement.value}
          components={components.value}
          // Data
          initial={0}
          current={mappedDisplayCurrent.value}
          items={displayItems.value.map(resolveItemNodes) as any}
          onChange={hasChangeListener
            ? (displayCurrent) => {
                const target = displaySteps.value[displayCurrent]
                const originIndex = target && target.originIndex >= 0 ? target.originIndex : displayCurrent
                const next = mergedInitial.value + originIndex
                emit('change', next)
                emit('update:current', next)
              }
            : undefined}
          // Render
          iconRender={internalIconRender}
          itemRender={itemRender}
          itemWrapperRender={itemWrapperRender}
        />
      )
    }
  },
  {
    name: 'ASteps',
    inheritAttrs: false,
  },
)

;(Steps as any).install = (app: App) => {
  app.component(Steps.name, Steps)
}
export default Steps
