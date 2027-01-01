import type { FixedType, GetComponentProps, Reference, ColumnType as VcColumnType, RenderedCell as VcRenderedCell } from '@v-c/table'
import type { Breakpoint } from '../_util/responsiveObserver.ts'
import type { AnyObject, VueNode } from '../_util/type.ts'
import type { CheckboxProps } from '../checkbox'
import type { DropdownProps } from '../dropdown'
import type { PaginationEmits, PaginationProps } from '../pagination'
import type { TooltipProps } from '../tooltip'
import type { INTERNAL_SELECTION_ITEM } from './hooks/useSelection.tsx'

export type { ExpandableConfig, GetRowKey } from '@v-c/table'
export type { Reference }

export type Key = string | number

export type SafeKey = Exclude<Key, bigint>

export type RowSelectionType = 'checkbox' | 'radio'

export type SelectionItemSelectFn = (currentRowKeys: Key[]) => void

export type ExpandType = null | 'row' | 'nest'

export interface TableLocale {
  filterTitle?: VueNode
  filterConfirm?: VueNode
  filterReset?: VueNode
  filterEmptyText?: VueNode
  /**
   * @deprecated Please use `filterCheckAll` instead.
   */
  filterCheckall?: VueNode
  filterCheckAll?: VueNode
  filterSearchPlaceholder?: string
  emptyText?: VueNode | (() => VueNode)
  selectAll?: VueNode
  selectNone?: VueNode
  selectInvert?: VueNode
  selectionAll?: VueNode
  /** Accessible label for a selectable row. */
  selectRow?: string
  /** Accessible label for a selected row. */
  selectedRow?: string
  /** Accessible label for the custom selection menu trigger. */
  selectionMenu?: string
  sortTitle?: string
  expand?: string
  collapse?: string
  expandAll?: string
  collapseAll?: string
  triggerDesc?: string
  triggerAsc?: string
  cancelSort?: string
}

export type SortOrder = 'descend' | 'ascend' | null

export type SorterTooltipTarget = 'full-header' | 'sorter-icon'

export type SorterTooltipProps = TooltipProps & {
  target?: SorterTooltipTarget
}

const _TableActions = ['paginate', 'sort', 'filter'] as const
export type TableAction = (typeof _TableActions)[number]

export type CompareFn<T = AnyObject> = (a: T, b: T, sortOrder?: SortOrder) => number

export interface ColumnFilterItem {
  text: VueNode
  value: Key | boolean
  children?: ColumnFilterItem[]
}

export interface ColumnTitleProps<RecordType = AnyObject> {
  /** @deprecated Will be remove in v7, Please use `sorterColumns` instead. */
  sortOrder?: SortOrder
  /** @deprecated Will be remove in v7, Please use `sorterColumns` instead. */
  sortColumn?: ColumnType<RecordType>
  sortColumns?: { column: ColumnType<RecordType>, order: SortOrder }[]
  filters?: Record<string, FilterValue>
}

export type ColumnTitle<RecordType = AnyObject>
  = | any
    | ((props: ColumnTitleProps<RecordType>) => any)

export type FilterValue = (Key | boolean)[]
export type FilterKey = (string | number)[] | null
export type FilterSearchType<RecordType = AnyObject>
  = | boolean
    | ((input: string, record: RecordType) => boolean)

export interface FilterConfirmProps {
  closeDropdown: boolean
}

export interface FilterResetProps {
  confirm?: boolean
  closeDropdown?: boolean
}

/** @deprecated Please use `FilterResetProps` instead. */
export interface FilterRestProps extends FilterResetProps {}

export interface FilterDropdownProps {
  prefixCls: string
  setSelectedKeys: (selectedKeys: Key[]) => void
  selectedKeys: Key[]
  /**
   * Confirm filter value, if you want to close dropdown before commit, you can call with
   * {closeDropdown: true}
   */
  confirm: (param?: FilterConfirmProps) => void
  clearFilters?: (param?: FilterResetProps) => void
  filters?: ColumnFilterItem[]
  /** Only close filterDropdown */
  close: () => void
  visible: boolean
}

export interface CoverableDropdownProps extends DropdownProps {
  onOpenChange?: (open: boolean) => void
}

export interface ColumnType<RecordType = AnyObject>
  extends Omit<VcColumnType<RecordType>, 'title'> {
  title?: ColumnTitle<RecordType>
  /**
   * @version >= 1.5.5
   * @nameZH 是否可以拖动调整列宽
   * @nameEN Whether the column width can be resized
   * @desc 在表头边缘拖动时显示代理线，松开后更新列宽并触发 `resizeColumn`；拖动下限为 `minWidth`（默认 40），上限为 `maxWidth`（默认不限制）。
   * @descEN Shows a proxy line while dragging the header edge; on release the width is applied and `resizeColumn` fires. `minWidth` (default 40) is the lower bound and `maxWidth` (unlimited by default) the upper bound.
   */
  resizable?: boolean
  // Sorter
  sorter?:
    | boolean
    | CompareFn<RecordType>
    | {
      compare?: CompareFn<RecordType>
      /** Config multiple sorter order priority */
      multiple?: number
    }
  sortOrder?: SortOrder
  defaultSortOrder?: SortOrder
  sortDirections?: SortOrder[]
  sortIcon?: (props: { sortOrder: SortOrder }) => VueNode
  showSorterTooltip?: boolean | SorterTooltipProps

  // Filter
  filtered?: boolean
  filters?: ColumnFilterItem[]
  filterDropdown?: VueNode | ((props: FilterDropdownProps) => VueNode)
  filterOnClose?: boolean
  filterMultiple?: boolean
  filteredValue?: FilterValue | null
  defaultFilteredValue?: FilterValue | null
  filterIcon?: VueNode | ((filtered: boolean) => VueNode)
  filterMode?: 'menu' | 'tree'
  filterSearch?: FilterSearchType<ColumnFilterItem>
  onFilter?: (value: Key | boolean, record: RecordType) => boolean
  /**
   * Can cover `<Dropdown>` props
   */
  filterDropdownProps?: CoverableDropdownProps
  filterResetToDefaultFilteredValue?: boolean

  // Responsive
  responsive?: Breakpoint[]

  // Deprecated
  /**
   * @deprecated Please use `filterDropdownProps.open` instead.
   */
  filterDropdownOpen?: boolean
  /**
   * @deprecated Please use `filterDropdownProps.onOpenChange` instead.
   */
  onFilterDropdownOpenChange?: (open: boolean) => void
}

export interface ColumnGroupType<RecordType = AnyObject>
  extends Omit<ColumnType<RecordType>, 'dataIndex'> {
  children: ColumnsType<RecordType>
  /**
   * A group column carries no `dataIndex`. Declaring it as `never` (rather than
   * omitting it) keeps the property present across the `ColumnGroupType |
   * ColumnType` union, so `column.dataIndex` stays directly accessible without
   * narrowing (a group reads back as `undefined`), while still forbidding an
   * actual value. Narrow to a group with `'children' in column`. See #673.
   */
  dataIndex?: never
  /** Group headers are not resizable; resize their leaf columns instead. Kept as `never` for the same reason as `dataIndex`. */
  resizable?: never
}

export type ColumnsType<RecordType = AnyObject> = (
  | ColumnGroupType<RecordType>
  | ColumnType<RecordType>
)[]

export interface SelectionItem {
  key: string
  text: VueNode
  onSelect?: SelectionItemSelectFn
}

export type SelectionSelectFn<T = AnyObject> = (
  record: T,
  selected: boolean,
  selectedRows: T[],
  nativeEvent: Event,
) => void

export type RowSelectMethod = 'all' | 'none' | 'invert' | 'single' | 'multiple'

export interface TableRowSelection<T = AnyObject> {
  /** Keep the selection keys in list even the key not exist in `dataSource` anymore */
  preserveSelectedRowKeys?: boolean
  type?: RowSelectionType
  selectedRowKeys?: Key[]
  defaultSelectedRowKeys?: Key[]
  onChange?: (selectedRowKeys: Key[], selectedRows: T[], info: { type: RowSelectMethod }) => void
  getCheckboxProps?: (
    record: T,
  ) => Partial<Omit<CheckboxProps, 'checked' | 'defaultChecked'>> & { [key: `aria-${string}`]: any }
  onSelect?: SelectionSelectFn<T>
  /** @deprecated This function will be remove in v7 and should use `onChange` instead */
  onSelectMultiple?: (selected: boolean, selectedRows: T[], changeRows: T[]) => void
  /** @deprecated This function will be remove in v7 and should use `onChange` instead */
  onSelectAll?: (selected: boolean, selectedRows: T[], changeRows: T[]) => void
  /** @deprecated This function will be remove in v7 and should use `onChange` instead */
  onSelectInvert?: (selectedRowKeys: Key[]) => void
  /** @deprecated This function will be remove in v7 and should use `onChange` instead */
  onSelectNone?: () => void
  selections?: INTERNAL_SELECTION_ITEM[] | boolean
  hideSelectAll?: boolean
  fixed?: FixedType
  columnWidth?: string | number
  columnTitle?: VueNode | ((checkboxNode: VueNode) => VueNode)
  checkStrictly?: boolean
  /** Set the alignment of the selection column */
  align?: 'left' | 'center' | 'right'
  renderCell?: (
    value: boolean,
    record: T,
    index: number,
    originNode: VueNode,
  ) => VueNode | VcRenderedCell<T>
  onCell?: GetComponentProps<T>
  getTitleCheckboxProps?: () => Partial<Omit<CheckboxProps, 'checked' | 'defaultChecked'>>
}

export type TransformColumns<RecordType = AnyObject> = (
  columns: ColumnsType<RecordType>,
) => ColumnsType<RecordType>

export interface TableCurrentDataSource<RecordType = AnyObject> {
  currentDataSource: RecordType[]
  action: TableAction
}

export interface SorterResult<RecordType = AnyObject> {
  column?: ColumnType<RecordType>
  order?: SortOrder
  field?: Key | readonly Key[]
  columnKey?: Key
}

export type GetPopupContainer = (triggerNode: HTMLElement) => HTMLElement

export type TablePaginationPlacement
  = | 'topStart'
    | 'topCenter'
    | 'topEnd'
    | 'bottomStart'
    | 'bottomCenter'
    | 'bottomEnd'
    | 'none'

export type TablePaginationPosition
  = | 'topLeft'
    | 'topCenter'
    | 'topRight'
    | 'bottomLeft'
    | 'bottomCenter'
    | 'bottomRight'
    | 'none'

export interface TablePaginationConfig extends PaginationProps {
  placement?: TablePaginationPlacement[]
  /** @deprecated please use `placement` instead */
  position?: TablePaginationPosition[]
  onChange?: PaginationEmits['change']
  onShowSizeChange?: PaginationEmits['showSizeChange']

}
