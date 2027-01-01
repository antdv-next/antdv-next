import type {
  SegmentedLabeledOption as RcSegmentedLabeledOption,
  SegmentedProps as RCSegmentedProps,
  SegmentedValue as RcSegmentedValue,
  SegmentedRawOption,
} from '@v-c/segmented'
import type { App, CSSProperties, PublicProps, SlotsType } from 'vue'
import type { Orientation, SemanticClassNamesType, SemanticStylesType } from '../_util/hooks'
import type { EmitsMap, VueNode } from '../_util/type.ts'
import type { SizeType } from '../config-provider/SizeContext.tsx'
import type { TooltipProps } from '../tooltip'
import VcSegmented from '@v-c/segmented'
import { clsx } from '@v-c/util'
import { filterEmpty, removeUndefined } from '@v-c/util/dist/props-util'
import { computed, defineComponent, shallowRef, toRaw, useId } from 'vue'
import { isFocusMoveInside } from '../_util/focus.ts'
import { pureAttrs, useMergeSemantic, useOrientation, useSemanticRootStyle, useToArr, useToProps } from '../_util/hooks'
import { useTrackedSlots } from '../_util/hooks/useTrackedSlots'
import { isRenderable } from '../_util/is.ts'
import { getSlotPropsFnRun, toPropsRefs } from '../_util/tools.ts'
import { useComponentBaseConfig } from '../config-provider/context.ts'
import { useSize } from '../config-provider/hooks/useSize.ts'
import Tooltip from '../tooltip'
import useStyle from './style'

export type SegmentedSemanticName = keyof SegmentedSemanticClassNames
  & keyof SegmentedSemanticStyles

export interface SegmentedSemanticClassNames {
  root?: string
  icon?: string
  label?: string
  item?: string
}

export interface SegmentedSemanticStyles {
  root?: CSSProperties
  icon?: CSSProperties
  label?: CSSProperties
  item?: CSSProperties
}
interface SegmentedLabeledOptionWithoutIcon<ValueType = RcSegmentedValue>
  extends RcSegmentedLabeledOption<ValueType> {
  label: RcSegmentedLabeledOption['label']
  tooltip?: string | TooltipProps
}

interface SegmentedLabeledOptionWithIcon<ValueType = RcSegmentedValue>
  extends Omit<RcSegmentedLabeledOption<ValueType>, 'label'> {
  label?: RcSegmentedLabeledOption['label']
  /** Set icon for Segmented item */
  icon?: VueNode
  tooltip?: string | TooltipProps
}

function isSegmentedLabeledOptionWithIcon(
  option: SegmentedRawOption | SegmentedLabeledOptionWithIcon | SegmentedLabeledOptionWithoutIcon,
  iconFromSlot?: any[],
): option is SegmentedLabeledOptionWithIcon {
  return typeof option === 'object' && !!((option as SegmentedLabeledOptionWithIcon)?.icon || iconFromSlot?.length)
}

export type SegmentedLabeledOption<ValueType = RcSegmentedValue>
  = | SegmentedLabeledOptionWithIcon<ValueType>
    | SegmentedLabeledOptionWithoutIcon<ValueType>

export type SegmentedOptions<T = SegmentedRawOption> = (T | SegmentedLabeledOption<T>)[]

export interface SegmentedRef {
  nativeElement: HTMLDivElement
}

export type SegmentedClassNamesType = SemanticClassNamesType<
  SegmentedProps,
  SegmentedSemanticClassNames
>

export type SegmentedStylesType = SemanticStylesType<SegmentedProps, SegmentedSemanticStyles>

export interface SegmentedProps<ValueType extends RcSegmentedValue = RcSegmentedValue> extends Omit<RCSegmentedProps, 'size' | 'options' | 'itemRender' | 'styles' | 'classNames' | 'onChange' | 'value' | 'defaultValue'>,
  /* @vue-ignore */
  SegmentedEmitsProps<ValueType> {
  value?: ValueType
  defaultValue?: ValueType
  options: SegmentedOptions<ValueType>
  rootClass?: string
  /** Option to fit width to its parent's width */
  block?: boolean
  /** Option to control the display size */
  size?: SizeType
  vertical?: boolean
  orientation?: Orientation
  classes?: SegmentedClassNamesType
  styles?: SegmentedStylesType
  shape?: 'default' | 'round'
  iconRender?: (option: SegmentedLabeledOption<ValueType>) => any
  labelRender?: (option: SegmentedLabeledOption<ValueType>) => any
}

export type SegmentedEmits<ValueType extends RcSegmentedValue = RcSegmentedValue> = EmitsMap<{
  'change': (value: ValueType) => void
  'update:value': (value: ValueType) => void
  'focus': (event: FocusEvent) => void
  'blur': (event: FocusEvent) => void
}>
export interface SegmentedEmitsProps<ValueType extends RcSegmentedValue = RcSegmentedValue> {
  onChange?: SegmentedEmits<ValueType>['change']
  'onUpdate:value'?: SegmentedEmits<ValueType>['update:value']
  onFocus?: SegmentedEmits<ValueType>['focus']
  onBlur?: SegmentedEmits<ValueType>['blur']
}

export interface SegmentedSlots<ValueType extends RcSegmentedValue = RcSegmentedValue> {
  // itemRender: (option: SegmentedLabeledOption | SegmentedRawOption, checked: boolean) => VueNode
  iconRender: (option: SegmentedLabeledOption<ValueType>) => any
  labelRender: (option: SegmentedLabeledOption<ValueType>) => any

}

const defaults = {
  shape: 'default',
} as any

const InternalSegmented = defineComponent<
  SegmentedProps,
  SegmentedEmits,
  string,
  SlotsType<SegmentedSlots>
>(
  (props = defaults, { attrs, emit, slots, expose }) => {
    const trackedSlots = useTrackedSlots(slots)
    const defaultName = useId()
    const segmentedRef = shallowRef<any>()
    expose({
      nativeElement: computed(() => segmentedRef.value?.$el ?? segmentedRef.value ?? null),
    })
    const {
      prefixCls,
      direction,
      class: contextClassName,
      style: contextStyle,
      classes: contextClassNames,
      styles: contextStyles,
    } = useComponentBaseConfig('segmented', props)
    const { classes, styles, size: customSize, orientation, vertical } = toPropsRefs(props, 'classes', 'styles', 'size', 'orientation', 'vertical')
    const name = computed(() => props?.name ?? defaultName)

    // ===================== Size =====================
    const mergedSize = useSize(customSize)

    // =========== Merged Props for Semantic ==========
    const mergedProps = computed(() => {
      return {
        ...props,
        size: mergedSize.value,
      } as SegmentedProps
    })

    const contextStyleRoot = useSemanticRootStyle(contextStyle)
    const [mergedClassNames, mergedStyles] = useMergeSemantic<
      SegmentedClassNamesType,
      SegmentedStylesType,
      SegmentedProps
    >(useToArr(contextClassNames, classes), useToArr(contextStyles, contextStyleRoot as any, styles), useToProps(
      mergedProps,
    ))

    // Style
    const [hashId, cssVarCls] = useStyle(prefixCls)

    const [, mergedVertical] = useOrientation(orientation, vertical)
    // syntactic sugar to support `icon` for Segmented Item
    const extendedOptions = computed(() => {
      return props?.options?.map((option) => {
        const iconRender = trackedSlots.iconRender || props.iconRender
        const _option = typeof option === 'object' ? option : { value: option }
        let iconFromSlot = iconRender ? iconRender(_option) : null
        iconFromSlot = filterEmpty(Array.isArray(iconFromSlot) ? iconFromSlot : [iconFromSlot]).filter(Boolean)
        const labelRender = trackedSlots.labelRender || props.labelRender
        let labelFromSlot = labelRender ? labelRender(_option) : null
        labelFromSlot = filterEmpty(Array.isArray(labelFromSlot) ? labelFromSlot : [labelFromSlot]).filter(Boolean)
        const hasIcon = isSegmentedLabeledOptionWithIcon(option, iconFromSlot)
        const hasCustomLabel = labelFromSlot.length > 0
        // Only wrap the option when it actually carries an icon or a custom label,
        // otherwise keep the raw option so we don't render an empty icon wrapper.
        if (hasIcon || hasCustomLabel) {
          const { label, icon: _icon, ...restOption } = _option as SegmentedLabeledOptionWithIcon
          const mergedLabel = labelFromSlot.length > 0 ? labelFromSlot : label
          const showLabel = labelFromSlot.length > 0 || isRenderable(label)
          const icon = getSlotPropsFnRun({}, option, 'icon') ?? iconFromSlot
          return {
            ...restOption,
            label: (
              <>
                {hasIcon && (
                  <span
                    class={clsx(`${prefixCls.value}-item-icon`, mergedClassNames.value?.icon)}
                    style={mergedStyles.value?.icon}
                  >
                    {icon}
                  </span>
                )}
                {showLabel && <span>{mergedLabel}</span>}
              </>
            ),
          }
        }
        else {
          return option
        }
      })
    })
    // `focus` and `blur` of the inner inputs do not bubble, `focusin` and `focusout` do.
    // `@v-c/segmented` passes these attrs to its root. The root is focusable as well: pressing an option
    // focuses the root first and then the input, before the value changes. That is not a blur of the control.
    const focusListeners = {
      onFocusin: (e: FocusEvent) => {
        if (!isFocusMoveInside(e)) {
          emit('focus', e)
        }
      },
      onFocusout: (e: FocusEvent) => {
        if (!isFocusMoveInside(e)) {
          emit('blur', e)
        }
      },
    }

    return () => {
      const rawProps = toRaw(props)
      const {
        rootClass,
        block,
        shape,
        classes,
        size,
        orientation,
        iconRender,
        labelRender,
        ...restProps
      } = rawProps
      const cls = clsx(
        (attrs as any).class,
        rootClass,
        contextClassName.value,
        mergedClassNames.value?.root,
        {
          [`${prefixCls.value}-block`]: block,
          [`${prefixCls.value}-sm`]: mergedSize.value === 'small',
          [`${prefixCls.value}-lg`]: mergedSize.value === 'large',
          [`${prefixCls.value}-vertical`]: mergedVertical.value,
          [`${prefixCls.value}-shape-${shape}`]: shape === 'round',
        },
        hashId.value,
        cssVarCls.value,
      )
      const mergedStyle: CSSProperties = {
        ...mergedStyles?.value?.root,
      }

      const itemRender = (node: any, { item }: { item: SegmentedLabeledOption }) => {
        if (!item.tooltip) {
          return node
        }
        const tooltipProps = typeof item.tooltip === 'object' ? item.tooltip : { title: item.tooltip }
        return <Tooltip {...tooltipProps}>{node}</Tooltip>
      }
      return (
        <VcSegmented
          ref={segmentedRef}
          {...pureAttrs(attrs)}
          {...removeUndefined(restProps)}
          {...focusListeners}
          name={name.value}
          class={[cls]}
          style={[mergedStyle, (attrs as any).style]}
          classNames={mergedClassNames.value}
          styles={mergedStyles.value}
          itemRender={itemRender}
          options={extendedOptions.value}
          prefixCls={prefixCls.value}
          direction={direction.value}
          vertical={mergedVertical.value}
          onChange={(value) => {
            emit('update:value', value)
            emit('change', value)
          }}
        />
      )
    }
  },
  {
    name: 'ASegmented',
    inheritAttrs: false,
  },
)

type SegmentedInstance<ValueType extends RcSegmentedValue = RcSegmentedValue> = {
  $props: SegmentedProps<ValueType> & PublicProps
  $emit: {
    (event: 'change', value: ValueType): void
    (event: 'update:value', value: ValueType): void
    (event: 'focus', e: FocusEvent): void
    (event: 'blur', e: FocusEvent): void
  }
  $slots: SegmentedSlots<ValueType>
} & SegmentedRef

export interface SegmentedConstructor {
  new<ValueType extends RcSegmentedValue = RcSegmentedValue>(
    props: SegmentedProps<ValueType>
  ): SegmentedInstance<ValueType>
  /**
   * Non-generic fallback signature. TypeScript infers from the last overload,
   * so this keeps render-function usage like `h(Segmented, props)` resolvable
   * against Vue's `Constructor<P>` overload of `h` (see #634), while the
   * generic signature above still drives template/Volar inference.
   */
  new (props: SegmentedProps<any>): SegmentedInstance<any>
  install: (app: App) => void
}

const Segmented = InternalSegmented as unknown as SegmentedConstructor

Segmented.install = (app: App) => {
  app.component(InternalSegmented.name, Segmented)
}
export default Segmented
