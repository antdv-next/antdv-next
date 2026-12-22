import type { Ref } from 'vue'
import type { AnyObject } from '../../../_util/type.ts'
import type { devUseWarning } from '../../../_util/warning.ts'
import type {
  FilterDropdownProps as ColumnFilterDropdownProps,
  ColumnsType,
  ColumnTitleProps,
  ColumnType,
  FilterValue,
  GetPopupContainer,
  Key,
  SafeKey,
  TableLocale,
  TransformColumns,
} from '../../interface.ts'
import { isReactive, isShallow } from 'vue'
import { getColumnKey, getColumnPos, PLAIN_TITLE, renderColumnTitle } from '../../util.ts'
import { isSameFields } from '../../utils.ts'
import FilterDropdown, { flattenKeys, getFilterOptions } from './FilterDropdown'

export interface FilterState<RecordType = AnyObject> {
  column: ColumnType<RecordType>
  key: Key
  filteredKeys?: FilterValue | null
  forceFiltered?: boolean
}

export function collectFilterStates<RecordType extends AnyObject = AnyObject>(columns: ColumnsType<RecordType>, init: boolean, pos?: string): FilterState<RecordType>[] {
  let filterStates: FilterState<RecordType>[] = []

  ;(columns || []).forEach((column, index) => {
    const columnPos = getColumnPos(index, pos)
    const filterDropdownIsDefined = column.filterDropdown !== undefined

    if (column.filters || filterDropdownIsDefined || 'onFilter' in column) {
      const defaultValue = init ? (column.defaultFilteredValue ?? undefined) : undefined
      filterStates.push({
        column,
        key: getColumnKey(column, columnPos),
        filteredKeys: 'filteredValue' in column ? column.filteredValue : defaultValue,
        forceFiltered: column.filtered,
      })
    }

    if ('children' in column) {
      filterStates = [...filterStates, ...collectFilterStates(column.children, init, columnPos)]
    }
  })

  return filterStates
}

function injectFilter<RecordType extends AnyObject = AnyObject>(
  prefixCls: string,
  dropdownPrefixCls: string,
  columns: ColumnsType<RecordType>,
  filterStates: FilterState<RecordType>[],
  locale: TableLocale,
  triggerFilter: (filterState: FilterState<RecordType>) => void,
  getPopupContainer?: GetPopupContainer,
  pos?: string,
  rootClassName?: string,
  filterDropdown?: FilterConfig<RecordType>['filterDropdown'],
  filterIcon?: FilterConfig<RecordType>['filterIcon'],
): ColumnsType<RecordType> {
  return columns.map((column, index) => {
    const columnPos = getColumnPos(index, pos)
    const {
      filterOnClose = true,
      filterMultiple = true,
      filterMode,
      filterSearch,
    } = column as ColumnType<RecordType>

    let newColumn: ColumnsType<RecordType>[number] = column

    if (newColumn.filters || newColumn.filterDropdown) {
      const columnKey = getColumnKey(newColumn, columnPos)
      const filterState = filterStates.find(({ key }) => columnKey === key)
      newColumn = {
        ...newColumn,
        // The sorter is added first, so its column already holds the plain title
        ...{ [PLAIN_TITLE]: PLAIN_TITLE in column ? (column as any)[PLAIN_TITLE] : column.title },
        title: (renderProps: ColumnTitleProps<RecordType>) => (
          <FilterDropdown
            tablePrefixCls={prefixCls}
            prefixCls={`${prefixCls}-filter`}
            dropdownPrefixCls={dropdownPrefixCls}
            column={newColumn as any}
            filterDropdownRender={filterDropdown as any}
            filterIconRender={filterIcon as any}
            columnKey={columnKey}
            filterState={filterState as any}
            filterOnClose={filterOnClose}
            filterMultiple={filterMultiple}
            filterMode={filterMode}
            filterSearch={filterSearch}
            triggerFilter={triggerFilter as any}
            locale={locale}
            getPopupContainer={getPopupContainer}
            rootClassName={rootClassName}
          >
            {renderColumnTitle<RecordType>(column.title, renderProps)}
          </FilterDropdown>
        ),
      }
    }

    if ('children' in newColumn) {
      newColumn = {
        ...newColumn,
        children: injectFilter(
          prefixCls,
          dropdownPrefixCls,
          newColumn.children,
          filterStates,
          locale,
          triggerFilter,
          getPopupContainer,
          columnPos,
          rootClassName,
          filterDropdown,
          filterIcon,
        ),
      }
    }

    return newColumn
  })
}

export function generateFilterInfo<RecordType extends AnyObject = AnyObject>(filterStates: FilterState<RecordType>[]) {
  const currentFilters: Record<string, FilterValue | null> = {}

  filterStates.forEach(({ key, filteredKeys, column }) => {
    const keyAsString = key as SafeKey
    const { filters, filterDropdown } = column
    if (filterDropdown) {
      currentFilters[keyAsString] = filteredKeys || null
    }
    else if (Array.isArray(filteredKeys)) {
      const { values, getKey } = getFilterOptions(filters)
      const selectedKeys = new Set(filteredKeys.map(getKey))
      currentFilters[keyAsString] = values.filter(value => selectedKeys.has(getKey(value)))
    }
    else {
      currentFilters[keyAsString] = null
    }
  })

  return currentFilters
}

const plainCopies = new WeakMap<object, AnyObject>()

/**
 * The record to filter and render. A reactive record is used as is, since rows track the fields
 * they read. A plain or shallow one may have been changed in place, which rows only notice when they
 * get another object, so they get a copy that is replaced once the fields differ.
 */
function getFilterRecord<RecordType extends AnyObject>(record: RecordType): RecordType {
  if (isReactive(record) && !isShallow(record)) {
    return record
  }
  const copy = { ...record }
  if (!record || typeof record !== 'object') {
    return copy
  }
  const prev = plainCopies.get(record)
  if (prev && isSameFields(prev, copy)) {
    return prev as RecordType
  }
  plainCopies.set(record, copy)
  return copy
}

export function getFilterData<RecordType extends AnyObject = AnyObject>(data: RecordType[], filterStates: FilterState<RecordType>[], childrenColumnName: string) {
  let childrenFiltered = false
  const filterDatas = filterStates.reduce<RecordType[]>((currentData, filterState) => {
    const {
      column: { onFilter, filters, filteredValue, filterDropdown },
      filteredKeys,
    } = filterState
    if (onFilter && filteredKeys && filteredKeys.length) {
      const { getKey, byKey } = getFilterOptions(filters)
      // Unmatched controlled keys in the built-in dropdown historically reach onFilter as strings.
      const stringifyMissing = filteredValue !== undefined && filterDropdown === undefined
      const realKeys = filteredKeys.map(
        key => byKey.get(getKey(key)) ?? (stringifyMissing ? String(key) : key),
      )

      const filteredData = currentData.reduce<RecordType[]>((records, record) => {
        // Later filters get the records of the first one
        let currentRecord: any = childrenFiltered ? record : getFilterRecord(record)

        const children = childrenFiltered ? undefined : currentRecord[childrenColumnName]
        if (children) {
          const filteredChildren = getFilterData<RecordType>(children, filterStates, childrenColumnName)
          if (
            filteredChildren.length !== children.length
            || filteredChildren.some((child, index) => child !== children[index])
          ) {
            currentRecord = { ...currentRecord, [childrenColumnName]: filteredChildren }
          }
        }

        if (realKeys.some(realKey => onFilter(realKey as any, currentRecord)))
          records.push(currentRecord)

        return records
      }, [])
      // Descendants already passed all filters during the first active filter.
      childrenFiltered = true
      return filteredData
    }
    return currentData
  }, data)
  return filterDatas
}

export interface FilterConfig<RecordType = AnyObject> {
  prefixCls: string
  dropdownPrefixCls: string
  mergedFilterStates: FilterState<RecordType>[]
  filterStates: Ref<FilterState<RecordType>[]>
  locale: TableLocale
  filterDropdown?: (ctx: ColumnFilterDropdownProps & { column: ColumnType<RecordType> }) => any
  filterIcon?: (ctx: { column: ColumnType<RecordType>, filtered: boolean }) => any
  onFilterChange: (
    filters: Record<string, FilterValue | null>,
    filterStates: FilterState<RecordType>[],
  ) => void
  getPopupContainer?: GetPopupContainer
  rootClassName?: string
}

function getMergedColumns<RecordType extends AnyObject = AnyObject>(rawMergedColumns: ColumnsType<RecordType>): ColumnsType<RecordType> {
  return rawMergedColumns.flatMap((column) => {
    if ('children' in column) {
      return [column, ...getMergedColumns<RecordType>(column.children || [])]
    }
    return [column]
  })
}

export function getMergedFilterStates<RecordType extends AnyObject = AnyObject>(
  rawMergedColumns: ColumnsType<RecordType>,
  filterStates: FilterState<RecordType>[],
  warning?: ReturnType<typeof devUseWarning>,
  /** Columns before applying the responsive filter. */
  baseColumns?: ColumnsType<RecordType>,
) {
  const mergedColumns = getMergedColumns<RecordType>(baseColumns ?? rawMergedColumns ?? [])
  const collectedStates = collectFilterStates(mergedColumns, false)
  if (collectedStates.length === 0) {
    return collectedStates
  }
  let filteredKeysIsAllNotControlled = true
  let filteredKeysIsAllControlled = true
  collectedStates.forEach(({ filteredKeys }) => {
    if (filteredKeys !== undefined) {
      filteredKeysIsAllNotControlled = false
    }
    else {
      filteredKeysIsAllControlled = false
    }
  })

  if (filteredKeysIsAllNotControlled) {
    const keyList = (mergedColumns || []).map((column, index) =>
      getColumnKey(column, getColumnPos(index)),
    )
    return filterStates.reduce<FilterState<RecordType>[]>((list, item) => {
      const keyIndex = keyList.indexOf(item.key)
      if (keyIndex !== -1) {
        const col = mergedColumns[keyIndex]
        list.push({
          ...item,
          column: {
            ...item.column,
            ...col,
          },
          forceFiltered: col?.filtered as any,
        })
      }
      return list
    }, [])
  }

  warning?.(
    filteredKeysIsAllControlled,
    'usage',
    'Columns should all contain `filteredValue` or not contain `filteredValue`.',
  )

  return collectedStates
}

export default function useFilter<RecordType extends AnyObject = AnyObject>(
  props: FilterConfig<RecordType>,
) {
  const {
    prefixCls,
    dropdownPrefixCls,
    mergedFilterStates,
    filterStates,
    onFilterChange,
    getPopupContainer,
    locale,
    rootClassName,
    filterDropdown,
    filterIcon,
  } = props
  const filters = generateFilterInfo<RecordType>(mergedFilterStates)

  const triggerFilter = (filterState: FilterState<RecordType>) => {
    const newFilterStates = mergedFilterStates.filter(({ key }) => key !== filterState.key)
    newFilterStates.push(filterState)
    filterStates.value = newFilterStates
    onFilterChange(generateFilterInfo<RecordType>(newFilterStates), newFilterStates)
  }

  const transformColumns: TransformColumns<RecordType> = innerColumns =>
    injectFilter(
      prefixCls,
      dropdownPrefixCls,
      innerColumns,
      mergedFilterStates,
      locale,
      triggerFilter,
      getPopupContainer,
      undefined,
      rootClassName,
      filterDropdown,
      filterIcon,
    )

  return [transformColumns, mergedFilterStates, filters] as const
}

export { flattenKeys }
