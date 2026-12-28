import type { App, SlotsType } from 'vue'
import type { PopoverProps } from '../popover'
import type {
  ColorFormatType,
  ColorPickerEmits,
  ColorPickerProps,
  ColorPickerSlots,
  ModeType,
  TriggerPlacement,
} from './interface'
import { clsx } from '@v-c/util'
import { filterEmpty } from '@v-c/util/dist/props-util'
import { computed, defineComponent, shallowRef, toRaw, watch } from 'vue'
import { ContextIsolator } from '../_util/ContextIsolator.tsx'
import { getAttrStyleAndClass, useMergeSemantic, useSemanticRootStyle, useToArr, useToProps } from '../_util/hooks'
import genPurePanel from '../_util/PurePanel.tsx'
import { getStatusClassNames } from '../_util/statusUtils.ts'
import { toPropsRefs } from '../_util/tools'
import { devUseWarning, isDev } from '../_util/warning'
import { useComponentBaseConfig } from '../config-provider/context'
import { useDisabledContext } from '../config-provider/DisabledContext'
import useCSSVarCls from '../config-provider/hooks/useCSSVarCls'
import { useSize } from '../config-provider/hooks/useSize'
import { useFormItemInputContext } from '../form/context'
import Popover from '../popover'
import { useCompactItemContext } from '../space/Compact'
import useMergedArrow from '../tooltip/hooks/useMergedArrow'
import { AggregationColor } from './color'
import ColorPickerPanel from './ColorPickerPanel'
import ColorTrigger from './components/ColorTrigger'
import useModeColor from './hooks/useModeColor'
import useStyle from './style'

import { formatColorValue, genAlphaColor, generateColor, getColorAlpha } from './util'

const defaults = {
  trigger: 'click',
  placement: 'bottomLeft',
  autoAdjustOverflow: true,
  disabledAlpha: false,
  allowClear: false,
  destroyOnHidden: false,
} as any

export interface InternalColorPickerProps extends ColorPickerProps,
  /* @vue-ignore */
  ColorPickerEmitsProps {}

export interface ColorPickerEmitsProps {
  onChange?: ColorPickerEmits['change']
  onClear?: ColorPickerEmits['clear']
  onChangeComplete?: ColorPickerEmits['changeComplete']
  onOpenChange?: ColorPickerEmits['openChange']
  'onUpdate:open'?: ColorPickerEmits['update:open']
  onFormatChange?: ColorPickerEmits['formatChange']
  'onUpdate:value'?: ColorPickerEmits['update:value']
  'onUpdate:format'?: ColorPickerEmits['update:format']
}

const ColorPicker = defineComponent<
  InternalColorPickerProps,
  ColorPickerEmits,
  string,
  SlotsType<ColorPickerSlots>
>(
  (props = defaults, { slots, expose, emit, attrs }) => {
    const {
      prefixCls,
      direction,
      class: contextClassName,
      style: contextStyle,
      classes: contextClassNames,
      styles: contextStyles,
      arrow: contextArrow,
    } = useComponentBaseConfig('colorPicker', props, ['arrow'], 'color-picker')

    const {
      size: customizeSize,
      classes,
      styles,
      value,
      mode,
      format,
      valueFormat,
      open,
      presets,
      disabledAlpha,
      disabledFormat,
      arrow,
    } = toPropsRefs(
      props,
      'size',
      'classes',
      'styles',
      'value',
      'mode',
      'format',
      'valueFormat',
      'open',
      'presets',
      'disabledAlpha',
      'disabledFormat',
      'arrow',
    )
    const contextDisabled = useDisabledContext()
    const mergedDisabled = computed(() => props.disabled ?? contextDisabled.value)

    // ================== Size ==================
    const { compactSize, compactItemClassnames } = useCompactItemContext(prefixCls, direction)
    const mergedSize = useSize(ctx => customizeSize.value ?? compactSize.value ?? ctx)
    const mergedArrow = useMergedArrow(arrow, contextArrow)

    // =========== Merged Props for Semantic ===========
    const mergedProps = computed(() => {
      return {
        ...props,
        trigger: props.trigger ?? 'click',
        allowClear: props.allowClear ?? false,
        autoAdjustOverflow: props.autoAdjustOverflow ?? true,
        disabledAlpha: props.disabledAlpha ?? false,
        arrow: mergedArrow.value,
        placement: props.placement ?? 'bottomLeft',
        disabled: mergedDisabled.value,
        size: mergedSize.value,
      } as ColorPickerProps
    })

    const contextStyleRoot = useSemanticRootStyle(contextStyle)

    const [mergedClassNames, mergedStyles] = useMergeSemantic<
      NonNullable<ColorPickerProps['classes']>,
      NonNullable<ColorPickerProps['styles']>,
      ColorPickerProps
    >(
      useToArr(contextClassNames, classes),
      useToArr(contextStyles, contextStyleRoot as any, styles),
      useToProps(mergedProps),
      computed(() => ({
        popup: {
          _default: 'root',
        },
      })),
    )

    if (isDev) {
      const warning = devUseWarning('ColorPicker')
      watch(
        () => mergedStyles.value?.popupOverlayInner,
        (popupOverlayInner) => {
          warning.deprecated(
            !popupOverlayInner,
            'styles.popupOverlayInner',
            'styles.popup.container',
          )
        },
        { immediate: true },
      )
    }

    const internalPopupOpen = shallowRef(open.value ?? false)
    watch(
      open,
      (val) => {
        internalPopupOpen.value = val ?? false
      },
    )

    const popupOpen = computed(() => !mergedDisabled.value && internalPopupOpen.value)
    const formatValue = shallowRef<ColorFormatType | undefined>(format.value ?? props.defaultFormat)
    watch(format, (val) => {
      if (val !== undefined)
        formatValue.value = val
    })

    const triggerFormatChange = (newFormat?: ColorFormatType) => {
      const prev = formatValue.value
      formatValue.value = newFormat
      if (prev !== newFormat) {
        emit('formatChange', newFormat)
        emit('update:format', newFormat!)
      }
    }

    const triggerOpenChange = (nextOpen: boolean) => {
      if (nextOpen && mergedDisabled.value) {
        return
      }
      if (open.value !== undefined) {
        emit('openChange', nextOpen)
        emit('update:open', nextOpen)
        return
      }
      internalPopupOpen.value = nextOpen
      emit('openChange', nextOpen)
      emit('update:open', nextOpen)
    }

    // ================== Value & Mode =================
    const [mergedColor, setColor, modeState, setModeState, modeOptions, pickedColor] = useModeColor(
      value as any,
      mode,
      props?.defaultValue,
    )

    const isAlphaColor = computed(() => getColorAlpha(mergedColor.value) < 100)

    // ==================== Change =====================
    const cachedGradientColor = shallowRef<AggregationColor>()

    const onInternalChangeComplete = (color: AggregationColor) => {
      let changeColor = generateColor(color)
      if (props?.disabledAlpha && isAlphaColor.value) {
        changeColor = genAlphaColor(color)
      }
      emit('changeComplete', changeColor)
    }

    const onInternalChange = (data?: AggregationColor, changeFromPickerDrag?: boolean) => {
      let color: AggregationColor = generateColor(data!)
      if (props?.disabledAlpha && isAlphaColor.value) {
        color = genAlphaColor(color)
      }

      setColor(color)
      cachedGradientColor.value = undefined

      emit('update:value', formatColorValue(color, valueFormat.value))
      emit('change', color, color.toCssString())

      if (!changeFromPickerDrag) {
        onInternalChangeComplete(color)
      }
    }

    const activeIndex = shallowRef(0)
    const gradientDragging = shallowRef(false)

    // Dragging a gradient stop needs the dragged stops, also when the bound value does not follow them
    const panelColor = computed(() => gradientDragging.value ? pickedColor.value : mergedColor.value)

    // The panel shows two stops for a cleared gradient
    const getLastIndex = (color: AggregationColor) => (color.cleared ? 2 : color.getColors().length) - 1

    // The active stop may be gone, e.g. it was removed or the bound value did not take the added stop
    const mergedActiveIndex = computed(() => gradientDragging.value
      ? activeIndex.value
      : Math.min(activeIndex.value, getLastIndex(mergedColor.value)))

    // Forget the index of a removed stop. An added stop keeps its index, the bound value may take it later
    watch([gradientDragging, mergedColor], () => {
      if (!gradientDragging.value) {
        activeIndex.value = Math.min(
          activeIndex.value,
          Math.max(getLastIndex(mergedColor.value), getLastIndex(pickedColor.value)),
        )
      }
    })

    const onInternalModeChange = (newMode: ModeType) => {
      const _mergedColor = mergedColor.value
      setModeState(newMode)
      if (newMode === 'single' && mergedColor.value?.isGradient()) {
        activeIndex.value = 0
        onInternalChange(new AggregationColor(mergedColor.value.getColors()[0]!.color!))
        cachedGradientColor.value = _mergedColor
      }
      else if (newMode === 'gradient' && !mergedColor.value?.isGradient()) {
        const baseColor = isAlphaColor.value ? genAlphaColor(mergedColor.value) : mergedColor.value
        onInternalChange(
          new AggregationColor(
            cachedGradientColor.value || [
              { percent: 0, color: baseColor },
              { percent: 100, color: baseColor },
            ],
          ),
        )
      }
    }

    // ================== Form Status ==================
    const formItemInputContext = useFormItemInputContext()
    const contextStatus = computed(() => formItemInputContext.value?.status)

    // ===================== Style =====================
    const rootCls = useCSSVarCls(prefixCls)
    const [hashId, cssVarCls] = useStyle(prefixCls, rootCls)

    const handleClear = () => {
      emit('clear')
    }

    expose({
      focus: () => {
        // noop
      },
      blur: () => {
        // noop
      },
    })

    return () => {
      const rawProps = toRaw(props)
      const {
        rootClass,
        trigger,
        placement,
        getPopupContainer,
        autoAdjustOverflow,
        destroyOnHidden,
      } = rawProps
      const { className, style, restAttrs } = getAttrStyleAndClass(attrs, undefined, rawProps as any)
      const children = filterEmpty(slots?.default?.() ?? [])
      const showText = slots?.showText ?? rawProps?.showText
      const panelRender = slots?.panelRender ?? rawProps?.panelRender
      const rtlCls = {
        [`${prefixCls.value}-rtl`]: direction.value === 'rtl',
      }
      const mergedRootCls = clsx(rootClass, cssVarCls.value, rootCls.value, rtlCls)

      const mergedCls = clsx(
        getStatusClassNames(prefixCls.value, contextStatus.value),
        {
          [`${prefixCls.value}-sm`]: mergedSize.value === 'small',
          [`${prefixCls.value}-lg`]: mergedSize.value === 'large',
        },
        compactItemClassnames.value,
        contextClassName.value,
        mergedRootCls,
        className,
        hashId.value,
      )
      const mergedPopupCls = clsx(prefixCls.value, mergedRootCls, mergedClassNames.value?.popup?.root)
      const popoverProps: PopoverProps = {
        open: popupOpen.value,
        trigger,
        placement,
        arrow: mergedArrow.value,
        rootClass,
        getPopupContainer,
        autoAdjustOverflow,
        destroyOnHidden,
      }
      const panelNode = (
        <ContextIsolator form>
          <ColorPickerPanel
            prefixCls={prefixCls.value}
            presets={presets.value}
            panelRender={panelRender}
            value={panelColor.value}
            allowClear={props.allowClear}
            disabled={mergedDisabled.value}
            disabledAlpha={disabledAlpha.value}
            disabledFormat={disabledFormat.value}
            mode={modeState.value!}
            onModeChange={onInternalModeChange}
            modeOptions={modeOptions.value as any}
            onChange={onInternalChange}
            onChangeComplete={onInternalChangeComplete}
            onClear={handleClear}
            activeIndex={mergedActiveIndex.value}
            onActive={val => (activeIndex.value = val)}
            gradientDragging={gradientDragging.value}
            onGradientDragging={val => (gradientDragging.value = val)}
            format={formatValue.value}
            onFormatChange={triggerFormatChange}
            classes={mergedClassNames.value as any}
            styles={mergedStyles.value as any}
          />
        </ContextIsolator>
      )

      const triggerNode = children.length
        ? children
        : (
            <ColorTrigger
              activeIndex={popupOpen.value ? mergedActiveIndex.value : -1}
              open={popupOpen.value}
              className={mergedCls}
              style={style}
              prefixCls={prefixCls.value}
              disabled={mergedDisabled.value}
              showText={showText}
              format={formatValue.value}
              {...restAttrs}
              color={mergedColor.value as any}
              classes={mergedClassNames.value}
              styles={mergedStyles.value}
            />
          )
      return (
        <Popover
          classes={{ root: mergedPopupCls, container: mergedClassNames.value?.popup?.container }}
          styles={{
            root: mergedStyles.value?.popup?.root,
            container: {
              ...mergedStyles.value?.popupOverlayInner,
              ...mergedStyles.value?.popup?.container,
            },
          }}
          onOpenChange={triggerOpenChange}
          content={panelNode}
          {...popoverProps}
        >
          {triggerNode}
        </Popover>
      )
    }
  },
  {
    name: 'AColorPicker',
    inheritAttrs: false,
  },
)

const PurePanel = genPurePanel(
  ColorPicker,
  undefined,
  (props: ColorPickerProps) => ({
    ...props,
    placement: 'bottom' as TriggerPlacement,
    autoAdjustOverflow: false,
  }),
  'color-picker',
  /* istanbul ignore next */
  prefixCls => prefixCls,
)

;(ColorPicker as any)._InternalPanelDoNotUseOrYouWillBeFired = PurePanel

;(ColorPicker as any).install = (app: App) => {
  app.component(ColorPicker.name, ColorPicker)
}

export default ColorPicker
