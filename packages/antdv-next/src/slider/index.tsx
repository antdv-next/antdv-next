import type { SliderProps as VcSliderProps } from '@v-c/slider'
import type { App, CSSProperties, PublicProps, SlotsType } from 'vue'
import type { Orientation, SemanticClassNamesType, SemanticStylesType } from '../_util/hooks'
import type { EmitsMap } from '../_util/type'
import type { TooltipPlacement, TriggerCommonApi } from '../tooltip'
import VcSlider from '@v-c/slider'
import { clsx } from '@v-c/util'
import useDelayState from '@v-c/util/dist/hooks/useDelayState'
import raf from '@v-c/util/dist/raf'
import { omit } from 'es-toolkit/compat'
import { cloneVNode, computed, defineComponent, onMounted, onUnmounted, shallowRef, toRaw } from 'vue'
import {
  getAttrStyleAndClass,
  useMergeSemantic,
  useOrientation,
  useSemanticRootStyle,
  useToArr,
  useToProps,
} from '../_util/hooks'
import { toPropsRefs } from '../_util/tools'
import { useComponentBaseConfig } from '../config-provider/context'
import { useDisabledContext } from '../config-provider/DisabledContext.tsx'
import { useSliderInternalContext } from './Context'
import SliderTooltip from './SliderTooltip.tsx'
import useStyle from './style'

export type SliderMarks = VcSliderProps['marks']

export type SliderSemanticName = keyof SliderSemanticClassNames & keyof SliderSemanticStyles

export interface SliderSemanticClassNames {
  root?: string
  tracks?: string
  track?: string
  rail?: string
  handle?: string
}

export interface SliderSemanticStyles {
  root?: CSSProperties
  tracks?: CSSProperties
  track?: CSSProperties
  rail?: CSSProperties
  handle?: CSSProperties
}

export type SliderClassNamesType = SemanticClassNamesType<
  SliderBaseProps,
  SliderSemanticClassNames
>

export type SliderStylesType = SemanticStylesType<SliderBaseProps, SliderSemanticStyles>

type SliderValue = number | number[]
type SliderRange = Exclude<VcSliderProps['range'], boolean>

type SliderSharedProps = Omit<SliderBaseProps, 'classes' | 'styles'> & Omit<
  VcSliderProps,
  | 'styles'
  | 'classNames'
  | 'range'
  | 'value'
  | 'defaultValue'
  | 'onChange'
  | 'onBeforeChange'
  | 'onAfterChange'
  | 'onChangeComplete'
  | 'handleStyle'
  | 'trackStyle'
> & {
  classes?: SliderClassNamesType
  styles?: SliderStylesType
}

export interface SliderSingleProps extends SliderSharedProps, SliderEmitsProps<number> {
  range?: false
  startPoint?: number
  value?: number
  defaultValue?: number
  handleStyle?: CSSProperties
  trackStyle?: CSSProperties
}

export interface SliderRangeProps extends SliderSharedProps, SliderEmitsProps<number[]> {
  range: true | SliderRange
  value?: number[]
  defaultValue?: number[]
  handleStyle?: CSSProperties[]
  trackStyle?: CSSProperties[]
}

export interface SliderDynamicProps extends SliderSharedProps, SliderEmitsProps<SliderValue> {
  range?: boolean | SliderRange
  value?: SliderValue
  defaultValue?: SliderValue
  handleStyle?: CSSProperties | CSSProperties[]
  trackStyle?: CSSProperties | CSSProperties[]
}

export type SliderProps = SliderSingleProps | SliderRangeProps | SliderDynamicProps

interface HandleGeneratorInfo {
  value?: number
  dragging?: boolean
  index: number
}

export type HandleGeneratorFn = (config: {
  tooltipPrefixCls?: string
  prefixCls?: string
  info: HandleGeneratorInfo
}) => any

export type Formatter = ((value?: number) => any) | null

export interface SliderTooltipProps extends TriggerCommonApi {
  prefixCls?: string
  open?: boolean
  placement?: TooltipPlacement
  getPopupContainer?: (triggerNode: HTMLElement) => HTMLElement
  formatter?: Formatter
  autoAdjustOverflow?: boolean
}

export interface SliderBaseProps {
  prefixCls?: string
  reverse?: boolean
  min?: number
  max?: number
  step?: null | number
  marks?: SliderMarks
  dots?: boolean
  included?: boolean
  /** Set `boolean[]` to individually disable specific handles (Range mode). */
  disabled?: boolean | boolean[]
  keyboard?: boolean
  orientation?: Orientation
  vertical?: boolean
  // className?: string
  rootClass?: string
  id?: string
  // style?: CSSProperties;
  tooltip?: SliderTooltipProps
  autoFocus?: boolean

  styles?: SliderStylesType
  classes?: SliderClassNamesType
  // onFocus?: FocusEventHandler<HTMLDivElement>;
  // onBlur?: FocusEventHandler<HTMLDivElement>;

  // Accessibility
  tabIndex?: VcSliderProps['tabIndex']
  ariaLabelForHandle?: VcSliderProps['ariaLabelForHandle']
  ariaLabelledByForHandle?: VcSliderProps['ariaLabelledByForHandle']
  ariaDescribedByForHandle?: VcSliderProps['ariaDescribedByForHandle']
  ariaRequired?: VcSliderProps['ariaRequired']
  ariaValueTextFormatterForHandle?: VcSliderProps['ariaValueTextFormatterForHandle']
}

interface SliderInternalProps extends SliderBaseProps,
  /* @vue-ignore */
  SliderEmitsProps<SliderValue> {
  range?: boolean | SliderRange
  /** The start value of the highlighted track in single mode. Defaults to `min` */
  startPoint?: number
  value?: SliderValue
  defaultValue?: SliderValue
  /** @deprecated Please use `styles.handle` instead */
  handleStyle?: CSSProperties | CSSProperties[]
  /** @deprecated Please use `styles.track` instead */
  trackStyle?: CSSProperties | CSSProperties[]
  /** @deprecated Please use `styles.rail` instead */
  railStyle?: CSSProperties
}

export type SliderEmits<Value extends SliderValue = SliderValue> = EmitsMap<{
  'change': (value: Value) => void
  'update:value': (value: Value) => void
  'changeComplete': (value: Value) => void
}>
// Vue JSX needs bivariant listener assignment to preserve range-specific props.
// eslint-disable-next-line ts/method-signature-style
type SliderEventHandler<Value> = { bivarianceHack(value: Value): void }['bivarianceHack']
export interface SliderEmitsProps<Value extends SliderValue = SliderValue> {
  onChange?: SliderEventHandler<Value>
  'onUpdate:value'?: SliderEventHandler<Value>
  onChangeComplete?: SliderEventHandler<Value>
}

export interface SliderRef {
  focus: () => void
  blur: () => void
}

export interface SliderSlots {
  mark?: (ctx: { point: number, label?: any }) => any
}

export interface Opens { [index: number]: boolean }

function getTipFormatter(tipFormatter?: Formatter) {
  if (tipFormatter || tipFormatter === null) {
    return tipFormatter
  }
  return (val?: number) => (typeof val === 'number' ? val.toString() : '')
}

const Slider = defineComponent<
  SliderInternalProps,
  SliderEmits,
  string,
  SlotsType<SliderSlots>
>(
  (props, { attrs, emit, expose, slots }) => {
    const { classes, styles, vertical, orientation } = toPropsRefs(props, 'classes', 'styles', 'vertical', 'orientation')
    const [, mergedVertical] = useOrientation(orientation, vertical)
    const sliderRef = shallowRef()
    const {
      prefixCls,
      direction: contextDirection,
      class: contextClassName,
      style: contextStyle,
      classes: contextClassNames,
      styles: contextStyles,
      getPopupContainer,
      getPrefixCls,
    } = useComponentBaseConfig('slider', props)

    const contextDisabled = useDisabledContext()
    const mergedDisabled = computed(() => props.disabled ?? contextDisabled.value)

    // =========== Merged Props for Semantic ==========
    const mergedProps = computed(() => {
      return {
        ...props,
        disabled: mergedDisabled.value,
        vertical: mergedVertical.value,
      } as SliderInternalProps
    })

    const contextStyleRoot = useSemanticRootStyle(contextStyle)

    const [mergedClassNames, mergedStyles] = useMergeSemantic<
      SliderClassNamesType,
      SliderStylesType,
      SliderInternalProps
    >(useToArr(contextClassNames, classes), useToArr(contextStyles, contextStyleRoot as any, styles), useToProps(mergedProps))

    // ============================= Context ==============================
    const { handleRender: contextHandleRender, direction: internalContextDirection } = useSliderInternalContext()

    const mergedDirection = computed(() => internalContextDirection?.value || contextDirection.value)
    const isRTL = computed(() => mergedDirection.value === 'rtl')

    // =============================== Open ===============================
    const [hoverOpen, setHoverOpen] = useDelayState(false)
    const [focusOpen, setFocusOpen] = useDelayState(false)

    const tooltipProps = computed(() => {
      return {
        ...props.tooltip,
      }
    })

    const lockOpen = computed(() => tooltipProps.value?.open)
    const activeOpen = computed(() => (hoverOpen.value || focusOpen.value) && lockOpen.value !== false)

    // ============================= Change ==============================
    const [dragging, setDragging] = useDelayState(false)

    const onInternalChangeComplete: VcSliderProps['onChangeComplete'] = (nextValues) => {
      emit('changeComplete', nextValues)
      setDragging(false)
    }

    // ============================ Placement ============================
    const getTooltipPlacement = (placement?: TooltipPlacement, vert?: boolean) => {
      if (placement) {
        return placement
      }
      if (!vert) {
        return 'top'
      }
      return isRTL.value ? 'left' : 'right'
    }

    const [hashId, cssVarCls] = useStyle(prefixCls)

    // ============================== Handle ==============================
    const onMouseUp = () => {
      raf(() => {
        setFocusOpen(false)
      }, 1)
    }
    onMounted(() => {
      document.addEventListener('mouseup', onMouseUp)
    })
    onUnmounted(() => {
      document.removeEventListener('mouseup', onMouseUp)
    })
    expose({
      focus: () => sliderRef.value?.focus?.(),
      blur: () => sliderRef.value?.blur?.(),
    })
    return () => {
      const rawProps = toRaw(props)
      const { className, style, restAttrs } = getAttrStyleAndClass(attrs)
      const { rootClass, tooltip, range } = rawProps
      const tooltipProps: SliderTooltipProps = {
        ...tooltip,
      }
      const {
        placement: tooltipPlacement,
        getPopupContainer: getTooltipPopupContainer,
        prefixCls: customizeTooltipPrefixCls,
        formatter: tipFormatter,
      } = tooltipProps
      const rootClassNames = clsx(
        className,
        contextClassName.value,
        mergedClassNames.value.root,
        rootClass,
        {
          [`${prefixCls.value}-rtl`]: isRTL.value,
          [`${prefixCls.value}-lock`]: dragging.value,
        },
        hashId.value,
        cssVarCls.value,
      )

      const restProps: Record<string, any> = {
        ...omit(rawProps, [
          'prefixCls',
          'range',
          'rootClass',
          'style',
          'disabled',
          'tooltip', // Deprecated
          'classes',
          'styles',
          'vertical',
          'orientation',
        ]),
        ...restAttrs,
      }
      // `afterChange` is not part of the emits contract: vc-slider keeps it as a
      // deprecated callback that runs both through its own `emit` and through the
      // prop, so a leftover `@after-change` listener must not be forwarded.
      delete restProps.onAfterChange
      const onBlur = restProps.onBlur
      delete restProps.onBlur
      if (isRTL.value && !mergedVertical.value) {
        restProps.reverse = !restProps.reverse
      }
      const mergedTipFormatter = getTipFormatter(tipFormatter)
      const useActiveTooltipHandle = range && !lockOpen.value
      const handleRender: VcSliderProps['handleRender'] = contextHandleRender || (({ node, index, value }) => {
        // Unlike React's `cloneElement`, Vue's `cloneVNode` merges `on*` props into an
        // array and invokes every handler, so the listeners already present on the
        // handle vnode fire on their own — re-dispatching them here would call the
        // user's callbacks twice.
        //
        // The two focus events are not symmetric in vc-slider: `Handle` declares
        // `onFocus` as a prop and puts its internal wrapper (which chains up to the
        // user's `onFocus`) on the handle element, but it never declares `onBlur`, so
        // blur falls through to attrs and never reaches the vnode. Focus therefore
        // needs no explicit dispatch, while blur does.
        const nodeProps: Record<string, any> = {}
        function proxyEvent(
          eventName: keyof any,
          event: any,
        ) {
          (nodeProps as any)[eventName]?.(event)
        }

        const passedProps: Record<string, any> = {
          onMouseenter: (e: MouseEvent) => {
            setHoverOpen(true, true)
            proxyEvent('onMouseenter', e)
          },
          onMouseleave: (e: MouseEvent) => {
            setHoverOpen(false)
            proxyEvent('onMouseleave', e)
          },
          onMousedown: (e: MouseEvent) => {
            setFocusOpen(true, true)
            setDragging(true, true)
            proxyEvent('onMousedown', e)
          },
          onFocus: (e: FocusEvent) => {
            setFocusOpen(true, true)
            proxyEvent('onFocus', e)
          },
          onBlur: (e: FocusEvent) => {
            setFocusOpen(false)
            onBlur?.(e)
            proxyEvent('onBlur', e)
          },
        }

        const cloneNode = cloneVNode(node, passedProps)
        const open = (!!lockOpen.value || activeOpen.value) && mergedTipFormatter !== null
        // Wrap on handle with Tooltip when is single mode or multiple with all show tooltip
        if (!useActiveTooltipHandle) {
          return (
            <SliderTooltip
              {...tooltipProps}
              prefixCls={getPrefixCls('tooltip', customizeTooltipPrefixCls)}
              title={mergedTipFormatter ? mergedTipFormatter(value) : ''}
              value={value}
              open={open}
              placement={getTooltipPlacement(tooltipPlacement, mergedVertical.value)}
              key={index!}
              classes={{ root: `${prefixCls.value}-tooltip` }}
              getPopupContainer={getTooltipPopupContainer || getPopupContainer}
            >
              {cloneNode}
            </SliderTooltip>
          )
        }
        return cloneNode
      })

      // ========================== Active Handle ===========================
      const activeHandleRender: SliderProps['activeHandleRender'] = useActiveTooltipHandle
        ? ({ node, ...info }) => {
            const cloneNode = cloneVNode(node, {
              style: {
                visibility: 'hidden',
              },
            })
            return (
              <SliderTooltip
                {...tooltipProps}
                prefixCls={getPrefixCls('tooltip', customizeTooltipPrefixCls)}
                title={mergedTipFormatter ? mergedTipFormatter(info.value) : ''}
                value={info.value}
                open={mergedTipFormatter !== null && activeOpen.value}
                placement={getTooltipPlacement(tooltipPlacement, mergedVertical.value)}
                key="tooltip"
                classes={{ root: `${prefixCls.value}-tooltip` }}
                getPopupContainer={getTooltipPopupContainer || getPopupContainer}
                draggingDelete={info.draggingDelete}
              >
                {cloneNode}
              </SliderTooltip>
            )
          }
        : undefined

      // ============================== Render ==============================
      const rootStyle = {
        ...mergedStyles.value.root,
        ...style,
      }
      return (
        <VcSlider
          {...restProps}
          classNames={mergedClassNames.value}
          styles={mergedStyles.value}
          step={restProps.step}
          range={range}
          className={rootClassNames}
          style={rootStyle}
          disabled={mergedDisabled.value}
          vertical={mergedVertical.value}
          prefixCls={prefixCls.value}
          handleRender={handleRender}
          activeHandleRender={activeHandleRender}
          onChangeComplete={onInternalChangeComplete}
          onChange={(...args) => {
            emit('update:value', ...args)
            emit('change', ...args)
          }}
          v-slots={{ mark: slots.mark }}
          ref={sliderRef}
        />
      )
    }
  },
  {
    name: 'ASlider',
    inheritAttrs: false,
  },
)

;(Slider as any).install = (app: App) => {
  app.component(Slider.name, Slider)
}

type SliderInstance<Props, Value extends SliderValue> = {
  $props: Props & PublicProps
  $slots: SliderSlots
  $emit: import('vue').EmitFn<SliderEmits<Value>>
} & SliderRef

interface SliderConstructor {
  // Templates pass `aria-*`, `data-*` and other attributes here. Without the index signature
  // they are excess properties, and no overload matches.
  new (props: SliderSingleProps & Record<string, any>): SliderInstance<SliderSingleProps, number>
  new (props: SliderRangeProps & Record<string, any>): SliderInstance<SliderRangeProps, number[]>
  new (props: SliderDynamicProps & Record<string, any>): SliderInstance<SliderDynamicProps, SliderValue>
  new (props: SliderInternalProps & Record<string, any>): SliderInstance<SliderInternalProps, SliderValue>
  name: string
  install: (app: App) => void
}

export default Slider as unknown as SliderConstructor
