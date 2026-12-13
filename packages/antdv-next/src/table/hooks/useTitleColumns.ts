import type { AnyObject } from '../../_util/type.ts'
import type { ColumnGroupType, ColumnsType, ColumnTitleProps, ColumnType, TransformColumns } from '../interface.ts'
import { toRaw } from 'vue'
import { PLAIN_TITLE, renderColumnTitle } from '../util.ts'

function fillTitle<RecordType extends AnyObject = AnyObject>(columns: ColumnsType<RecordType>, columnTitleProps: ColumnTitleProps<RecordType>) {
  const finalColumns = columns.map((column) => {
    const cloneColumn: ColumnGroupType<RecordType> | ColumnType<RecordType> = { ...column }
    cloneColumn.title = renderColumnTitle(column.title, columnTitleProps) as any
    if (PLAIN_TITLE in column) {
      ;(cloneColumn as any)[PLAIN_TITLE] = renderColumnTitle((column as any)[PLAIN_TITLE], columnTitleProps)
    }
    if ('children' in cloneColumn) {
      cloneColumn.children = fillTitle<RecordType>(cloneColumn.children, columnTitleProps)
    }
    return cloneColumn
  })
  return finalColumns
}

export default function useTitleColumns<RecordType extends AnyObject = AnyObject>(
  columnTitleProps: ColumnTitleProps<RecordType>,
) {
  const filledColumns: TransformColumns<RecordType> = columns =>
    fillTitle<RecordType>(columns, columnTitleProps)
  return [filledColumns] as const
}

const cellColumns = new WeakMap<object, any>()

// On the raw column: `in` on a reactive one also subscribes the cell to the value, and
// would refresh cells that don't show the title.
function hasPlainTitle(column: object) {
  return PLAIN_TITLE in toRaw(column)
}

/**
 * The column to hand to `bodyCell` and `headerCell`. Its `title` is the one the user wrote,
 * while the title of the column itself may be the header content with the sorter and filter
 * controls.
 *
 * It is a view instead of a copy: cells share one object per column, writes still reach
 * the column, and reading a field doesn't read the others.
 */
export function getCellColumn<RecordType extends AnyObject = AnyObject>(column: ColumnType<RecordType>): ColumnType<RecordType> {
  if (!hasPlainTitle(column)) {
    return column
  }
  let cellColumn = cellColumns.get(column)
  if (!cellColumn) {
    const getKey = (key: PropertyKey) => (key === 'title' && hasPlainTitle(column) ? PLAIN_TITLE : key)
    cellColumn = new Proxy(column, {
      // `toRaw` reads `__v_raw`. Vue calls it when the column is stored in reactive state, and
      // would store the column behind this view.
      get: (target, key) => (key === '__v_raw' ? undefined : Reflect.get(target, getKey(key))),
      set: (target, key, value) => Reflect.set(target, getKey(key), value),
      // Keep the internal field out of copies, e.g. `{ ...column }`
      ownKeys: target => Reflect.ownKeys(target).filter(key => key !== PLAIN_TITLE),
    })
    cellColumns.set(column, cellColumn)
  }
  return cellColumn
}
