import type { PickerMode, PickerRef } from '@v-c/picker'
import type { Dayjs } from 'dayjs'
import type { App, CSSProperties, SlotsType } from 'vue'
import type {
  SemanticClassNamesType,
  SemanticStylesType,
} from '../_util/hooks'
import type { InputStatus } from '../_util/statusUtils'
import type { AnyObject, EmitsMap, VueNode } from '../_util/type'
import type {
  PickerProps,
  RangePickerProps,
} from '../date-picker/generatePicker'
import type { RangePickerRef, RangePickerSlots } from '../date-picker/generatePicker/generateRangePicker'
import { computed, defineComponent, shallowRef, toRaw } from 'vue'
import genPurePanel from '../_util/PurePanel.tsx'
import { toPropsRefs } from '../_util/tools'
import { devUseWarning, isDev } from '../_util/warning'
import DatePicker from '../date-picker'
import useMergedPickerSemantic from '../date-picker/hooks/useMergedPickerSemantic'
import { useVariants } from '../form/hooks/useVariant'

export type TimePickerSemanticName = keyof TimePickerSemanticClassNames
  & keyof TimePickerSemanticStyles

// import type { SemanticName } from '@rc-component/picker/interface';
export interface TimePickerSemanticClassNames {
  root?: string
  prefix?: string
  input?: string
  suffix?: string
}

// import type { SemanticName } from '@rc-component/picker/interface';
export interface TimePickerSemanticStyles {
  root?: CSSProperties
  prefix?: CSSProperties
  input?: CSSProperties
  suffix?: CSSProperties
}

export type TimePickerPanelSemanticName = keyof TimePickerPanelSemanticClassNames
  & keyof TimePickerPanelSemanticStyles

export interface TimePickerPanelSemanticClassNames {
  root?: string
  content?: string
  item?: string
  footer?: string
  container?: string
}

export interface TimePickerPanelSemanticStyles {
  root?: CSSProperties
  content?: CSSProperties
  item?: CSSProperties
  footer?: CSSProperties
  container?: CSSProperties
}

export type TimePickerClassNames = SemanticClassNamesType<
  TimePickerProps,
  TimePickerSemanticClassNames,
  { popup?: string | TimePickerPanelSemanticClassNames }
>

export type TimePickerStyles = SemanticStylesType<
  TimePickerProps,
  TimePickerSemanticStyles,
  { popup?: TimePickerPanelSemanticStyles }
>

export interface PickerTimeProps<DateType extends AnyObject> extends Omit<PickerProps<DateType>, 'picker' | 'showTime'> {

}

export interface RangePickerTimeProps<DateType extends AnyObject> extends Omit<
  RangePickerProps<DateType>,
  'showTime' | 'picker'
> {
  /** @deprecated Please use `classes.popup` instead */
  popupClassName?: string
  /** @deprecated Please use `styles.popup` instead */
  popupStyle?: CSSProperties
}

const { TimePicker: InternalTimePicker, RangePicker: InternalRangePicker } = DatePicker

export interface TimePickerLocale {
  placeholder?: string
  rangePlaceholder?: [string, string]
}

type BaseTimeRangePickerProps = Omit<RangePickerTimeProps<Dayjs>, 'picker' | 'onKeydown'>

export interface TimeRangePickerProps extends BaseTimeRangePickerProps,
  /* @vue-ignore */
  Omit<TimeRangePickerEmitsProps, keyof BaseTimeRangePickerProps> {
  /** @deprecated Please use `classes.popup` instead */
  popupClassName?: string
  /** @deprecated Please use `styles.popup` instead */
  popupStyle?: CSSProperties
}

export type TimeRangePickerEmits<DateType = Dayjs> = EmitsMap<{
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

export interface TimeRangePickerSlots extends RangePickerSlots<number> {}

export type TimeRangePickerRef = RangePickerRef

export type TimePickerRef = PickerRef

const RangePicker = defineComponent<
  TimeRangePickerProps,
  TimeRangePickerEmits,
  string,
  SlotsType<TimeRangePickerSlots>
>(
  (props, { slots, emit, expose, attrs }) => {
    const rangeRef = shallowRef<TimeRangePickerRef>()

    const onChange = (dates: Dayjs[] | null, dateStrings: [string, string]) => {
      emit('update:value', dates)
      emit('change', dates, dateStrings)
    }

    const onCalendarChange = (dates: Dayjs[], dateStrings: [string, string], info: any) => {
      emit('calendarChange', dates, dateStrings, info)
    }

    const onPanelChange = (dates: Dayjs[], modes: [PickerMode, PickerMode]) => {
      emit('panelChange', dates, modes)
    }

    const onOpenChange = (open: boolean) => {
      emit('openChange', open)
    }

    const onOk = (dates: Dayjs[]) => {
      emit('ok', dates)
    }

    const onClear = () => {
      emit('clear')
    }

    const onFocus = (e: FocusEvent, info: any) => {
      emit('focus', e, info)
    }

    const onBlur = (e: FocusEvent, info: any) => {
      emit('blur', e, info)
    }

    const onKeyDown = (e: KeyboardEvent, preventDefault: VoidFunction) => {
      emit('keydown', e, preventDefault)
    }

    expose({
      focus: (options?: Parameters<TimeRangePickerRef['focus']>[0]) => rangeRef.value?.focus?.(options),
      blur: () => rangeRef.value?.blur?.(),
      nativeElement: computed(() => rangeRef.value?.nativeElement),
    })

    return () => {
      const rawProps = toRaw(props)
      return (
        <InternalRangePicker
          {...attrs}
          {...rawProps as any}
          ref={rangeRef as any}
          picker="time"
          mode={undefined}
          onChange={onChange}
          onCalendarChange={onCalendarChange}
          onPanelChange={onPanelChange}
          onOpenChange={onOpenChange}
          onOk={onOk}
          onClear={onClear}
          onFocus={onFocus}
          onBlur={onBlur}
          onKeydown={onKeyDown}
          v-slots={slots}
        />
      )
    }
  },
  {
    name: 'ATimeRangePicker',
    inheritAttrs: false,
  },
)

type BaseTimePickerProps = Omit<PickerTimeProps<Dayjs>, 'picker' | 'classes' | 'styles' | 'onKeydown'>

export interface TimePickerProps
  extends BaseTimePickerProps,
  /* @vue-ignore */
  Omit<TimePickerEmitsProps, keyof BaseTimePickerProps> {
  /** @deprecated Please use `renderExtraFooter` instead */
  addon?: () => VueNode
  status?: InputStatus
  /** @deprecated Please use `classes.popup` instead */
  popupClassName?: string
  /** @deprecated Please use `styles.popup` instead */
  popupStyle?: CSSProperties
  rootClass?: string

  classes?: TimePickerClassNames
  styles?: TimePickerStyles
}

export interface TimePickerSlots {
  /** @deprecated Please use `renderExtraFooter` instead */
  addon?: () => any
  renderExtraFooter?: (mode: PickerMode) => any
  suffix?: () => any
  /** @deprecated Please use `suffix` instead */
  suffixIcon?: () => any
  prefix?: () => any
  [key: string]: any
}

export type TimePickerEmits<DateType = Dayjs> = EmitsMap<{
  'change': (date: DateType | DateType[] | null, dateString: string | string[]) => void
  'update:value': (date: DateType | DateType[] | null) => void
  'calendarChange': (date: DateType | DateType[], dateString: string | string[], info: any) => void
  'panelChange': (date: DateType, mode: PickerMode) => void
  'openChange': (open: boolean) => void
  'ok': (date: DateType | DateType[]) => void
  'clear': () => void
  'select': (date: DateType) => void
  'focus': (e: FocusEvent, info: any) => void
  'blur': (e: FocusEvent, info: any) => void
  'keydown': (e: KeyboardEvent, preventDefault: VoidFunction) => void
}>
export interface TimeRangePickerEmitsProps<DateType = Dayjs> {
  onChange?: TimeRangePickerEmits<DateType>['change']
  'onUpdate:value'?: TimeRangePickerEmits<DateType>['update:value']
  onCalendarChange?: TimeRangePickerEmits<DateType>['calendarChange']
  onPanelChange?: TimeRangePickerEmits<DateType>['panelChange']
  onOpenChange?: TimeRangePickerEmits<DateType>['openChange']
  onOk?: TimeRangePickerEmits<DateType>['ok']
  onClear?: TimeRangePickerEmits<DateType>['clear']
  onFocus?: TimeRangePickerEmits<DateType>['focus']
  onBlur?: TimeRangePickerEmits<DateType>['blur']
  onKeydown?: TimeRangePickerEmits<DateType>['keydown']
}

export interface TimePickerEmitsProps<DateType = Dayjs> {
  onChange?: TimePickerEmits<DateType>['change']
  'onUpdate:value'?: TimePickerEmits<DateType>['update:value']
  onCalendarChange?: TimePickerEmits<DateType>['calendarChange']
  onPanelChange?: TimePickerEmits<DateType>['panelChange']
  onOpenChange?: TimePickerEmits<DateType>['openChange']
  onOk?: TimePickerEmits<DateType>['ok']
  onClear?: TimePickerEmits<DateType>['clear']
  onSelect?: TimePickerEmits<DateType>['select']
  onFocus?: TimePickerEmits<DateType>['focus']
  onBlur?: TimePickerEmits<DateType>['blur']
  onKeydown?: TimePickerEmits<DateType>['keydown']
}

const TimePicker = defineComponent<
  TimePickerProps,
  TimePickerEmits,
  string,
  SlotsType<TimePickerSlots>
>(
  (props, { slots, emit, expose, attrs }) => {
    const {
      variant,
      bordered,
      classes,
      styles,
      popupClassName,
      popupStyle,
    } = toPropsRefs(
      props,
      'variant',
      'bordered',
      'classes',
      'styles',
      'popupClassName',
      'popupStyle',
    )

    if (isDev) {
      const warning = devUseWarning('TimePicker')
      warning.deprecated(!props.addon && !slots.addon, 'addon', 'renderExtraFooter')
    }

    const [mergedVariant] = useVariants('timePicker', variant, bordered)

    const mergedProps = computed(() => ({
      ...props,
      variant: mergedVariant.value,
    }))

    const [mergedClassNames, mergedStyles] = useMergedPickerSemantic<TimePickerProps>(
      'timePicker',
      classes,
      styles,
      popupClassName,
      popupStyle,
      mergedProps,
    )

    const pickerRef = shallowRef<PickerRef>()

    const onChange = (date: Dayjs | Dayjs[] | null, dateString: string | string[]) => {
      emit('update:value', date)
      emit('change', date, dateString)
    }

    const onCalendarChange = (date: Dayjs | Dayjs[], dateString: string | string[], info: any) => {
      emit('calendarChange', date, dateString, info)
    }

    const onPanelChange = (date: Dayjs, mode: PickerMode) => {
      emit('panelChange', date, mode)
    }

    const onOpenChange = (open: boolean) => {
      emit('openChange', open)
    }

    const onOk = (date: Dayjs | Dayjs[]) => {
      emit('ok', date)
    }

    const onClear = () => {
      emit('clear')
    }

    const onSelect = (date: Dayjs) => {
      emit('select', date)
    }

    const onFocus = (e: FocusEvent, info: any) => {
      emit('focus', e, info)
    }

    const onBlur = (e: FocusEvent, info: any) => {
      emit('blur', e, info)
    }

    const onKeyDown = (e: KeyboardEvent, preventDefault: VoidFunction) => {
      emit('keydown', e, preventDefault)
    }

    const internalRenderExtraFooter = (mode: PickerMode) => {
      const renderSlot = slots.renderExtraFooter
      if (renderSlot) {
        return renderSlot(mode)
      }
      const renderExtraFooter = props.renderExtraFooter
      if (renderExtraFooter) {
        return renderExtraFooter(mode)
      }
      const addonSlot = slots.addon
      if (addonSlot) {
        return addonSlot()
      }
      const addon = props.addon
      if (addon) {
        return addon()
      }
      return undefined
    }

    expose({
      focus: (options?: FocusOptions) => pickerRef.value?.focus?.(options),
      blur: () => pickerRef.value?.blur?.(),
      nativeElement: computed(() => pickerRef.value?.nativeElement),
    })

    return () => {
      const rawProps = toRaw(props)
      const {
        addon,
        renderExtraFooter,
        classes,
        styles,
        popupClassName,
        popupStyle,
        variant,
        bordered,
        ...restProps
      } = rawProps

      return (
        <InternalTimePicker
          {...attrs}
          {...restProps}
          ref={pickerRef as any}
          mode={undefined}
          renderExtraFooter={internalRenderExtraFooter as any}
          variant={mergedVariant.value}
          classes={mergedClassNames.value as any}
          styles={mergedStyles.value as any}
          {
            ...{
              onChange,
              onCalendarChange,
              onPanelChange,
              onOpenChange,
              onOk,
              onClear,
              onSelect,
              onFocus,
              onBlur,
              onKeydown: onKeyDown,
            } as any
          }
          v-slots={slots}
        />
      )
    }
  },
  {
    name: 'ATimePicker',
    inheritAttrs: false,
  },
)

export type MergedTimePicker = typeof TimePicker & {
  RangePicker: typeof RangePicker
  _InternalPanelDoNotUseOrYouWillBeFired: any
}

// We don't care debug panel
/* istanbul ignore next */
const PurePanel = genPurePanel(TimePicker, 'popupAlign', undefined, 'picker')
;(TimePicker as MergedTimePicker)._InternalPanelDoNotUseOrYouWillBeFired = PurePanel
;(TimePicker as MergedTimePicker).RangePicker = RangePicker

;(TimePicker as any).install = (app: App) => {
  app.component(TimePicker.name, TimePicker)
  app.component(RangePicker.name, RangePicker)
}

export default TimePicker as MergedTimePicker

export const TimeRangePicker = RangePicker
