import type { Reference, TableProps as VcTableProps } from '@v-c/table'
import type { CSSProperties, InjectionKey, Ref, SlotsType } from 'vue'
import type { SemanticClassNamesType, SemanticStylesType } from '../_util/hooks'
import type { Breakpoint } from '../_util/responsiveObserver.ts'
import type { AnyObject, EmitsMap, VueNode } from '../_util/type.ts'
import type { ComponentBaseProps } from '../config-provider/context.ts'
import type { SizeType } from '../config-provider/SizeContext'
import type { PaginationSemanticClassNames, PaginationSemanticStyles } from '../pagination/interface.ts'
import type { SpinProps } from '../spin'
import type { FilterState } from './hooks/useFilter'
import type { SortState } from './hooks/useSorter'
import type {
  ColumnsType,
  ColumnType,
  FilterDropdownProps,
  FilterValue,
  GetPopupContainer,
  Key,
  SorterResult,
  SorterTooltipProps,
  SortOrder,
  TableAction,
  TableCurrentDataSource,
  TableLocale,
  TablePaginationConfig,
  TableRowSelection,
} from './interface.ts'
import VcTable, { INTERNAL_HOOKS, VirtualTable as VcVirtualTable } from '@v-c/table'
import { clsx } from '@v-c/util'
import pickAttrs from '@v-c/util/dist/pickAttrs'
import { omit } from 'es-toolkit'
import { computed, defineComponent, h, inject, isReactive, isShallow, provide, shallowRef, toRaw, watch, watchEffect } from 'vue'
import { getAttrStyleAndClass, mergeClassNames, mergeStyles, resolveStyleOrClass, useMergeSemantic, useSemanticRootStyle, useToArr, useToProps } from '../_util/hooks'
import { useSlotSources } from '../_util/hooks/useSlotSources.ts'
import { useTrackedSlots } from '../_util/hooks/useTrackedSlots.ts'
import scrollTo from '../_util/scrollTo.ts'
import { getSlotPropsFnRun, toPropsRefs } from '../_util/tools.ts'
import { devUseWarning, isDev } from '../_util/warning.ts'
import ConfigProvider from '../config-provider'
import { useComponentBaseConfig, useConfig } from '../config-provider/context.ts'
import { DefaultRenderEmpty } from '../config-provider/defaultRenderEmpty.tsx'
import { useConfigField } from '../config-provider/hooks/useConfigField.ts'
import useCSSVarCls from '../config-provider/hooks/useCSSVarCls.ts'
import { useSize } from '../config-provider/hooks/useSize.ts'
import { useBreakpoint } from '../grid/hooks/useBreakpoint'
import defaultLocale from '../locale/en_US.ts'
import useLocale from '../locale/useLocale.ts'
import Pagination from '../pagination'
import Spin from '../spin'
import { useToken } from '../theme/internal'
import createExpandIcon from './ExpandIcon.tsx'
import useColumnTitleProps from './hooks/useColumnTitleProps.ts'
import useContainerWidth from './hooks/useContainerWidth.ts'
import useFilledColumns from './hooks/useFilledColumns.ts'
import useFilter, { collectFilterStates, generateFilterInfo, getFilterData, getMergedFilterStates } from './hooks/useFilter'
import useLazyKVMap from './hooks/useLazyKVMap.ts'
import usePagination, { DEFAULT_PAGE_SIZE, getPaginationParam } from './hooks/usePagination.ts'
import useSelection from './hooks/useSelection.tsx'
import useSorter, { getSortData } from './hooks/useSorter.tsx'
import useSpinProps from './hooks/useSpinProps.ts'
import useTitleColumns, { getCellColumn } from './hooks/useTitleColumns.ts'
import useStyle from './style'
import { TableMeasureRowContextProvider } from './TableMeasureRowContext.ts'
import { getPaginationSize, normalizePlacement } from './util.ts'
import { convertColumnsToColumnProps, hasColumnFns, isInternalColumn, isSameColumns, isSameContent, isSameFields, snapshotColumns } from './utils.ts'

const EMPTY_LIST: AnyObject[] = []

// Aria props are injected into the scroll header `<table>` so screen readers
// can still read them when the header is rendered in a separate fixed table.
// `component` keeps any consumer-provided `components.header.table` so the
// escape hatch is preserved while aria props are merged on top.
interface HeaderTableContextValue {
  ariaProps?: Record<string, any>
  component?: any
}
const HeaderTableContextKey: InjectionKey<Ref<HeaderTableContextValue>> = Symbol('HeaderTableContext')

export interface HeaderTableProps {}

export type HeaderTableEmits = EmitsMap<{
  [key: string]: (...args: any[]) => void
}>

export interface HeaderTableSlots {
  default?: () => any
}

const HeaderTable = defineComponent<
  HeaderTableProps,
  HeaderTableEmits,
  string,
  SlotsType<HeaderTableSlots>
>(
  (_props, { slots, attrs }) => {
    const ctx = inject(HeaderTableContextKey, undefined)
    return () => {
      const { ariaProps, component } = ctx?.value ?? {}
      const Comp = component ?? 'table'
      return h(Comp, { ...ariaProps, ...attrs }, slots.default?.())
    }
  },
  {
    name: 'HeaderTable',
    inheritAttrs: false,
  },
)

export type TableSemanticName = keyof TableSemanticClassNames & keyof TableSemanticStyles

export interface TableSemanticClassNames {
  root?: string
  section?: string
  title?: string
  footer?: string
  content?: string
}

export interface TableSemanticStyles {
  root?: CSSProperties
  section?: CSSProperties
  title?: CSSProperties
  footer?: CSSProperties
  content?: CSSProperties
}

export type ComponentsSemantic = keyof ComponentsSemanticClassNames
  & keyof ComponentsSemanticStyles

export interface ComponentsSemanticClassNames {
  wrapper?: string
  cell?: string
  row?: string
}

export interface ComponentsSemanticStyles {
  wrapper?: CSSProperties
  cell?: CSSProperties
  row?: CSSProperties
}

export type TableClassNamesType<RecordType = AnyObject> = SemanticClassNamesType<
  TableProps<RecordType>,
  TableSemanticClassNames,
  {
    body?: ComponentsSemanticClassNames
    header?: ComponentsSemanticClassNames
    pagination?: PaginationSemanticClassNames
  }
>

export type TableStylesType<RecordType = AnyObject> = SemanticStylesType<
  TableProps<RecordType>,
  TableSemanticStyles,
  {
    body?: ComponentsSemanticStyles
    header?: ComponentsSemanticStyles
    pagination?: PaginationSemanticStyles
  }
>

interface ChangeEventInfo<RecordType = AnyObject> {
  pagination: {
    current?: number
    pageSize?: number
    total?: number
  }
  filters: Record<string, FilterValue | null>
  sorter: SorterResult<RecordType> | SorterResult<RecordType>[]

  filterStates: FilterState<RecordType>[]
  sorterStates: SortState<RecordType>[]

  resetPagination: (current?: number, pageSize?: number) => void
}

export interface TableProps<RecordType = AnyObject>
  extends ComponentBaseProps,
  Omit<
    VcTableProps<RecordType>,
    | 'transformColumns'
    | 'internalHooks'
    | 'internalRefs'
    | 'data'
    | 'columns'
    | 'scroll'
    | 'emptyText'
    | 'className'
    | 'style'
    | 'classNames'
    | 'styles'
    | 'getPopupContainer'
    | 'onUpdate:expandedRowKeys'
    | 'onScroll'
    | 'onResizeColumn'
  > {
  classes?: TableClassNamesType<RecordType>
  styles?: TableStylesType<RecordType>
  dropdownPrefixCls?: string
  dataSource?: VcTableProps<RecordType>['data']
  column?: Partial<ColumnType<RecordType>>
  columns?: ColumnsType<RecordType>
  pagination?: false | TablePaginationConfig
  loading?: boolean | SpinProps
  size?: SizeType
  bordered?: boolean
  locale?: TableLocale

  rowSelection?: TableRowSelection<RecordType>

  getPopupContainer?: GetPopupContainer
  scroll?: VcTableProps<RecordType>['scroll'] & { scrollToFirstRowOnChange?: boolean }
  sortDirections?: SortOrder[]
  showSorterTooltip?: boolean | SorterTooltipProps
  virtual?: boolean
}

export interface InternalTableProps<RecordType = AnyObject> extends TableProps<RecordType>,
  /* @vue-ignore */
  TableEmitsProps {
  _renderTimes: number
}

export type TableEmits<RecordType = AnyObject> = EmitsMap<{
  'change': (
    pagination: TablePaginationConfig,
    filters: Record<string, FilterValue | null>,
    sorter: SorterResult<RecordType> | SorterResult<RecordType>[],
    extra: TableCurrentDataSource<RecordType>,
  ) => void
  'update:expandedRowKeys': (keys: readonly Key[]) => void
  'scroll': NonNullable<VcTableProps['onScroll']>
  /** Fired once per drag on a `resizable` column. `columnKey` is the key the width is tracked by (the column `key`, or its position when unset). */
  'resizeColumn': (width: number, column: ColumnType<RecordType>, columnKey: Key) => void
}>

export interface TableExpose extends Reference {}
export type TableRef = TableExpose
export interface TableEmitsProps<RecordType = AnyObject> {
  onChange?: TableEmits<RecordType>['change']
  'onUpdate:expandedRowKeys'?: TableEmits<RecordType>['update:expandedRowKeys']
  onScroll?: TableEmits<RecordType>['scroll']
  onResizeColumn?: TableEmits<RecordType>['resizeColumn']
}

export interface TableSlots<RecordType = AnyObject> {
  default?: () => any
  title?: (data: readonly RecordType[]) => any
  footer?: (data: readonly RecordType[]) => any
  summary?: (data: readonly RecordType[]) => any
  emptyText?: () => any
  expandIcon?: (info: any) => any
  expandedRowRender?: (ctx: { record: RecordType, index: number, indent: number, expanded: boolean }) => any
  headerCell?: (ctx: { column: ColumnType<RecordType>, index: number, text: any }) => any
  bodyCell?: (ctx: { column: ColumnType<RecordType>, index: number, text: any, record: RecordType }) => any
  filterDropdown?: (ctx: FilterDropdownProps & { column: ColumnType<RecordType> }) => any
  filterIcon?: (ctx: { column: ColumnType<RecordType>, filtered: boolean }) => any
}

function resolvePanelRender<RecordType>(
  slots: TableSlots<RecordType>,
  props: TableProps<RecordType>,
  key: 'title' | 'footer' | 'summary',
  /** Panels run again when it changes */
  version?: Ref<unknown>,
) {
  if (slots[key] || (props as any)[key]) {
    return (data: readonly RecordType[]) => {
      void version?.value
      return getSlotPropsFnRun(slots, props, key, true, data)
    }
  }
  return undefined
}

const defaults = {
  showSorterTooltip: { target: 'full-header' },
} as any
const InternalTable = defineComponent<
  InternalTableProps,
  TableEmits,
  string,
  SlotsType<TableSlots>
>(
  (props = defaults, { slots, emit, attrs, expose }) => {
    const {
      prefixCls,
      direction,
      getPrefixCls,
      class: contextClassName,
      style: contextStyle,
      classes: contextClassNames,
      styles: contextStyles,
      renderEmpty,
      getPopupContainer: contextGetPopupContainer,
      virtual: contextVirtual,
      bodyCell: contextBodyCell,
      headerCell: contextHeaderCell,
      rowKey: contextRowKey,
      scroll: contextScroll,
      column: contextColumn,
      expandable: contextExpandable,
    } = useComponentBaseConfig('table', props, ['bodyCell', 'headerCell', 'rowKey', 'scroll', 'column', 'expandable'])

    const configCtx = useConfig()
    const contextTransformCellText = useConfigField(configCtx, 'transformCellText')

    const mergedScroll = computed(() => props.scroll ?? contextScroll.value)

    // Aria props passed to <a-table> land in attrs; re-apply them to the scroll
    // header table via a custom `components.header.table` (#58339).
    const ariaProps = computed(() => pickAttrs(attrs, { aria: true }) as Record<string, any>)
    const hasAriaProps = computed(() => Object.keys(ariaProps.value).length > 0)
    provide(HeaderTableContextKey, computed<HeaderTableContextValue>(() => ({
      ariaProps: ariaProps.value,
      component: props.components?.header?.table,
    })))
    const { classes, styles } = toPropsRefs(props, 'classes', 'styles')

    const mergedSize = useSize(computed(() => props.size))

    const mergedProps = computed(() => {
      return {
        ...props,
        size: mergedSize.value,
        bordered: props.bordered,
      } as TableProps
    })

    const contextStyleRoot = useSemanticRootStyle(contextStyle)
    const [mergedClassNames, mergedStyles] = useMergeSemantic<
      TableClassNamesType,
      TableStylesType,
      TableProps
    >(
      useToArr(contextClassNames, classes),
      useToArr(contextStyles, contextStyleRoot as any, styles),
      useToProps(mergedProps),
      computed(() => ({
        pagination: { _default: 'root' },
        header: { _default: 'wrapper' },
        body: { _default: 'wrapper' },
      })),
    )

    const [tableLocale] = useLocale('Table', defaultLocale.Table)
    const [globalLocale] = useLocale('global', defaultLocale.global)

    const rawData = shallowRef(props?.dataSource || EMPTY_LIST)
    watch(() => props.dataSource, () => {
      rawData.value = props?.dataSource || EMPTY_LIST
    })
    const internalRefs = {
      body: shallowRef<HTMLDivElement | null>(null),
    } as NonNullable<VcTableProps['internalRefs']>

    const rootCls = useCSSVarCls(prefixCls)
    const [hashId, cssVarCls] = useStyle(prefixCls, rootCls)

    // The render functions of these slots keep one identity, so `@v-c/table` can't tell when the
    // slot behind them is replaced (e.g. `v-if` / `v-else` templates). Reading the slot
    // source inside them re-renders just the cells and expanded rows that use it; a new
    // function would re-render every row.
    const { sources: slotSources, renderNotifier } = useSlotSources([
      'headerCell',
      'bodyCell',
      'expandedRowRender',
      'expandIcon',
      'filterDropdown',
      'filterIcon',
    ])

    const trackedSlots = useTrackedSlots(slots)
    // Columns from a previous run of the slot. They are used again while they are equal, so
    // a parent that only re-renders does not rebuild every column.
    let slotColumns: any[] | undefined
    let slotColumnsSnapshot: any[] = []
    const rawColumns = computed(() => {
      if (props.columns) {
        return props.columns
      }
      const children = trackedSlots.default?.() ?? []
      const columns = convertColumnsToColumnProps(children)
      if (!slotColumns || !isSameColumns(slotColumnsSnapshot, columns)) {
        slotColumns = columns
        slotColumnsSnapshot = snapshotColumns(columns)
      }
      return slotColumns
    })

    const baseColumns = useFilledColumns(
      rawColumns as any,
      computed(() => (props.column ?? contextColumn.value)),
    )

    const needResponsive = computed(() => baseColumns.value.some((col: any) => col.responsive))
    const screens = useBreakpoint(needResponsive, null)

    const mergedColumns = computed(() => {
      // Without responsive columns the list must stay referentially stable:
      // `screens` is refreshed after mount, and a fresh array here would make
      // @v-c/table rebuild every column and re-render every row.
      if (!needResponsive.value) {
        return baseColumns.value
      }
      const matched = new Set(Object.keys(screens.value || {}).filter(m => screens.value?.[m as Breakpoint]))
      return baseColumns.value.filter((c: any) => !c.responsive || c.responsive.some((r: Breakpoint) => matched.has(r)))
    })

    const tableProps = computed(() =>
      omit(props, [
        'classes',
        'styles',
        'dataSource',
        'columns',
        'pagination',
        'loading',
        'size',
        'bordered',
        'rowSelection',
        'locale',
        'rootClass',
        'dropdownPrefixCls',
        'scroll',
        'sortDirections',
        'showSorterTooltip',
        'virtual',
        '_renderTimes',
      ]),
    )

    const hasExpandIcon = computed(() => !!slotSources.expandIcon.value)
    const renderExpandIcon = (info: any) => {
      void slotSources.expandIcon.value
      return slots.expandIcon?.(info)
    }
    const mergedExpandable = computed(() => {
      const { expandable, ...legacyExpandableProps } = props
      const baseExpandable = expandable !== undefined
        ? { ...legacyExpandableProps, ...expandable }
        : { ...legacyExpandableProps }

      if ((baseExpandable as any).showExpandColumn === false) {
        ;(baseExpandable as any).expandIconColumnIndex = -1
      }

      if (hasExpandIcon.value) {
        ;(baseExpandable as any).expandIcon = renderExpandIcon
      }

      return baseExpandable as any
    })

    // These slots may show up after setup (`v-if` on the template). Only their presence
    // feeds the columns, so swapping one for another doesn't rebuild every column.
    const hasFilterDropdown = computed(() => !!slotSources.filterDropdown.value)
    const hasFilterIcon = computed(() => !!slotSources.filterIcon.value)
    const hasExpandedRowRender = computed(() => !!slotSources.expandedRowRender.value)
    // Whether new columns make the table call user functions, for its header or its rows
    const columnsCallUserFns = computed(() =>
      hasExpandedRowRender.value
      || hasFilterDropdown.value
      || hasFilterIcon.value
      || !!mergedExpandable.value.expandedRowRender
      || typeof mergedExpandable.value.expandedRowClassName === 'function'
      || typeof props.components?.body === 'function'
      || !!props.onHeaderRow
      || !!props.rowSelection?.onCell
      || hasColumnFns(mergedColumns.value),
    )

    // Parents often pass inline objects, so keep the last value while the next one is equal: a new
    // one renders the header and every row. With user functions that run then it is always
    // replaced, since they may read plain state.
    const rendersUserFns = computed(() => {
      const { renderCell, columnTitle, getTitleCheckboxProps } = props.rowSelection || {}
      return columnsCallUserFns.value
        || !!(slotSources.headerCell.value || props.headerCell || contextHeaderCell.value)
        || !!(renderCell || columnTitle || getTitleCheckboxProps)
    })
    const useKeepEqual = <T,>(getValue: () => T, isSame: (prev: any, next: any) => boolean) =>
      computed<T>((prev) => {
        const next = getValue()
        return prev && next && !rendersUserFns.value && isSame(prev, next) ? prev : next
      })

    const mergedLocale = useKeepEqual(() => ({ ...tableLocale?.value, ...(props.locale || {}) }), isSameFields)
    const tableClassNames = useKeepEqual(() => mergedClassNames.value, isSameContent)
    const tableStyles = useKeepEqual(() => mergedStyles.value, isSameContent)
    const showSorterTooltip = useKeepEqual(() => {
      const tooltip = props.showSorterTooltip!
      return tooltip && typeof tooltip === 'object' ? { ...tooltip } : tooltip
    }, isSameFields)

    const childrenColumnName = computed(() => mergedExpandable.value.childrenColumnName || 'children')

    const getRowKey = computed(() => {
      if (typeof props.rowKey === 'function') {
        return props.rowKey
      }
      if (!props.rowKey && contextRowKey.value && typeof contextRowKey.value === 'function') {
        return contextRowKey.value
      }
      const rowKey = props.rowKey || contextRowKey.value as string || 'key'
      return (record: any) => record?.[rowKey]
    })

    if (isDev) {
      const warning = devUseWarning('Table')
      warning(
        !(typeof props.rowKey === 'function' && props.rowKey.length > 1),
        'usage',
        '`index` parameter of `rowKey` function is deprecated. There is no guarantee that it will work as expected.',
      )
    }

    const [getRecordByKey] = useLazyKVMap(rawData as any, childrenColumnName, getRowKey)

    const changeEventInfo: Partial<ChangeEventInfo> = {}

    let getCurrentDataSource: (sorterStates: SortState[], filterStates: FilterState[]) => AnyObject[]

    const triggerOnChange = (
      info: Partial<ChangeEventInfo>,
      action: TableAction,
      reset = false,
    ) => {
      const changeInfo = {
        ...changeEventInfo,
        ...info,
      }

      if (reset) {
        changeEventInfo.resetPagination?.()

        if (changeInfo.pagination?.current) {
          changeInfo.pagination.current = 1
        }

        if (props.pagination && typeof props.pagination === 'object') {
          ;(props.pagination as any).onChange?.(1, changeInfo.pagination?.pageSize)
        }
      }

      if (
        mergedScroll.value
        && mergedScroll.value.scrollToFirstRowOnChange !== false
        && internalRefs.body?.value
      ) {
        const prefersReducedMotion = window.matchMedia?.('(prefers-reduced-motion: reduce)')
        scrollTo(0, {
          getContainer: () => internalRefs.body.value!,
          duration: prefersReducedMotion?.matches ? 0 : undefined,
        })
      }
      emit('change', changeInfo.pagination!, changeInfo.filters!, changeInfo.sorter!, {
        currentDataSource: getCurrentDataSource(changeInfo.sorterStates!, changeInfo.filterStates!),
        action,
      })
    }

    const onSorterChange = (
      sorter: SorterResult | SorterResult[],
      sorterStates: SortState[],
    ) => {
      triggerOnChange(
        {
          sorter,
          sorterStates,
        },
        'sort',
        false,
      )
    }

    const [transformSorterColumns, sortStates, sorterTitleProps, getSorters] = useSorter({
      prefixCls,
      mergedColumns: mergedColumns as any,
      // Pass `baseColumns` (pre-responsive) so `defaultSortOrder` and controlled
      // `sortOrder` on a `responsive` column are still honored when the column
      // is hidden at the current breakpoint.
      // See: https://github.com/ant-design/ant-design/issues/32847
      baseColumns: baseColumns as any,
      onSorterChange,
      sortDirections: computed(() => props.sortDirections || ['ascend', 'descend']),
      tableLocale: mergedLocale,
      showSorterTooltip,
      globalLocale,
    })

    const sortedData = computed(() =>
      getSortData(rawData.value as any, sortStates.value, childrenColumnName.value),
    )

    const filterStates = shallowRef<FilterState[]>(
      // Use `baseColumns` (pre-responsive) so that controlled `filteredValue` on a
      // `responsive` column still applies when the column is hidden at the current
      // breakpoint.
      // See: https://github.com/ant-design/ant-design/pull/59198
      collectFilterStates((baseColumns.value ?? mergedColumns.value) as any, true),
    )
    const filterStateWarning = isDev ? devUseWarning('Table') : undefined
    const mergedFilterStates = computed(() =>
      getMergedFilterStates(
        mergedColumns.value as any,
        filterStates.value,
        filterStateWarning,
        baseColumns.value as any,
      ),
    )
    const filters = computed(() => generateFilterInfo(mergedFilterStates.value))
    const onFilterChange = (filters: Record<string, FilterValue | null>, filterStates: FilterState[]) => {
      triggerOnChange({ filters, filterStates }, 'filter', true)
    }

    const mergedData = computed(() =>
      getFilterData(sortedData.value as any, mergedFilterStates.value, childrenColumnName.value),
    )

    // Reuses what the table shows for the part that the event doesn't change. The result is always
    // a new array, since users may change it. Plain data or records may have been changed in place,
    // which what is shown doesn't have yet.
    getCurrentDataSource = (sorterStates, filterStates) => {
      const isDeepReactive = (value: unknown) => isReactive(value) && !isShallow(value)
      const isSortedData = sorterStates === sortStates.value
        && isDeepReactive(rawData.value) && rawData.value.every(isDeepReactive)
      if (isSortedData && filterStates === mergedFilterStates.value) {
        return mergedData.value.slice()
      }
      return getFilterData(
        isSortedData
          ? sortedData.value.slice()
          : getSortData(rawData.value as any, sorterStates, childrenColumnName.value),
        filterStates,
        childrenColumnName.value,
      )
    }

    const onPaginationChange = (current: number, pageSize: number) => {
      triggerOnChange(
        {
          pagination: { ...changeEventInfo.pagination, current, pageSize },
        },
        'paginate',
      )
    }

    const [mergedPagination, resetPagination] = usePagination(
      computed(() => mergedData.value.length),
      onPaginationChange,
      computed(() => props.pagination!),
    )

    watchEffect(() => {
      changeEventInfo.sorter = getSorters()
      changeEventInfo.sorterStates = sortStates.value
      changeEventInfo.filters = filters.value
      changeEventInfo.filterStates = mergedFilterStates.value
      changeEventInfo.pagination = props.pagination === false
        ? {}
        : getPaginationParam(mergedPagination.value, props.pagination)
      changeEventInfo.resetPagination = resetPagination
    })

    const [, token] = useToken()
    const mergedRowSelection = computed(() => {
      if (props.rowSelection && typeof props.rowSelection === 'object') {
        return {
          columnWidth: token.value.Table?.selectionColumnWidth,
          ...props.rowSelection,
        }
      }
      return props.rowSelection
    })

    const pageData = computed(() => {
      if (props.pagination === false || !(mergedPagination.value as any).pageSize) {
        return mergedData.value
      }

      const { current = 1, total, pageSize = DEFAULT_PAGE_SIZE } = mergedPagination.value as TablePaginationConfig
      if (isDev) {
        const warning = devUseWarning('Table')
        warning(current > 0, 'usage', '`current` should be positive number.')
      }

      if (mergedData.value.length < (total || 0)) {
        if (mergedData.value.length > pageSize) {
          if (isDev) {
            const warning = devUseWarning('Table')
            warning(
              false,
              'usage',
              '`dataSource` length is less than `pagination.total` but large than `pagination.pageSize`. Please make sure your config correct data with async mode.',
            )
          }
          return mergedData.value.slice((current - 1) * pageSize, current * pageSize)
        }
        return mergedData.value
      }

      return mergedData.value.slice((current - 1) * pageSize, current * pageSize)
    })

    const [transformSelectionColumns, { selectedKeys, selectedKeySet, selectionVersion }] = useSelection(
      {
        prefixCls,
        data: mergedData,
        pageData,
        getRowKey,
        getRecordByKey,
        childrenColumnName,
        locale: mergedLocale,
        getPopupContainer: computed(() => props.getPopupContainer || contextGetPopupContainer),
      },
      mergedRowSelection,
    )

    const expandType = computed(() => {
      if (rawData.value.some(item => item?.[childrenColumnName.value])) {
        return 'nest'
      }
      if (hasExpandedRowRender.value || mergedExpandable.value.expandedRowRender) {
        return 'row'
      }
      return null
    })

    // Plain columns and records may be changed in place. The header and the rows notice that when the
    // columns are built again, so do it when the parent passes something new and finds a change.
    const inPlaceVersion = shallowRef(0)
    // Whether each record of a tree has children, which decides on its expand icon. Rows track
    // that by themselves for reactive records.
    const getHasChildren = () => {
      const result = new Map<unknown, boolean>()
      const visit = (records: unknown) => {
        if (!Array.isArray(records)) {
          return
        }
        records.forEach((record) => {
          if (result.has(record) || (isReactive(record) && !isShallow(record))) {
            return
          }
          const children = record?.[childrenColumnName.value]
          result.set(record, !!children)
          visit(children)
        })
      }
      if (expandType.value === 'nest') {
        visit(pageData.value)
      }
      return result
    }
    let shownColumns: any[] | undefined
    let shownHasChildren = new Map<unknown, boolean>()
    watch(
      [mergedRowSelection, () => props.locale, () => props.showSorterTooltip, () => props.classes, () => props.styles, mergedColumns, pageData],
      () => {
        const nextColumns = snapshotColumns(mergedColumns.value)
        const nextHasChildren = getHasChildren()
        // Rows of records that were not there before are new anyway
        const changed = shownColumns && (
          !isSameColumns(shownColumns, nextColumns)
          || Array.from(nextHasChildren).some(([record, hasChildren]) =>
            hasChildren !== (shownHasChildren.get(record) ?? hasChildren))
        )
        shownColumns = nextColumns
        shownHasChildren = nextHasChildren
        if (changed) {
          inPlaceVersion.value += 1
        }
      },
      { immediate: true },
    )

    // Changes when an active filter runs again with other filtered values, sorters, columns or records,
    // but not for a field changed in place. User functions for cells and rows may read plain state that
    // is changed together with them, e.g. a search text to highlight, so run them again then.
    const filterVersion = computed(() => {
      const isActive = mergedFilterStates.value.some(({ column, filteredKeys }) => column.onFilter && filteredKeys?.length)
      if (!isActive) {
        return undefined
      }
      void sortStates.value
      // Follows records that are added, removed or moved in place too
      return [...rawData.value]
    })
    const trackedRenders = new WeakMap<object, NonNullable<ColumnType['render']>>()
    const trackFilters = (columns: ColumnsType): ColumnsType => {
      if (!mergedFilterStates.value.length) {
        return columns
      }
      return columns.map((column: any) => {
        if (Array.isArray(column.children)) {
          return { ...column, children: trackFilters(column.children) }
        }
        const { render } = column
        if (typeof render !== 'function' || isInternalColumn(column)) {
          return column
        }
        let trackedRender = trackedRenders.get(render)
        if (!trackedRender) {
          // `#bodyCell` gets the column, and may call this as its method
          trackedRender = function (this: unknown, ...args) {
            void filterVersion.value
            return render.apply(this, args)
          }
          trackedRenders.set(render, trackedRender)
        }
        return { ...column, render: trackedRender }
      })
    }

    const internalRowClassName = (record: AnyObject, index: number, indent: number) => {
      // Both run together with this function, and may read plain state that changes with the selection
      if (typeof props.rowClassName === 'function' || props.onRow) {
        void selectedKeySet.value
        void filterVersion.value
      }
      const resolvedRowClassName = typeof props.rowClassName === 'function'
        ? props.rowClassName(record, index, indent)
        : props.rowClassName
      return clsx(
        {
          [`${prefixCls.value}-row-selected`]: selectedKeys.has(getRowKey.value(record, index)),
        },
        resolvedRowClassName,
      )
    }

    const getContainerWidth = useContainerWidth(prefixCls.value)

    const rootRef = shallowRef<HTMLDivElement | null>(null)
    const tblRef = shallowRef<any>(null)

    const tableExpose: TableExpose = {
      scrollTo: (...args: any[]) => {
        tblRef.value?.scrollTo?.(...args)
      },
      get nativeElement() {
        return rootRef.value!
      },
    }

    expose(tableExpose)

    const spinProps = useSpinProps(computed(() => props.loading))

    const mergedVirtual = computed(() => props.virtual ?? contextVirtual.value)
    const TableComponent = computed(() => mergedVirtual.value ? VcVirtualTable : VcTable)
    const listItemHeight = computed(() => {
      const { fontSize, lineHeight, lineWidth, padding, paddingXS, paddingSM } = token.value
      const fontHeight = Math.floor(fontSize * lineHeight)

      switch (mergedSize.value) {
        case 'middle':
        case 'medium':
          return paddingSM * 2 + fontHeight + lineWidth
        case 'small':
          return paddingXS * 2 + fontHeight + lineWidth
        default:
          return padding * 2 + fontHeight + lineWidth
      }
    })
    // The virtual list only applies a new row height, e.g. of a compact theme, together with new
    // rows. A new `rowKey` function makes the table create them.
    const tableRowKey = computed(() => {
      const getKey = getRowKey.value
      if (!mergedVirtual.value) {
        return getKey
      }
      void listItemHeight.value
      return (record: any, index?: number) => getKey(record, index)
    })

    const renderHeaderCell = (rawCtx: { column: ColumnType, index: number, text: any }) => {
      // Its title is the select-all checkbox or the expand-all icon
      if (isInternalColumn(rawCtx.column)) {
        return undefined
      }
      void slotSources.headerCell.value
      void selectionVersion.value
      const ctx = {
        column: getCellColumn(rawCtx.column),
        index: rawCtx.index,
        // The whole header content, with the sorter and filter controls
        get text() {
          return rawCtx.text
        },
      }
      const node = getSlotPropsFnRun(slots, props as any, 'headerCell', true, ctx)
      if (node === null || node === undefined) {
        if (contextHeaderCell.value) {
          return contextHeaderCell.value(ctx)
        }
      }
      return node
    }

    const renderBodyCell = (rawCtx: { column: ColumnType, index: number, text: any, record: any }) => {
      // `text` of an internal column is the checkbox or the expand icon, which has to stay
      if (isInternalColumn(rawCtx.column)) {
        return undefined
      }
      void slotSources.bodyCell.value
      void filterVersion.value
      const ctx = {
        column: getCellColumn(rawCtx.column),
        index: rawCtx.index,
        record: rawCtx.record,
        // `@v-c/table` tracks whether `text` is read, so don't read it here
        get text() {
          return rawCtx.text
        },
      }
      const node = getSlotPropsFnRun(slots, props as any, 'bodyCell', true, ctx)
      if (node === null || node === undefined) {
        if (contextBodyCell.value) {
          return contextBodyCell.value(ctx)
        }
        else if (contextTransformCellText.value) {
          // Read the whole config only to call the function as its method
          return configCtx.value.transformCellText?.(ctx)
        }
      }
      return node
    }
    const columnTitleProps = useColumnTitleProps(sorterTitleProps, filters)

    // ---- Everything handed to @v-c/table must be referentially stable ----
    // @v-c/table rebuilds every column object and re-renders every row when
    // `columns`, `transformColumns` or `expandable` change identity, so none of
    // these may be recreated per render; the reactive inputs are read inside.
    const transformTitleColumns = computed(() => useTitleColumns(columnTitleProps.value)[0])

    const renderExpandedRow = (record: AnyObject, index: number, indent: number, expanded: boolean) => {
      void slotSources.expandedRowRender.value
      return getSlotPropsFnRun(slots, props as any, 'expandedRowRender', true, {
        record,
        index,
        indent,
        expanded,
      })
    }
    const renderFilterDropdown = (ctx: FilterDropdownProps & { column: ColumnType }) => {
      void slotSources.filterDropdown.value
      return getSlotPropsFnRun(slots, props as any, 'filterDropdown', false, ctx)
    }
    const renderFilterIcon = (ctx: { column: ColumnType, filtered: boolean }) => {
      void slotSources.filterIcon.value
      return getSlotPropsFnRun(slots, props as any, 'filterIcon', false, ctx)
    }
    const transformFilterColumns = computed(() => useFilter({
      prefixCls: prefixCls.value,
      dropdownPrefixCls: getPrefixCls('dropdown', props.dropdownPrefixCls),
      mergedFilterStates: mergedFilterStates.value,
      filterStates,
      onFilterChange,
      filterDropdown: hasFilterDropdown.value ? renderFilterDropdown : undefined,
      filterIcon: hasFilterIcon.value ? renderFilterIcon : undefined,
      getPopupContainer: props.getPopupContainer || contextGetPopupContainer,
      locale: mergedLocale.value,
      rootClassName: clsx(props.rootClass, cssVarCls.value, rootCls.value, hashId.value),
    })[0])
    const transformColumns = (innerColumns: ColumnsType): ColumnsType => {
      void inPlaceVersion.value
      if (columnsCallUserFns.value) {
        void selectionVersion.value
        void filterVersion.value
      }
      return transformTitleColumns.value(
        transformSelectionColumns(
          trackFilters(
            transformFilterColumns.value(
              transformSorterColumns(innerColumns),
            ),
          ),
        ),
      )
    }
    if (isDev) {
      const warning = devUseWarning('Table')
      warning.deprecated(!props.expandable?.expandIcon, 'expandable.expandIcon', 'components.ExpandIcon')
    }

    // Row icons fall back to legacy renderers: slot > `expandable.expandIcon` > legacy `expandIcon` prop > ConfigProvider
    const MergedExpandIcon = createExpandIcon(
      () => mergedLocale.value,
      () => props.components?.ExpandIcon,
      () => [mergedExpandable.value.expandIcon, contextExpandable.value?.expandIcon],
    )

    const mergedExpandableConfig = computed(() => {
      const expandable = { ...mergedExpandable.value }
      // Pass origin render status into `@v-c/table`.
      // We only check when origin props use the expand icon.
      ;(expandable as any).__PARENT_RENDER_ICON__ = expandable.expandIcon

      // Remove legacy expand icon to use the merged `components.ExpandIcon`
      expandable.expandIcon = undefined

      if (expandType.value === 'nest' && expandable.expandIconColumnIndex === undefined) {
        expandable.expandIconColumnIndex = mergedRowSelection.value ? 1 : 0
      }
      else if (expandType.value === 'nest' && expandable.expandIconColumnIndex! > 0 && mergedRowSelection.value) {
        expandable.expandIconColumnIndex! -= 1
      }

      if (typeof expandable.indentSize !== 'number') {
        expandable.indentSize = typeof props.indentSize === 'number' ? props.indentSize : 15
      }

      return expandable
    })

    // `#expandedRowRender` may be a dynamic slot (`v-if` on the template), so
    // its presence has to be read at render time instead of setup time. Cache
    // the derived object to keep the reference stable for `@v-c/table`.
    let lastExpandableBase: any
    let lastExpandableHasSlot = false
    let lastExpandableConfig: any
    const resolveExpandableConfig = () => {
      const base = mergedExpandableConfig.value
      const hasSlot = !!slots.expandedRowRender
      if (base !== lastExpandableBase || hasSlot !== lastExpandableHasSlot) {
        lastExpandableBase = base
        lastExpandableHasSlot = hasSlot
        lastExpandableConfig = hasSlot
          ? { ...base, expandedRowRender: renderExpandedRow as any }
          : base
      }
      return lastExpandableConfig
    }

    // ========================== Components ==========================
    const mergedComponents = computed(() => {
      let components = props.components
      if (hasAriaProps.value) {
        components = {
          ...components,
          header: {
            ...components?.header,
            table: HeaderTable,
          },
        } as typeof components
      }
      return {
        ...components,
        ExpandIcon: MergedExpandIcon,
      } as typeof components
    })
    const measureRowRender = (measureRow: any) => (
      <TableMeasureRowContextProvider value={true}>
        <ConfigProvider getPopupContainer={node => node as HTMLElement}>
          {measureRow}
        </ConfigProvider>
      </TableMeasureRowContextProvider>
    )
    const onInternalUpdateExpandedRowKeys = (keys: readonly Key[]) => emit('update:expandedRowKeys', keys)
    const onInternalResizeColumn = (width: number, column: ColumnType, columnKey: Key) => emit('resizeColumn', width, column, columnKey)
    const onInternalScroll = (event: Event) => emit('scroll', event)

    return () => {
      const rawProps = toRaw(props)
      const { locale } = rawProps
      const mergedEmptyNodeFn = () => {
        if (spinProps.value?.spinning && rawData.value === EMPTY_LIST) {
          return null
        }
        if (slots.emptyText) {
          return getSlotPropsFnRun(slots, props as any, 'emptyText')
        }
        if (typeof locale?.emptyText !== 'undefined') {
          return locale?.emptyText
        }
        return renderEmpty?.value?.('Table') || <DefaultRenderEmpty componentName="Table" />
      }
      const mergedEmptyNode = mergedEmptyNodeFn()
      const renderPagination = (placement: 'start' | 'end' | 'center' = 'end') => {
        const paginationProps = mergedPagination.value
        const paginationSize = getPaginationSize(paginationProps.size, mergedSize.value)

        const paginationClasses: TablePaginationConfig['classes'] = info =>
          mergeClassNames(
            {},
            mergedClassNames.value.pagination,
            resolveStyleOrClass(paginationProps.classes ?? {}, info),
          )

        const paginationStyles: TablePaginationConfig['styles'] = info =>
          mergeStyles(
            resolveStyleOrClass(paginationProps.styles ?? {}, info),
            mergedStyles.value.pagination,
          )

        return (
          <Pagination
            {...paginationProps}
            classes={paginationClasses}
            styles={paginationStyles}
            class={clsx(
              `${prefixCls.value}-pagination`,
              `${prefixCls.value}-pagination-${placement}`,
            )}
            size={paginationSize}
          />
        )
      }
      const paginationNodes = (() => {
        if (props.pagination === false || !mergedPagination.value.total) {
          return { top: null, bottom: null }
        }

        let topPaginationNode: VueNode = null
        let bottomPaginationNode: VueNode = null

        const { placement, position } = mergedPagination.value
        const mergedPlacement = placement ?? position

        if (Array.isArray(mergedPlacement)) {
          const [topPos, bottomPos] = ['top', 'bottom'].map(dir => mergedPlacement.find(p => p.includes(dir)))
          const isDisable = mergedPlacement.every(p => `${p}` === 'none')
          if (!topPos && !bottomPos && !isDisable) {
            bottomPaginationNode = renderPagination()
          }
          if (topPos) {
            topPaginationNode = renderPagination(normalizePlacement(topPos))
          }
          if (bottomPos) {
            bottomPaginationNode = renderPagination(normalizePlacement(bottomPos))
          }
        }
        else {
          bottomPaginationNode = renderPagination()
        }

        if (isDev) {
          const warning = devUseWarning('Table')
          warning.deprecated(!position, 'pagination.position', 'pagination.placement')
        }

        return {
          top: topPaginationNode,
          bottom: bottomPaginationNode,
        }
      })()
      const { className, style, restAttrs } = getAttrStyleAndClass(attrs)
      const wrapperCls = clsx(
        cssVarCls.value,
        rootCls.value,
        `${prefixCls.value}-wrapper`,
        contextClassName.value,
        {
          [`${prefixCls.value}-wrapper-rtl`]: direction.value === 'rtl',
        },
        rawProps.rootClass,
        mergedClassNames.value.root,
        hashId.value,
        className,
      )

      const mergedStyle = { ...mergedStyles.value.root, ...style }

      const title = resolvePanelRender(slots, props, 'title', selectionVersion)
      const footer = resolvePanelRender(slots, props, 'footer', selectionVersion)
      const summary = resolvePanelRender(slots, props, 'summary')

      const tableClassName = clsx(
        {
          [`${prefixCls.value}-medium`]: mergedSize.value === 'middle' || mergedSize.value === 'medium',
          [`${prefixCls.value}-small`]: mergedSize.value === 'small',
          [`${prefixCls.value}-bordered`]: rawProps.bordered,
          [`${prefixCls.value}-empty`]: rawData.value.length === 0,
          [`${prefixCls.value}-no-header`]: !title && rawProps.showHeader === false,
        },
        cssVarCls.value,
        rootCls.value,
        hashId.value,
      )

      const TableComp = TableComponent.value as any
      const virtualProps = mergedVirtual.value ? { listItemHeight: listItemHeight.value } : {}

      // ============================ Scroll ============================

      return (
        <div ref={rootRef} class={wrapperCls} style={mergedStyle} data-allow-mismatch>
          <Spin spinning={false} {...(spinProps.value || {})}>
            {paginationNodes.top}
            <TableComp
              {...virtualProps}
              {...tableProps.value}
              {...restAttrs}
              components={mergedComponents.value}
              ref={tblRef}
              columns={mergedColumns.value as any}
              data={pageData.value as any}
              rowKey={tableRowKey.value as any}
              rowClassName={internalRowClassName as any}
              emptyText={mergedEmptyNode as any}
              classNames={tableClassNames.value as any}
              styles={tableStyles.value as any}
              expandable={resolveExpandableConfig()}
              prefixCls={prefixCls.value}
              direction={direction.value}
              headerCell={slots.headerCell || contextHeaderCell.value || props.headerCell ? renderHeaderCell : undefined}
              bodyCell={slots.bodyCell || props.bodyCell || contextBodyCell.value || contextTransformCellText.value ? renderBodyCell : undefined}
              className={tableClassName}
              internalHooks={INTERNAL_HOOKS}
              internalRefs={internalRefs}
              transformColumns={transformColumns as any}
              getContainerWidth={getContainerWidth}
              scroll={mergedScroll.value}
              measureRowRender={measureRowRender}
              title={title as any}
              footer={footer as any}
              summary={summary as any}
              onUpdate:expandedRowKeys={onInternalUpdateExpandedRowKeys}
              onResizeColumn={onInternalResizeColumn}
              onScroll={onInternalScroll}
            />
            {paginationNodes.bottom}
          </Spin>
          {renderNotifier()}
        </div>
      )
    }
  },
  {
    name: 'AInternalTable',
    inheritAttrs: false,
  },
)

export default InternalTable
