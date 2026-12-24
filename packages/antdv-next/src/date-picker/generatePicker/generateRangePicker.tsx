import type { PickerMode } from '@v-c/picker'
import type { RangePickerRef as VcRangePickerRef } from '@v-c/picker/dist/interface'
import type { GenerateConfig } from '@v-c/picker/generate'
import type { SlotsType } from 'vue'
import type { AnyObject, EmitsMap, VueNode } from '../../_util/type'
import type { SizeType } from '../../config-provider/SizeContext'
import type { RangePickerProps } from './interface'
import { SwapRightOutlined } from '@antdv-next/icons'
import { RangePicker } from '@v-c/picker'
import { clsx, merge } from '@v-c/util'
import { getTransitionName } from '@v-c/util/dist/utils/transition'
import { computed, defineComponent, shallowRef, toRaw } from 'vue'
import { useContextIsolator } from '../../_util/ContextIsolator'
import fallbackProp from '../../_util/fallbackProp'
import { getAttrStyleAndClass, useScopeIdOnElement, useZIndex } from '../../_util/hooks'
import { useStableObject } from '../../_util/hooks/useStableObject'
import { isNonNullable } from '../../_util/is'
import { omitUndefined } from '../../_util/omitUndefined'
import { getMergedStatus, getStatusClassNames } from '../../_util/statusUtils'
import { getSlotPropsFnRun, toPropsRefs } from '../../_util/tools'
import { reusableNode } from '../../_util/vueNode'
import { devUseWarning, isDev } from '../../_util/warning'
import { useComponentBaseConfig } from '../../config-provider/context'
import { useDisabledContext } from '../../config-provider/DisabledContext'
import useCSSVarCls from '../../config-provider/hooks/useCSSVarCls'
import { useSize } from '../../config-provider/hooks/useSize'
import { useFormItemInputContext } from '../../form/context'
import { useVariants } from '../../form/hooks/useVariant'
import useLocale from '../../locale/useLocale'
import { useCompactItemContext } from '../../space/Compact'
import useMergedPickerSemantic from '../hooks/useMergedPickerSemantic'
import usePickerNodes from '../hooks/usePickerNodes'
import enUS from '../locale/en_US'
import useStyle from '../style'
import { getRangePlaceholder } from '../util'
import { TIME } from './constant'
import useComponents from './useComponents'

export type RangePickerRef = VcRangePickerRef

export type RangePickerEmits<DateType = AnyObject> = EmitsMap<{
  'change': (dates: DateType[] | null, dateStrings: [string, string]) => void
  'update:value': (dates: DateType[] | null) => void
  'calendarChange': (dates: DateType[], dateStrings: [string, string], info: any) => void
  'panelChange': (dates: DateType[], modes: [PickerMode, PickerMode]) => void
  'openChange': (open: boolean) => void
  'ok': (dates: DateType[]) => void
  'clear': () => void
  'focus': (e: FocusEvent, info: any) => void
  'blur': (e: FocusEvent, info: any) => void
  'keydown': (e: KeyboardEvent, preventDefault: VoidFunction) => void
}>

export interface RangePickerSlots<CurrentType = AnyObject> {
  suffix?: () => any
  /** @deprecated Please use `suffix` instead */
  suffixIcon?: () => any
  prefix?: () => any
  renderExtraFooter?: (mode: PickerMode) => any
  panelRender?: (originPanel: VueNode) => any
  inputRender?: (props: Record<string, any>) => any
  cellRender?: (ctx: { current: CurrentType, info: any }) => any
  dateRender?: (ctx: { date: AnyObject, today: AnyObject }) => any
  monthCellRender?: (ctx: { date: AnyObject, locale: any }) => any
  [key: string]: any
}

export interface RangePickerEmitsProps<DateType = AnyObject> {
  onChange?: RangePickerEmits<DateType>['change']
  'onUpdate:value'?: RangePickerEmits<DateType>['update:value']
  onCalendarChange?: RangePickerEmits<DateType>['calendarChange']
  onPanelChange?: RangePickerEmits<DateType>['panelChange']
  onOpenChange?: RangePickerEmits<DateType>['openChange']
  onOk?: RangePickerEmits<DateType>['ok']
  onClear?: RangePickerEmits<DateType>['clear']
  onFocus?: RangePickerEmits<DateType>['focus']
  onBlur?: RangePickerEmits<DateType>['blur']
  onKeydown?: RangePickerEmits<DateType>['keydown']
}

/** Set one by one in the render below */
const PICKER_OMIT_PROPS = [
  'placeholder',
  'components',
  'placement',
  'suffix',
  'suffixIcon',
  'prefix',
  'allowClear',
  'clearIcon',
  'popupClassName',
  'dropdownClassName',
  'popupStyle',
  'rootClass',
  'classes',
  'styles',
  'status',
  'variant',
  'bordered',
  'size',
  'disabled',
  'locale',
  'getPopupContainer',
  'autoComplete',
  'autocomplete',
  'onKeydown',
]

export interface InternalRangePickerProps<DateType extends AnyObject = AnyObject> extends RangePickerProps<DateType>,
  /* @vue-ignore */
  Omit<RangePickerEmitsProps<DateType>, keyof RangePickerProps<DateType>> {}

function generateRangePicker<DateType extends AnyObject = AnyObject>(generateConfig: GenerateConfig<DateType>) {
  type DateRangePickerProps = RangePickerProps<DateType>

  const RangePickerComponent = defineComponent<
    InternalRangePickerProps<DateType>,
    RangePickerEmits<DateType>,
    string,
    SlotsType<RangePickerSlots>
  >(
    (props, { slots, attrs, emit, expose }) => {
      const {
        size: customizeSize,
        disabled: customDisabled,
        status: customStatus,
        variant: customVariant,
        classes,
        styles,
        rootClass,
        bordered,
      } = toPropsRefs(
        props,
        'size',
        'disabled',
        'status',
        'variant',
        'classes',
        'styles',
        'rootClass',
        'bordered',
      )

      const pickerType = computed(() => (props.picker === TIME ? 'timePicker' : 'datePicker'))

      const {
        prefixCls,
        direction,
        getPopupContainer,
        rootPrefixCls,
        class: contextClassName,
        style: contextStyle,
        separator: contextSeparator,
      } = useComponentBaseConfig('rangePicker', props, ['separator'], 'picker')

      // suffix / allowClear / clearIcon come from the datePicker / timePicker config, not rangePicker (upstream parity)
      const {
        suffix: contextSuffix,
        suffixIcon: contextSuffixIcon,
        allowClear: contextAllowClear,
        clearIcon: contextClearIcon,
      } = useComponentBaseConfig(pickerType.value, props, ['suffix', 'suffixIcon', 'allowClear', 'clearIcon'], 'picker')

      const { compactSize, compactItemClassnames } = useCompactItemContext(prefixCls, direction)
      const mergedSize = useSize<SizeType>(ctx => customizeSize.value ?? compactSize.value ?? ctx)

      const disabled = useDisabledContext()
      const mergedDisabled = computed(() => customDisabled.value ?? disabled.value)

      // =========== Merged Props for Semantic ===========
      const mergedProps = computed<DateRangePickerProps>(() => ({
        ...props,
        size: mergedSize.value,
        disabled: mergedDisabled.value,
        status: customStatus.value,
        variant: customVariant.value,
      }))

      const popupClassName = computed(() => props.popupClassName || props.dropdownClassName)
      const popupStyle = computed(() => props.popupStyle)

      const [mergedClassNames, mergedStyles] = useMergedPickerSemantic<DateRangePickerProps>(
        pickerType.value,
        classes,
        styles,
        popupClassName,
        popupStyle,
        mergedProps,
        computed(() => contextStyle?.value ?? null),
      )

      const innerRef = shallowRef<RangePickerRef>()
      useScopeIdOnElement(() => innerRef.value?.nativeElement)

      const [variant, enableVariantCls] = useVariants('rangePicker', customVariant, bordered)

      const rootCls = useCSSVarCls(prefixCls)
      const [hashId, cssVarCls] = useStyle(prefixCls, rootCls)

      const mergedRootClassName = computed(() => clsx(
        hashId.value,
        cssVarCls.value,
        rootCls.value,
        rootClass.value,
      ))

      const [contextLocale] = useLocale('DatePicker', enUS)
      const locale = computed(() => props.locale ? merge(contextLocale?.value, props.locale) : contextLocale?.value)

      useContextIsolator({ space: true })
      const [zIndex] = useZIndex('DatePicker', computed(() => mergedStyles.value?.popup?.root?.zIndex as number))

      const popupStyles = computed(() => ({
        ...mergedStyles.value,
        popup: {
          ...mergedStyles.value.popup,
          root: {
            ...mergedStyles.value.popup?.root,
            zIndex: zIndex.value,
          },
        },
      }))

      const { navIcons, getIcons, getSuffix } = usePickerNodes(prefixCls)
      const defaultSeparator = computed(() => (
        <span aria-hidden={true} class={`${prefixCls.value}-separator`}>
          {reusableNode(<SwapRightOutlined />)}
        </span>
      ))
      const getStableStyle = useStableObject<Record<string, any>>()
      const getStableComponents = useStableObject<ReturnType<typeof useComponents>>()

      const triggerChange = (dates: DateType[] | null, dateStrings: [string, string]) => {
        emit('update:value', dates)
        emit('change', dates, dateStrings)
      }

      const handleCalendarChange = (dates: DateType[], dateStrings: [string, string], info: any) => {
        emit('calendarChange', dates, dateStrings, info)
      }

      const handlePanelChange = (values: DateType[], modes: [PickerMode, PickerMode]) => {
        emit('panelChange', values, modes)
      }

      const handleOpenChange = (open: boolean) => {
        emit('openChange', open)
      }

      const handleOk = (values: DateType[]) => {
        emit('ok', values)
      }

      const handleClear = () => {
        emit('clear')
      }

      const handleFocus = (e: FocusEvent, info: any) => {
        emit('focus', e, info)
      }

      const handleBlur = (e: FocusEvent, info: any) => {
        emit('blur', e, info)
      }

      const handleKeyDown = (e: KeyboardEvent, preventDefault: VoidFunction) => {
        emit('keydown', e, preventDefault)
      }

      const pickerHandlers = {
        onCalendarChange: handleCalendarChange,
        onChange: triggerChange,
        onPanelChange: handlePanelChange,
        onOpenChange: handleOpenChange,
        onOk: handleOk,
        onClear: handleClear,
        onFocus: handleFocus,
        onBlur: handleBlur,
        onKeyDown: handleKeyDown,
      }

      const resolveRender = (
        key: keyof RangePickerSlots,
        args: any[],
        slotParams: any,
      ) => {
        const slot = (slots as any)?.[key]
        if (slot) {
          return slot(slotParams)
        }
        const propValue = (props as any)[key]
        if (typeof propValue === 'function') {
          return propValue(...args)
        }
        return propValue
      }

      if (isDev) {
        const warning = devUseWarning(props.picker === TIME ? 'TimePicker.RangePicker' : 'DatePicker.RangePicker')
        const deprecatedProps = {
          dropdownClassName: 'classes.popup.root',
          popupClassName: 'classes.popup.root',
          popupStyle: 'styles.popup.root',
          bordered: 'variant',
        }
        Object.entries(deprecatedProps).forEach(([oldProp, newProp]) => {
          warning.deprecated(!((props as any)[oldProp]), oldProp, newProp)
        })
        warning.deprecated(props.suffixIcon === undefined && !slots.suffixIcon, 'suffixIcon', 'suffix')
      }

      expose({
        focus: (options?: Parameters<RangePickerRef['focus']>[0]) => innerRef.value?.focus?.(options),
        blur: () => innerRef.value?.blur?.(),
        nativeElement: computed(() => innerRef.value?.nativeElement),
      })

      return () => {
        const rawProps = toRaw(props)
        const {
          placeholder,
          components,
          placement,
          suffix,
          suffixIcon,
          prefix,
          allowClear,
          clearIcon,
          autoComplete,
          autocomplete,
        } = rawProps as DateRangePickerProps

        const { className, style, restAttrs } = getAttrStyleAndClass(attrs, undefined, props)

        const customSuffix = getSlotPropsFnRun(slots, { suffix }, 'suffix', false)
        const customSuffixIcon = getSlotPropsFnRun(slots, { suffixIcon }, 'suffixIcon', false)
        const mergedPrefix = getSlotPropsFnRun(slots, { prefix }, 'prefix', false)

        const [mergedAllowClear] = getIcons({ allowClear, clearIcon }, prefixCls.value, {
          allowClear: contextAllowClear?.value,
          clearIcon: contextClearIcon?.value,
        }, locale.value?.lang?.clear)

        const mergedComponents = getStableComponents(useComponents(components as any))

        const formItemContext = useFormItemInputContext()
        const { hasFeedback, status: contextStatus, feedbackIcon } = formItemContext.value

        const mergedStatus = getMergedStatus(contextStatus, customStatus.value)

        const mergedSuffix = getSuffix({
          picker: rawProps.picker,
          hasFeedback,
          feedbackIcon,
          suffix: fallbackProp(customSuffix, customSuffixIcon, contextSuffix?.value, contextSuffixIcon?.value),
        })

        const mergedClassName = clsx(
          {
            [`${prefixCls.value}-${mergedSize.value}`]: mergedSize.value,
            [`${prefixCls.value}-${variant.value}`]: enableVariantCls.value,
          },
          getStatusClassNames(prefixCls.value, mergedStatus, hasFeedback),
          compactItemClassnames.value,
          className,
          contextClassName?.value,
        )

        const mergedStyle = getStableStyle({ ...style })

        const cellRender = slots.cellRender || (rawProps as any).cellRender
          ? (current: AnyObject, info: any) => resolveRender('cellRender', [current, info], { current, info })
          : undefined

        const dateRender = slots.dateRender || (rawProps as any).dateRender
          ? (date: AnyObject, today: AnyObject) => resolveRender('dateRender', [date, today], { date, today })
          : undefined

        const monthCellRender = slots.monthCellRender || (rawProps as any).monthCellRender
          ? (date: AnyObject, localeInfo: any) => resolveRender('monthCellRender', [date, localeInfo], { date, locale: localeInfo })
          : undefined

        const renderExtraFooter = slots.renderExtraFooter || (rawProps as any).renderExtraFooter
          ? (mode: PickerMode) => resolveRender('renderExtraFooter', [mode], mode)
          : undefined

        const panelRender = slots.panelRender || (rawProps as any).panelRender
          ? (panel: VueNode) => resolveRender('panelRender', [panel], panel)
          : undefined

        const inputRender = slots.inputRender || (rawProps as any).inputRender
          ? (inputProps: Record<string, any>) => resolveRender('inputRender', [inputProps], inputProps)
          : undefined
        const _contextSeparator = getSlotPropsFnRun({}, {
          separator: contextSeparator?.value,
        }, 'separator', false)
        const separator = getSlotPropsFnRun(slots, props, 'separator', false) || _contextSeparator
        const hasCustomSeparator = isNonNullable(separator)

        // One plain object instead of a spread plus attributes: merging those creates a new `style`
        // on every render, and the inner picker would render again without any change.
        const pickerProps: any = {
          ...restAttrs,
          ...omitUndefined(rawProps as any, PICKER_OMIT_PROPS),
          ...navIcons.value,
          ...pickerHandlers,
          ref: innerRef,
          autoComplete: autoComplete ?? autocomplete,
          separator: hasCustomSeparator
            ? <span class={`${prefixCls.value}-separator`}>{separator}</span>
            : defaultSeparator.value,
          disabled: mergedDisabled.value,
          placement,
          placeholder: getRangePlaceholder(locale.value, props.picker, placeholder),
          suffix: mergedSuffix,
          prefix: mergedPrefix,
          transitionName: getTransitionName(rootPrefixCls.value, 'slide-up'),
          picker: props.picker,
          locale: locale.value?.lang,
          getPopupContainer: props.getPopupContainer || getPopupContainer,
          generateConfig,
          components: mergedComponents,
          direction: direction.value,
          // Style
          prefixCls: prefixCls.value,
          rootClassName: mergedRootClassName.value,
          className: mergedClassName,
          style: mergedStyle,
          // Semantic Style
          classNames: mergedClassNames.value,
          styles: popupStyles.value,
          allowClear: mergedAllowClear,
          cellRender,
          dateRender,
          monthCellRender,
          renderExtraFooter,
          panelRender,
          inputRender,
        }
        return <RangePicker {...pickerProps} />
      }
    },
    {
      name: 'ARangePicker',
      inheritAttrs: false,
    },
  )

  return RangePickerComponent
}

export default generateRangePicker
