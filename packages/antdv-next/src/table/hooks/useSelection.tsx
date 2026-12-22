import type { CheckboxChangeEvent } from '@v-c/checkbox'
import type { DataNode } from '@v-c/tree'
import type { Ref } from 'vue'
import type { AnyObject, EmitsMap } from '../../_util/type.ts'
import type {
  ColumnsType,
  ColumnType,
  GetPopupContainer,
  GetRowKey,
  Key,
  RowSelectMethod,
  SelectionItem,
  TableLocale,
  TableRowSelection,
  TransformColumns,
} from '../interface.ts'
import { DownOutlined } from '@antdv-next/icons'
import { INTERNAL_COL_DEFINE } from '@v-c/table'
import { arrAdd, arrDel, conductCheck, convertDataToEntities } from '@v-c/tree'
import { clsx } from '@v-c/util'
import { computed, defineComponent, shallowReactive, shallowRef, toRaw, unref, watch } from 'vue'
import { useMultipleSelect } from '../../_util/hooks'
import { devUseWarning } from '../../_util/warning.ts'
import Checkbox from '../../checkbox'
import Dropdown from '../../dropdown'
import Radio from '../../radio'
import { isSameFields } from '../utils.ts'

export const SELECTION_COLUMN = {} as const
export const SELECTION_ALL = 'SELECT_ALL' as const
export const SELECTION_INVERT = 'SELECT_INVERT' as const
export const SELECTION_NONE = 'SELECT_NONE' as const

const EMPTY_LIST: Key[] = []
const EMPTY_MAP = new Map<Key, Partial<any>>()

interface SelectionMenuProps {
  menu: Record<string, any>
  getPopupContainer?: GetPopupContainer
  label: string
}

type SelectionMenuEmits = EmitsMap<{
  menuClick: (info: any) => void
  [key: string]: (...args: any[]) => void
}>

const SelectionMenu = defineComponent<SelectionMenuProps, SelectionMenuEmits>(
  (props, { emit }) => {
    const open = shallowRef(false)

    const onKeydown = (event: KeyboardEvent) => {
      if (event.key === 'Enter' || event.key === ' ') {
        event.preventDefault()
        ;(event.currentTarget as HTMLElement)?.click()
      }
    }

    return () => {
      const rawProps = toRaw(props)
      return (
        <Dropdown
          menu={rawProps.menu}
          getPopupContainer={rawProps.getPopupContainer}
          trigger={['click', 'hover']}
          onOpenChange={(nextOpen: boolean) => {
            open.value = nextOpen
          }}
          onMenuClick={(info: any) => emit('menuClick', info)}
        >
          <DownOutlined
            {...{
              'role': 'button',
              'aria-label': props.label,
              'aria-haspopup': 'menu',
              'aria-expanded': open.value,
              'onKeydown': onKeydown,
            } as Record<string, any>}
            tabIndex={0}
          />
        </Dropdown>
      )
    }
  },
  {
    name: 'TableSelectionMenu',
    inheritAttrs: false,
  },
)

type MaybeRef<T> = T | Ref<T>

interface UseSelectionConfig<RecordType = AnyObject> {
  prefixCls: MaybeRef<string>
  pageData: MaybeRef<RecordType[]>
  data: MaybeRef<RecordType[]>
  getRowKey: MaybeRef<GetRowKey<RecordType>>
  getRecordByKey: (key: Key) => RecordType
  childrenColumnName: MaybeRef<string>
  locale: MaybeRef<TableLocale>
  getPopupContainer?: MaybeRef<GetPopupContainer | undefined>
}

export type INTERNAL_SELECTION_ITEM
  = | SelectionItem
    | typeof SELECTION_ALL
    | typeof SELECTION_INVERT
    | typeof SELECTION_NONE

function flattenData<RecordType extends AnyObject = AnyObject>(childrenColumnName: keyof RecordType, data?: RecordType[], list: RecordType[] = []): RecordType[] {
  ;(data || []).forEach((record) => {
    list.push(record)
    if (record && typeof record === 'object' && childrenColumnName in record) {
      flattenData<RecordType>(childrenColumnName, (record as any)[childrenColumnName], list)
    }
  })
  return list
}

/** Make `target` equal to `next`, touching only the keys that differ. */
function syncSet<T>(target: Set<T>, next: Set<T>) {
  toRaw(target).forEach((item) => {
    if (!next.has(item)) {
      target.delete(item)
    }
  })
  next.forEach(item => target.add(item))
}

export default function useSelection<RecordType extends AnyObject = AnyObject>(
  config: UseSelectionConfig<RecordType>,
  rowSelection?: MaybeRef<TableRowSelection<RecordType> | undefined>,
) {
  const warning = devUseWarning('Table')
  const rowSelectionValue = computed(() => unref(rowSelection))
  const selectionConfig = computed(() => rowSelectionValue.value || {} as TableRowSelection<RecordType>)
  const preserveSelectedRowKeys = computed(() => selectionConfig.value.preserveSelectedRowKeys)
  const selectionType = computed(() => selectionConfig.value.type)
  const selections = computed(() => selectionConfig.value.selections)
  const hideSelectAll = computed(() => selectionConfig.value.hideSelectAll)
  const checkStrictly = computed(() => selectionConfig.value.checkStrictly ?? true)
  const selectionColWidth = computed(() => selectionConfig.value.columnWidth)
  const fixed = computed(() => selectionConfig.value.fixed)
  const customizeRenderCell = computed(() => selectionConfig.value.renderCell)
  const customizeColumnTitle = computed(() => selectionConfig.value.columnTitle as any)
  const customizeOnCell = computed(() => selectionConfig.value.onCell)
  const align = computed(() => selectionConfig.value.align)

  const prefixCls = computed(() => unref(config.prefixCls))
  const data = computed(() => unref(config.data))
  const pageData = computed(() => unref(config.pageData))
  const getRecordByKey = config.getRecordByKey
  const getRowKey = computed(() => unref(config.getRowKey))
  const childrenColumnName = computed(() => unref(config.childrenColumnName))
  const tableLocale = computed(() => unref(config.locale))
  const getPopupContainer = computed(() => unref(config.getPopupContainer))
  const isTreeData = computed(() =>
    (data.value || []).some(item => item?.[childrenColumnName.value]),
  )

  const [multipleSelect, updatePrevSelectedIndex] = useMultipleSelect<Key, Key>(item => item)

  const innerSelectedKeys = shallowRef<Key[]>(
    selectionConfig.value.defaultSelectedRowKeys || EMPTY_LIST,
  )
  const mergedSelectedKeys = computed(() => selectionConfig.value.selectedRowKeys ?? innerSelectedKeys.value)

  const setMergedSelectedKeys = (keys: Key[]) => {
    innerSelectedKeys.value = keys
  }

  const preserveRecordsRef = shallowRef(new Map<Key, RecordType>())

  const updatePreserveRecordsCache = (keys: Key[]) => {
    if (preserveSelectedRowKeys.value) {
      const newCache = new Map<Key, RecordType>()
      keys.forEach((key) => {
        let record = getRecordByKey(key)

        if (!record && preserveRecordsRef.value.has(key)) {
          record = preserveRecordsRef.value.get(key) as RecordType
        }

        // Selected keys can be restored before their records have loaded.
        if (record !== undefined) {
          newCache.set(key, record)
        }
      })
      preserveRecordsRef.value = newCache
    }
  }

  // The input `change` event carries no modifier keys, so keep the triggering
  // click to read `shiftKey` from, like React's `onChange` nativeEvent does
  let lastClickEvent: MouseEvent | undefined
  const takeClickEvent = (event: any): MouseEvent => {
    const clickEvent = lastClickEvent
    lastClickEvent = undefined
    return clickEvent ?? event?.nativeEvent
  }

  // Preserved keys may no longer exist in `data`, so fall back to their cached records
  const getSelectedRecord = (key: Key) => {
    const record = getRecordByKey(key)
    return !record && preserveSelectedRowKeys.value
      ? preserveRecordsRef.value.get(key) as RecordType
      : record
  }

  watch(
    [mergedSelectedKeys, data, preserveSelectedRowKeys],
    ([nextKeys]) => {
      updatePreserveRecordsCache(nextKeys)
    },
    { immediate: true },
  )

  const hasSelection = computed(() => !!rowSelectionValue.value)

  // Computed values are lazy, so rows are only flattened once selection-related state is read.
  const flattedData = computed(() =>
    flattenData(childrenColumnName.value as keyof RecordType, pageData.value as RecordType[]),
  )

  const keyEntities = computed(() => {
    if (checkStrictly.value) {
      return { keyEntities: null }
    }
    let convertData = data.value
    if (preserveSelectedRowKeys.value) {
      const keysSet = new Set(flattedData.value.map((record, index) => getRowKey.value(record, index)))
      const preserveRecords = Array.from(preserveRecordsRef.value).reduce<RecordType[]>(
        (total, [key, value]) =>
          keysSet.has(key) || value === undefined ? total : total.concat(value),
        [],
      )
      convertData = [...convertData, ...preserveRecords]
    }
    return convertDataToEntities(convertData as unknown as DataNode[], {
      externalGetKey: getRowKey.value as any,
      childrenPropName: childrenColumnName.value,
    })
  })

  const checkboxPropsMap = computed(() => {
    const map = new Map<Key, Partial<any>>()
    flattedData.value.forEach((record, index) => {
      const key = getRowKey.value(record, index)
      const checkboxProps = { ...selectionConfig.value.getCheckboxProps?.(record) }
      map.set(key, checkboxProps)

      warning(
        !('checked' in checkboxProps || 'defaultChecked' in checkboxProps),
        'usage',
        'Do not set `checked` or `defaultChecked` in `getCheckboxProps`. Please use `selectedRowKeys` instead.',
      )
    })
    return map
  })

  const isCheckboxDisabled = (r: RecordType) => {
    const rowKey = getRowKey.value(r)
    let checkboxProps: Partial<any> | undefined
    if (checkboxPropsMap.value.has(rowKey)) {
      checkboxProps = checkboxPropsMap.value.get(getRowKey.value(r))
    }
    else {
      checkboxProps = selectionConfig.value.getCheckboxProps
        ? selectionConfig.value.getCheckboxProps(r)
        : undefined
    }
    return !!checkboxProps?.disabled
  }

  const derivedSelectedKeys = computed(() => {
    if (checkStrictly.value) {
      return [mergedSelectedKeys.value || [], [], EMPTY_LIST] as const
    }
    const entities = keyEntities.value.keyEntities as Record<string, any>
    // Only loaded records can participate in parent/child selection.
    const unloaded: Key[] = []
    let treeKeys = mergedSelectedKeys.value || EMPTY_LIST
    if (preserveSelectedRowKeys.value) {
      treeKeys = []
      ;(mergedSelectedKeys.value || EMPTY_LIST).forEach((key) => {
        if (Object.prototype.hasOwnProperty.call(entities, String(key))) {
          treeKeys.push(key)
        }
        else {
          unloaded.push(key)
        }
      })
    }
    const { checkedKeys, halfCheckedKeys } = conductCheck(
      treeKeys,
      true,
      entities as any,
      isCheckboxDisabled as any,
    )
    return [checkedKeys || [], halfCheckedKeys, unloaded] as const
  })

  const unloadedKeys = computed(() => derivedSelectedKeys.value[2])

  const derivedSelectedKeySet = computed(() => {
    const keys = selectionType.value === 'radio'
      ? derivedSelectedKeys.value[0].slice(0, 1)
      : derivedSelectedKeys.value[0]
    return new Set(keys)
  })

  const derivedHalfSelectedKeySet = computed(() =>
    selectionType.value === 'radio' ? new Set<Key>() : new Set<Key>(derivedSelectedKeys.value[1]),
  )

  // What the selection cells and rows read. Each of them depends on its own key only, so
  // selecting a row doesn't render the others.
  const selectedKeys = shallowReactive(new Set<Key>())
  const halfSelectedKeys = shallowReactive(new Set<Key>())
  const rowCheckboxProps = shallowReactive(new Map<Key, Partial<any>>())

  watch(derivedSelectedKeySet, keys => syncSet(selectedKeys, keys), { immediate: true })
  watch(derivedHalfSelectedKeySet, keys => syncSet(halfSelectedKeys, keys), { immediate: true })
  watch(
    // Without a selection the records are left alone: `children` may be any data then
    () => (hasSelection.value ? checkboxPropsMap.value : EMPTY_MAP),
    (map) => {
      const current = toRaw(rowCheckboxProps)
      current.forEach((_, key) => {
        if (!map.has(key)) {
          rowCheckboxProps.delete(key)
        }
      })
      map.forEach((checkboxProps, key) => {
        const prev = current.get(key)
        if (!prev || !isSameFields(prev, checkboxProps)) {
          rowCheckboxProps.set(key, checkboxProps)
        }
      })
    },
    { immediate: true },
  )

  /**
   * Changes along with anything about the selection. User functions may read plain state that
   * they change together with it, so whatever calls them has to run again then.
   */
  const selectionVersion = computed(() => {
    void rowSelectionValue.value
    void derivedSelectedKeySet.value
    if (hasSelection.value) {
      void flattedData.value
      void checkboxPropsMap.value
    }
    return {}
  })

  watch(
    hasSelection,
    (nextHasSelection) => {
      if (!nextHasSelection) {
        setMergedSelectedKeys(EMPTY_LIST)
      }
    },
  )

  const setSelectedKeys = (
    keys: Key[],
    method: RowSelectMethod,
    onSelectRows?: (rows: RecordType[]) => void,
  ) => {
    // Keys outside the selection tree may still have records hidden by a filter.
    const keepExtraKeys = unloadedKeys.value.length > 0
      && selectionType.value !== 'radio'
      && method !== 'none'
    let availableKeys = keepExtraKeys ? [...unloadedKeys.value, ...keys] : keys
    let records: RecordType[]

    if (method === 'invert' && selectionConfig.value.onSelectInvert) {
      warning.deprecated(false, 'onSelectInvert', 'onChange')
      selectionConfig.value.onSelectInvert(availableKeys)
    }

    if (preserveSelectedRowKeys.value) {
      updatePreserveRecordsCache(availableKeys)
      records = availableKeys.map(key => preserveRecordsRef.value.get(key) as RecordType)
      if (keepExtraKeys) {
        records = records.filter(record => record !== undefined && record !== null)
      }
      onSelectRows?.(records.slice())
    }
    else {
      onSelectRows?.(keys.map(key => getRecordByKey(key)))
      availableKeys = []
      records = []

      keys.forEach((key) => {
        const record = getRecordByKey(key)
        if (record !== undefined) {
          availableKeys.push(key)
          records.push(record)
        }
      })
    }

    setMergedSelectedKeys(availableKeys)

    selectionConfig.value.onChange?.(availableKeys, records, { type: method })
  }

  const triggerSingleSelection = (key: Key, selected: boolean, keys: Key[], event: Event) => {
    const onSelect = selectionConfig.value.onSelect
    setSelectedKeys(
      keys,
      'single',
      onSelect && (rows => onSelect(getRecordByKey(key), selected, rows, event)),
    )
  }

  const mergedSelections = computed<SelectionItem[] | null>(() => {
    if (!selections.value || hideSelectAll.value) {
      return null
    }

    const selectionList: INTERNAL_SELECTION_ITEM[]
      = selections.value === true ? [SELECTION_ALL, SELECTION_INVERT, SELECTION_NONE] : selections.value

    return selectionList
      .map((selection: INTERNAL_SELECTION_ITEM) => {
        if (selection === SELECTION_ALL) {
          return {
            key: 'all',
            text: tableLocale.value.selectionAll,
            onSelect() {
              setSelectedKeys(
                flattenData(childrenColumnName.value as keyof RecordType, data.value).reduce<Key[]>((keys, record, index) => {
                  const key = getRowKey.value(record, index)
                  // `checkboxPropsMap` only covers the current page, so records
                  // from other pages would look enabled. Derive it from the
                  // record instead so disabled rows stay skipped across pages.
                  if (!isCheckboxDisabled(record) || derivedSelectedKeySet.value.has(key)) {
                    keys.push(key)
                  }
                  return keys
                }, []),
                'all',
              )
            },
          }
        }
        if (selection === SELECTION_INVERT) {
          return {
            key: 'invert',
            text: tableLocale.value.selectInvert,
            onSelect() {
              const keySet = new Set(derivedSelectedKeySet.value)
              flattedData.value.forEach((record, index) => {
                const key = getRowKey.value(record, index)
                const checkProps = checkboxPropsMap.value.get(key)

                if (!checkProps?.disabled) {
                  if (keySet.has(key)) {
                    keySet.delete(key)
                  }
                  else {
                    keySet.add(key)
                  }
                }
              })

              setSelectedKeys(Array.from(keySet), 'invert')
            },
          }
        }
        if (selection === SELECTION_NONE) {
          return {
            key: 'none',
            text: tableLocale.value.selectNone,
            onSelect() {
              selectionConfig.value.onSelectNone?.()
              setSelectedKeys(
                Array.from(derivedSelectedKeySet.value).filter((key) => {
                  const record = getSelectedRecord(key)
                  return record !== undefined && isCheckboxDisabled(record)
                }),
                'none',
              )
            },
          }
        }
        return selection as SelectionItem
      })
      .map(selection => ({
        ...selection,
        onSelect: (...rest) => {
          selection.onSelect?.(...rest)
          updatePrevSelectedIndex(null)
        },
      }))
  })

  // Rows that can be selected on the current page
  const selectableKeys = computed(() =>
    flattedData.value
      .map((record, index) => getRowKey.value(record, index))
      .filter(key => !checkboxPropsMap.value.get(key)?.disabled),
  )

  const renderSelectAll = () => {
    const keySet = derivedSelectedKeySet.value

    const recordKeys = selectableKeys.value
    const checkedCurrentAll = recordKeys.every(key => keySet.has(key))
    const checkedCurrentSome = recordKeys.some(key => keySet.has(key))

    const onSelectAllChange = () => {
      const changeKeys: Key[] = []
      const nextKeySet = new Set(keySet)

      if (checkedCurrentAll) {
        recordKeys.forEach((key) => {
          nextKeySet.delete(key)
          changeKeys.push(key)
        })
      }
      else {
        recordKeys.forEach((key) => {
          if (!nextKeySet.has(key)) {
            nextKeySet.add(key)
            changeKeys.push(key)
          }
        })
      }

      const keys = Array.from(nextKeySet)

      const onSelectAll = selectionConfig.value.onSelectAll
      setSelectedKeys(
        keys,
        'all',
        onSelectAll
        && (rows => onSelectAll(!checkedCurrentAll, rows, changeKeys.map(k => getRecordByKey(k)))),
      )
      updatePrevSelectedIndex(null)
    }

    const { selectAll, selectionMenu: selectionMenuLabel = 'Selection menu' } = tableLocale.value

    let customizeSelections: any
    if (mergedSelections.value) {
      const menuItems = mergedSelections.value.map((selection, index) => ({
        key: selection.key ?? index,
        label: selection.text,
      }))

      const selectionMap = new Map<string | number, SelectionItem>()
      mergedSelections.value.forEach((selection, index) => {
        selectionMap.set(selection.key ?? index, selection)
      })

      customizeSelections = (
        <div class={`${prefixCls.value}-selection-extra`}>
          <SelectionMenu
            menu={{
              getPopupContainer: getPopupContainer.value,
              items: menuItems,
            }}
            getPopupContainer={getPopupContainer.value}
            label={selectionMenuLabel}
            onMenuClick={(info: any) => {
              const selection = selectionMap.get(info?.key)
              selection?.onSelect?.(recordKeys)
            }}
          />
        </div>
      )
    }

    // Disabled rows only affect the header checkbox when no rows are selectable.
    const allDisabledData = (recordKeys.length ? [] : flattedData.value)
      .map((record, index) => {
        const key = getRowKey.value(record, index)
        const checkboxProps = checkboxPropsMap.value.get(key) || {}
        return { checked: keySet.has(key), ...checkboxProps }
      })
      .filter(({ disabled }: any) => disabled)

    const allDisabled = !!allDisabledData.length && allDisabledData.length === flattedData.value.length

    const allDisabledAndChecked = allDisabled && allDisabledData.every(({ checked }) => checked)
    const allDisabledSomeChecked = allDisabled && allDisabledData.some(({ checked }) => checked)
    const customCheckboxProps = selectionConfig.value.getTitleCheckboxProps?.() || {}
    const { onChange, disabled } = customCheckboxProps as any
    const selectAllLabel = typeof selectAll === 'string' && selectAll ? selectAll : 'Select all'
    const checkbox = (
      <Checkbox
        aria-label={selectAllLabel}
        {...customCheckboxProps as any}
        checked={!allDisabled ? !!flattedData.value.length && checkedCurrentAll : allDisabledAndChecked}
        indeterminate={
          !allDisabled
            ? !checkedCurrentAll && checkedCurrentSome
            : !allDisabledAndChecked && allDisabledSomeChecked
        }
        onChange={(e: any) => {
          onSelectAllChange()
          onChange?.(e)
        }}
        disabled={disabled ?? (flattedData.value.length === 0 || allDisabled)}
        skipGroup
      />
    )

    return { checkbox, customizeSelections }
  }

  // Follows the selection by itself, so that the columns don't have to change with it
  const SelectionTitle = () => {
    const { checkbox, customizeSelections } = renderSelectAll()
    return (
      <div class={`${prefixCls.value}-selection`}>
        {checkbox}
        {customizeSelections}
      </div>
    )
  }

  const renderColumnTitle = () => {
    const columnTitle = customizeColumnTitle.value
    const isRadio = selectionType.value === 'radio'
    if (typeof columnTitle === 'function') {
      void selectionVersion.value
      return columnTitle(isRadio ? undefined : renderSelectAll().checkbox)
    }
    if (columnTitle || isRadio) {
      return columnTitle || undefined
    }
    // Cells only have a `scope` when the column has a title, so don't set one that renders nothing
    return !hideSelectAll.value && <SelectionTitle />
  }

  const renderRadio = (record: RecordType, index: number) => {
    const key = getRowKey.value(record, index)
    const checked = selectedKeys.has(key)
    const checkboxProps = rowCheckboxProps.get(key)
    const { selectRow: defaultAriaLabel = 'Select row' } = tableLocale.value
    return {
      node: (
        <Radio
          aria-label={defaultAriaLabel}
          {...checkboxProps as any}
          checked={checked}
          onClick={(e: any) => {
            lastClickEvent = e
            e.stopPropagation()
            checkboxProps?.onClick?.(e)
          }}
          onChange={(event: any) => {
            const nativeEvent = takeClickEvent(event)
            if (!checked) {
              triggerSingleSelection(key, true, [key], nativeEvent)
            }
            checkboxProps?.onChange?.(event)
          }}
        />
      ),
      checked,
    }
  }

  const renderCheckbox = (record: RecordType, index: number) => {
    const key = getRowKey.value(record, index)
    const checked = selectedKeys.has(key)
    const indeterminate = halfSelectedKeys.has(key)
    const checkboxProps = rowCheckboxProps.get(key)
    let mergedIndeterminate: boolean
    if (isTreeData.value) {
      mergedIndeterminate = indeterminate
      warning(
        typeof (checkboxProps as any)?.indeterminate !== 'boolean',
        'usage',
        'set `indeterminate` using `rowSelection.getCheckboxProps` is not allowed with tree structured dataSource.',
      )
    }
    else {
      mergedIndeterminate = (checkboxProps as any)?.indeterminate ?? indeterminate
    }

    const { selectRow = 'Select row', selectedRow = 'Row selected' } = tableLocale.value
    const defaultAriaLabel = checked ? selectedRow : selectRow

    return {
      node: (
        <Checkbox
          aria-label={defaultAriaLabel}
          {...checkboxProps as any}
          indeterminate={mergedIndeterminate}
          checked={checked}
          skipGroup
          onClick={(e: any) => {
            lastClickEvent = e
            e.stopPropagation()
            checkboxProps?.onClick?.(e)
          }}
          onChange={(event: CheckboxChangeEvent) => {
            const nativeEvent = takeClickEvent(event)
            const shiftKey = !!nativeEvent?.shiftKey
            const recordKeys = selectableKeys.value
            const currentSelectedIndex = recordKeys.indexOf(key)
            const isMultiple
              = derivedSelectedKeySet.value.size > 0
                && recordKeys.some(key => derivedSelectedKeySet.value.has(key))

            if (shiftKey && checkStrictly.value && isMultiple) {
              const keySet = new Set(derivedSelectedKeySet.value)
              const changedKeys = multipleSelect(currentSelectedIndex, recordKeys, keySet)
              const keys = Array.from(keySet)

              selectionConfig.value.onSelectMultiple?.(
                keySet.has(key),
                keys.map(recordKey => getSelectedRecord(recordKey)),
                changedKeys.map(recordKey => getRecordByKey(recordKey)),
              )

              setSelectedKeys(keys, 'multiple')
            }
            else {
              const originCheckedKeys = derivedSelectedKeys.value[0]
              if (checkStrictly.value) {
                const checkedKeys = checked
                  ? arrDel(originCheckedKeys, key)
                  : arrAdd(originCheckedKeys, key)
                triggerSingleSelection(key, !checked, checkedKeys, nativeEvent)
              }
              else {
                const result = conductCheck(
                  [...originCheckedKeys, key],
                  true,
                  keyEntities.value.keyEntities as any,
                  isCheckboxDisabled as any,
                )
                const { checkedKeys, halfCheckedKeys } = result
                let nextCheckedKeys = checkedKeys

                if (checked) {
                  const tempKeySet = new Set(checkedKeys)
                  tempKeySet.delete(key)
                  nextCheckedKeys = conductCheck(
                    Array.from(tempKeySet),
                    { checked: false, halfCheckedKeys },
                    keyEntities.value.keyEntities as any,
                    isCheckboxDisabled as any,
                  ).checkedKeys
                }

                triggerSingleSelection(key, !checked, nextCheckedKeys, nativeEvent)
              }
            }

            if (checked) {
              updatePrevSelectedIndex(null)
            }
            else {
              updatePrevSelectedIndex(currentSelectedIndex)
            }
            checkboxProps?.onChange?.(event)
          }}
        />
      ),
      checked,
    }
  }

  const renderSelectionCell = (_: any, record: RecordType, index: number) => {
    const { node, checked } = (selectionType.value === 'radio' ? renderRadio : renderCheckbox)(record, index)

    if (customizeRenderCell.value) {
      void selectionVersion.value
      return customizeRenderCell.value(checked, record, index, node)
    }

    return node
  }

  const transformColumns: TransformColumns<RecordType> = (columns: ColumnsType<RecordType>) => {
    if (!hasSelection.value) {
      warning(
        !columns.includes(SELECTION_COLUMN as any),
        'usage',
        '`rowSelection` is not config but `SELECTION_COLUMN` exists in the `columns`.',
      )

      return columns.filter(col => col !== (SELECTION_COLUMN as any))
    }

    let cloneColumns = [...columns]

    if (!cloneColumns.includes(SELECTION_COLUMN as any)) {
      if (
        cloneColumns.findIndex((col: any) => col[INTERNAL_COL_DEFINE]?.columnType === 'EXPAND_COLUMN') === 0
      ) {
        const [expandColumn, ...restColumns] = cloneColumns
        cloneColumns = [expandColumn, SELECTION_COLUMN as any, ...restColumns]
      }
      else {
        cloneColumns = [SELECTION_COLUMN as any, ...cloneColumns]
      }
    }

    const selectionColumnIndex = cloneColumns.indexOf(SELECTION_COLUMN as any)

    warning(
      cloneColumns.filter(col => col === (SELECTION_COLUMN as any)).length <= 1,
      'usage',
      'Multiple `SELECTION_COLUMN` exist in `columns`.',
    )

    cloneColumns = cloneColumns.filter(
      (column, index) => column !== (SELECTION_COLUMN as any) || index === selectionColumnIndex,
    )

    const prevCol: ColumnType<RecordType> & Record<string, any> | undefined
      = cloneColumns[selectionColumnIndex - 1]
    const nextCol: ColumnType<RecordType> & Record<string, any> | undefined
      = cloneColumns[selectionColumnIndex + 1]

    let mergedFixed: any = fixed.value

    if (mergedFixed === undefined) {
      if (nextCol?.fixed !== undefined) {
        mergedFixed = nextCol.fixed
      }
      else if (prevCol?.fixed !== undefined) {
        mergedFixed = prevCol.fixed
      }
    }

    if (
      mergedFixed
      && prevCol
      && prevCol[INTERNAL_COL_DEFINE]?.columnType === 'EXPAND_COLUMN'
      && prevCol.fixed === undefined
    ) {
      prevCol.fixed = mergedFixed
    }

    const columnCls = clsx(`${prefixCls.value}-selection-col`, {
      [`${prefixCls.value}-selection-col-with-dropdown`]: selections.value && selectionType.value === 'checkbox',
    })

    const selectionColumn: ColumnsType<RecordType>[0] & {
      RC_TABLE_INTERNAL_COL_DEFINE: Record<string, any>
    } = {
      fixed: mergedFixed,
      width: selectionColWidth.value,
      className: `${prefixCls.value}-selection-column`,
      title: renderColumnTitle(),
      // A new function makes cells call `renderCell` again whenever the columns are built
      render: (customizeRenderCell.value
        ? (value: any, record: RecordType, index: number) => renderSelectionCell(value, record, index)
        : renderSelectionCell) as any,
      onCell: customizeOnCell.value,
      align: align.value,
      [INTERNAL_COL_DEFINE]: { className: columnCls },
    } as any

    return cloneColumns.map(col => (col === (SELECTION_COLUMN as any) ? selectionColumn : col))
  }

  return [transformColumns, { selectedKeys, selectedKeySet: derivedSelectedKeySet, selectionVersion }] as const
}
