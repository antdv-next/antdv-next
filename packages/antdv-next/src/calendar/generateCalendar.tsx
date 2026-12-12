import type { BasePickerPanelProps, Locale } from '@v-c/picker'
import type { CellRenderInfo } from '@v-c/picker/dist/interface'
import type { GenerateConfig } from '@v-c/picker/generate/index'
import type { CSSProperties, SlotsType } from 'vue'
import type { SemanticClassNamesType, SemanticStylesType } from '../_util/hooks'
import type { AnyObject, EmitsMap, VueNode } from '../_util/type'
import { PickerPanel } from '@v-c/picker'
import { clsx, merge } from '@v-c/util'
import { computed, defineComponent, ref, shallowRef, toRaw, watch } from 'vue'
import { getAttrStyleAndClass, useMergeSemantic, useSemanticRootStyle, useToArr, useToProps } from '../_util/hooks'
import { devUseWarning, isDev } from '../_util/warning'
import { useComponentBaseConfig } from '../config-provider/context'
import useCSSVarCls from '../config-provider/hooks/useCSSVarCls'
import useLocale from '../locale/useLocale'
import CalendarHeader from './Header'
import enUS from './locale/en_US'
import useStyle from './style'

export type CalendarMode = 'year' | 'month'

export type HeaderRender<DateType> = (config: {
  value: DateType
  type: CalendarMode
  onChange: (date: DateType) => void
  onTypeChange: (type: CalendarMode) => void
}) => VueNode

export interface SelectInfo {
  source: 'year' | 'month' | 'date' | 'customize'
}

export type CalendarSemanticName = keyof CalendarSemanticClassNames & keyof CalendarSemanticStyles

export interface CalendarSemanticClassNames {
  root?: string
  header?: string
  body?: string
  content?: string
  item?: string
  itemContent?: string
}

export interface CalendarSemanticStyles {
  root?: CSSProperties
  header?: CSSProperties
  body?: CSSProperties
  content?: CSSProperties
  item?: CSSProperties
  itemContent?: CSSProperties
}

export type CalendarClassNamesType<DateType> = SemanticClassNamesType<
  CalendarProps<DateType>,
  CalendarSemanticClassNames
>

export type CalendarStylesType<DateType> = SemanticStylesType<
  CalendarProps<DateType>,
  CalendarSemanticStyles
>

export interface CalendarProps<DateType> extends
  /* @vue-ignore */
  CalendarEmitsProps<DateType> {
  prefixCls?: string
  rootClass?: string
  classes?: CalendarClassNamesType<DateType>
  styles?: CalendarStylesType<DateType>
  locale?: typeof enUS
  validRange?: [DateType, DateType]
  disabledDate?: (date: DateType) => boolean
  /** @deprecated Please use fullCellRender instead. */
  dateFullCellRender?: (date: DateType) => VueNode
  /** @deprecated Please use cellRender instead. */
  dateCellRender?: (date: DateType) => VueNode
  /** @deprecated Please use fullCellRender instead. */
  monthFullCellRender?: (date: DateType) => VueNode
  /** @deprecated Please use cellRender instead. */
  monthCellRender?: (date: DateType) => VueNode
  cellRender?: (date: DateType, info: CellRenderInfo<DateType>) => VueNode
  fullCellRender?: (date: DateType, info: CellRenderInfo<DateType>) => VueNode
  headerRender?: HeaderRender<DateType>
  value?: DateType
  defaultValue?: DateType
  mode?: CalendarMode
  fullscreen?: boolean
  showWeek?: boolean
  // onChange?: (date: DateType) => void
  // onPanelChange?: (date: DateType, mode: CalendarMode) => void
  // onSelect?: (date: DateType, selectInfo: SelectInfo) => void
}

export interface CalendarRef {
  nativeElement: HTMLDivElement
}

export const calendarProps = [
  'prefixCls',
  'rootClass',
  'classes',
  'styles',
  'locale',
  'validRange',
  'disabledDate',
  'dateFullCellRender',
  'dateCellRender',
  'monthFullCellRender',
  'monthCellRender',
  'cellRender',
  'fullCellRender',
  'headerRender',
  'value',
  'defaultValue',
  'mode',
  'fullscreen',
  'showWeek',
]

export interface CalendarSlots<DateType = AnyObject> {
  dateFullCellRender?: (ctx: { date: DateType }) => any
  dateCellRender?: (ctx: { date: DateType }) => any
  monthFullCellRender?: (ctx: { date: DateType }) => any
  monthCellRender?: (ctx: { date: DateType }) => any
  cellRender?: (ctx: { date: DateType, info: CellRenderInfo<DateType> }) => any
  fullCellRender?: (ctx: { date: DateType, info: CellRenderInfo<DateType> }) => any
  headerRender?: (config: { value: DateType, type: CalendarMode, onChange: (date: DateType) => void, onTypeChange: (type: CalendarMode) => void }) => any
  [key: string]: any
}

export type CalendarEmits<DateType = AnyObject> = EmitsMap<{
  'change': (date: DateType) => void
  'update:value': (date: DateType) => void
  'panelChange': (date: DateType, mode: CalendarMode) => void
  'select': (date: DateType, selectInfo: SelectInfo) => void
}>
export interface CalendarEmitsProps<DateType = AnyObject> {
  onChange?: CalendarEmits<DateType>['change']
  'onUpdate:value'?: CalendarEmits<DateType>['update:value']
  onPanelChange?: CalendarEmits<DateType>['panelChange']
  onSelect?: CalendarEmits<DateType>['select']
}

function isSameYear<T extends AnyObject>(date1: T, date2: T, config: GenerateConfig<T>) {
  const { getYear } = config
  return date1 && date2 && getYear(date1) === getYear(date2)
}

function isSameMonth<T extends AnyObject>(date1: T, date2: T, config: GenerateConfig<T>) {
  const { getMonth } = config
  return isSameYear(date1, date2, config) && getMonth(date1) === getMonth(date2)
}

function isSameDate<T extends AnyObject>(date1: T, date2: T, config: GenerateConfig<T>) {
  const { getDate } = config
  return isSameMonth(date1, date2, config) && getDate(date1) === getDate(date2)
}

function generateCalendar<DateType extends AnyObject>(generateConfig: GenerateConfig<DateType>) {
  const Calendar = defineComponent<
    CalendarProps<DateType>,
    CalendarEmits<DateType>,
    string,
    SlotsType<CalendarSlots<DateType>>
  >(
    (props = { fullscreen: true }, { slots, attrs, emit, expose }) => {
      const {
        prefixCls,
        direction,
        class: contextClassName,
        style: contextStyle,
        classes: contextClassNames,
        styles: contextStyles,
      } = useComponentBaseConfig('calendar', props as any, [], 'picker')

      const mergedProps = computed(() => ({
        ...props,
        mode: props.mode,
        fullscreen: props.fullscreen,
        showWeek: props.showWeek,
      }))

      const contextStyleRoot = useSemanticRootStyle(contextStyle)

      const [mergedClassNames, mergedStyles] = useMergeSemantic<
        CalendarClassNamesType<DateType>,
        CalendarStylesType<DateType>,
        CalendarProps<DateType>
      >(
        useToArr(contextClassNames, computed(() => props.classes)),
        useToArr(contextStyles, contextStyleRoot as any, computed(() => props.styles)),
        useToProps(mergedProps as any),
      )

      const rootCls = useCSSVarCls(prefixCls)
      const [hashId, cssVarCls] = useStyle(prefixCls, rootCls)

      const today = generateConfig.getNow()
      const calendarPrefixCls = computed(() => `${prefixCls.value}-calendar`)

      if (isDev) {
        const warning = devUseWarning('Calendar')
        ;[
          ['dateFullCellRender', 'fullCellRender'],
          ['dateCellRender', 'cellRender'],
          ['monthFullCellRender', 'fullCellRender'],
          ['monthCellRender', 'cellRender'],
        ].forEach(([deprecatedName, newName]) => {
          warning.deprecated(!((props as any)[deprecatedName!] !== undefined), deprecatedName!, newName!)
        })
      }

      const innerValue = ref<DateType>(props.defaultValue || generateConfig.getNow())
      const innerMode = ref<CalendarMode>(props.mode || 'month')

      watch(
        () => props.value,
        (val) => {
          if (val !== undefined) {
            innerValue.value = val
          }
        },
      )

      watch(
        () => props.mode,
        (val) => {
          if (val !== undefined) {
            innerMode.value = val
          }
        },
      )

      const mergedValue = computed(() => props.value ?? innerValue.value)
      const mergedMode = computed(() => props.mode ?? innerMode.value)
      const panelMode = computed(() => (mergedMode.value === 'year' ? 'month' : 'date'))

      const mergedDisabledDate = computed(() => {
        return (date: DateType) => {
          const notInRange = props.validRange
            ? (generateConfig.isAfter(props.validRange[0], date)
              && !isSameDate(date, props.validRange[0], generateConfig))
            || (generateConfig.isAfter(date, props.validRange[1])
              && !isSameDate(date, props.validRange[1], generateConfig))
            : false
          return notInRange || !!props.disabledDate?.(date)
        }
      })

      const triggerPanelChange = (date: DateType, newMode: CalendarMode) => {
        emit('panelChange', date, newMode)
      }

      const triggerChange = (date: DateType) => {
        const prevValue = mergedValue.value
        if (props.value === undefined) {
          innerValue.value = date
        }

        if (!isSameDate(date, prevValue, generateConfig)) {
          if (
            (panelMode.value === 'date' && !isSameMonth(date, prevValue, generateConfig))
            || (panelMode.value === 'month' && !isSameYear(date, prevValue, generateConfig))
          ) {
            triggerPanelChange(date, mergedMode.value)
          }

          emit('update:value', date)
          emit('change', date)
        }
      }

      const triggerModeChange = (newMode: CalendarMode) => {
        if (props.mode === undefined) {
          innerMode.value = newMode
        }
        triggerPanelChange(mergedValue.value, newMode)
      }

      const onInternalSelect = (date: DateType, source: SelectInfo['source']) => {
        triggerChange(date)
        emit('select', date, { source })
      }

      const resolveRender = (
        key: keyof CalendarSlots<DateType>,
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

      const dateRender = (date: DateType, info: CellRenderInfo<DateType>) => {
        if (slots.fullCellRender || props.fullCellRender) {
          return resolveRender('fullCellRender', [date, info], { date, info })
        }
        if (slots.dateFullCellRender || props.dateFullCellRender) {
          return resolveRender('dateFullCellRender', [date], { date })
        }

        const cellContent = slots.cellRender || props.cellRender
          ? resolveRender('cellRender', [date, info], { date, info })
          : resolveRender('dateCellRender', [date], { date })

        return (
          <div
            class={clsx(`${prefixCls.value}-cell-inner`, `${calendarPrefixCls.value}-date`, {
              [`${calendarPrefixCls.value}-date-today`]: isSameDate(today, date, generateConfig),
            })}
          >
            <div class={`${calendarPrefixCls.value}-date-value`}>
              {String(generateConfig.getDate(date)).padStart(2, '0')}
            </div>
            <div
              class={clsx(
                `${calendarPrefixCls.value}-date-content`,
                mergedClassNames.value.itemContent,
              )}
              style={mergedStyles.value.itemContent}
            >
              {cellContent}
            </div>
          </div>
        )
      }

      const monthRender = (date: DateType, info: CellRenderInfo<DateType>) => {
        if (slots.fullCellRender || props.fullCellRender) {
          return resolveRender('fullCellRender', [date, info], { date, info })
        }
        if (slots.monthFullCellRender || props.monthFullCellRender) {
          return resolveRender('monthFullCellRender', [date], { date })
        }

        const months = info.locale!.shortMonths || generateConfig.locale.getShortMonths!(info.locale!.locale)

        const cellContent = slots.cellRender || props.cellRender
          ? resolveRender('cellRender', [date, info], { date, info })
          : resolveRender('monthCellRender', [date], { date })

        return (
          <div
            class={clsx(`${prefixCls.value}-cell-inner`, `${calendarPrefixCls.value}-date`, {
              [`${calendarPrefixCls.value}-date-today`]: isSameMonth(today, date, generateConfig),
            })}
          >
            <div class={`${calendarPrefixCls.value}-date-value`}>
              {months[generateConfig.getMonth(date)]}
            </div>
            <div
              class={clsx(
                `${calendarPrefixCls.value}-date-content`,
                mergedClassNames.value.itemContent,
              )}
              style={mergedStyles.value.itemContent}
            >
              {cellContent}
            </div>
          </div>
        )
      }

      const [contextLocale] = useLocale('Calendar', enUS)
      const locale = computed(() => merge(contextLocale?.value, props.locale || {}))

      const mergedCellRender: BasePickerPanelProps['cellRender'] = (current, info) => {
        if (info.type === 'date') {
          return dateRender(current, info)
        }

        if (info.type === 'month') {
          return monthRender(current, {
            ...info,
            locale: locale.value?.lang,
          })
        }
      }

      const splitClassNames = computed(() => {
        const { root, header, ...panelClassNames } = mergedClassNames.value
        return {
          root,
          header,
          panelClassNames,
        }
      })

      const splitStyles = computed(() => {
        const { root, header, ...panelStyles } = mergedStyles.value
        return {
          root,
          header,
          panelStyles,
        }
      })

      const nativeElementRef = shallowRef<HTMLDivElement>()
      expose({
        nativeElement: nativeElementRef,
      })

      return () => {
        const rawProps = toRaw(props)
        const { className, style, restAttrs } = getAttrStyleAndClass(attrs)

        const { root, header, panelClassNames } = splitClassNames.value
        const { root: rootStyle, header: headerStyle, panelStyles } = splitStyles.value

        const headerConfig = {
          value: mergedValue.value,
          type: mergedMode.value,
          onChange: (nextDate: DateType) => {
            onInternalSelect(nextDate, 'customize')
          },
          onTypeChange: triggerModeChange,
        }

        const hasHeaderRender = slots.headerRender || rawProps.headerRender
        const headerNode = hasHeaderRender
          ? resolveRender('headerRender', [headerConfig], headerConfig)
          : undefined

        return (
          <div
            ref={nativeElementRef}
            class={clsx(
              calendarPrefixCls.value,
              {
                [`${calendarPrefixCls.value}-full`]: rawProps.fullscreen !== false,
                [`${calendarPrefixCls.value}-mini`]: rawProps.fullscreen === false,
                [`${calendarPrefixCls.value}-rtl`]: direction.value === 'rtl',
              },
              contextClassName.value,
              rawProps.rootClass,
              root,
              rootCls.value,
              hashId.value,
              cssVarCls.value,
              className,
            )}
            style={{
              ...rootStyle,
              ...style,
            }}
            {...restAttrs}
          >
            {hasHeaderRender
              ? headerNode
              : (
                  <CalendarHeader
                    className={header}
                    style={headerStyle}
                    prefixCls={calendarPrefixCls.value}
                    value={mergedValue.value}
                    generateConfig={generateConfig}
                    mode={mergedMode.value}
                    fullscreen={rawProps.fullscreen !== false}
                    locale={locale.value?.lang as Locale}
                    validRange={rawProps.validRange}
                    onChange={onInternalSelect}
                    onModeChange={triggerModeChange}
                  />
                )}
            <PickerPanel
              classNames={panelClassNames}
              styles={panelStyles}
              value={mergedValue.value}
              prefixCls={prefixCls.value}
              locale={locale.value?.lang}
              generateConfig={generateConfig}
              cellRender={mergedCellRender}
              onSelect={(nextDate: DateType) => {
                onInternalSelect(nextDate, panelMode.value)
              }}
              mode={panelMode.value}
              picker={panelMode.value}
              disabledDate={mergedDisabledDate.value}
              hideHeader
              showWeek={rawProps.showWeek}
            />
          </div>
        )
      }
    },
    {
      name: 'ACalendar',
      inheritAttrs: false,
    },
  )

  return Calendar
}

export default generateCalendar
