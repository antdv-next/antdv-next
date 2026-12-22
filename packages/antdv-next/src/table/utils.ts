import type { ColumnsType } from './interface.ts'
import { INTERNAL_COL_DEFINE } from '@v-c/table'
import { flattenChildren } from '@v-c/util/dist/props-util'
import { camelize, isVNode, toRaw } from 'vue'

// Column children are rendered with kebab-case template attributes
// (`data-index`, `min-width`, ...). `convertColumnsToColumnProps` reads the
// raw `node.props` of the column vnodes, so neither camelize nor boolean
// casting has been applied to them by Vue (that only happens at component
// instantiation). Remap kebab-case keys to the camelCase field names the
// table understands, and cast bare boolean attributes the same way Vue
// does for declared props (`<a-table-column ellipsis />` -> `{ ellipsis: '' }`).
//
// The cast targets are the Column attributes whose declared types include
// `boolean` (from `ColumnSharedType`/`ColumnType`): `hidden` (boolean),
// `ellipsis` (object | boolean), `sorter` (boolean | function | object),
// `resizable` (boolean). `fixed` is `FixedType` where a bare attribute means left-fixed by antd
// convention. (The runtime props emitted by tsx-resolve-types carry no
// usable type info for these generic column types, so the list is explicit
// and must be extended when new boolean column attributes are added.)
const COLUMN_BOOLEAN_PROPS: Record<string, () => any> = {
  hidden: () => true,
  ellipsis: () => true,
  sorter: () => true,
  resizable: () => true,
  fixed: () => 'left',
}

function camelizeProps(props: Record<string, any>): Record<string, any> {
  const result: Record<string, any> = {}
  for (const key in props) {
    let value = props[key]
    const camelKey = key.includes('-') ? camelize(key) : key
    const cast = COLUMN_BOOLEAN_PROPS[camelKey]
    if (cast && (value === '' || value === key)) {
      value = cast()
    }
    result[camelKey] = value
  }
  return result
}

export function convertColumnsToColumnProps<RecordType>(children: any): ColumnsType<RecordType> {
  return flattenChildren(children)
    .filter(node => isVNode(node))
    .map((node: any) => {
      const { key, props, children: nodeChildren } = node
      const column: any = {
        key,
        ...(props ? camelizeProps(props) : {}),
      }

      if (nodeChildren?.default) {
        column.children = convertColumnsToColumnProps(nodeChildren.default())
      }

      return column
    })
    .filter(Boolean)
}

function isObject(value: any): value is object {
  return typeof value === 'object' && value !== null
}

/** Whether the table added this column itself, i.e. the selection or the expand column. */
export function isInternalColumn(column: object): boolean {
  return INTERNAL_COL_DEFINE in toRaw(column)
}

// Called while the header or the rows render, apart from `render`: cells only call that again
// when something they use has changed
const COLUMN_RENDER_FNS = ['title', 'sortIcon', 'filterIcon', 'filterDropdown', 'onHeaderCell', 'onCell', 'shouldCellUpdate']

/** Whether any column has functions that the table calls when it gets new columns. */
export function hasColumnFns(columns: readonly any[]): boolean {
  return columns.some(column =>
    COLUMN_RENDER_FNS.some(key => typeof column[key] === 'function')
    || (Array.isArray(column.children) && hasColumnFns(column.children)))
}

/**
 * Copy columns with their arrays, to compare later columns with. An array that is changed in
 * place would be equal to itself.
 */
export function snapshotColumns(columns: readonly any[]): any[] {
  return columns.map((column) => {
    const snapshot = { ...column }
    for (const key in snapshot) {
      if (Array.isArray(snapshot[key])) {
        snapshot[key] = key === 'children' ? snapshotColumns(snapshot[key]) : [...snapshot[key]]
      }
    }
    return snapshot
  })
}

function isSameValue(prev: any, next: any): boolean {
  return Object.is(prev, next)
    || (Array.isArray(prev) && Array.isArray(next)
      && prev.length === next.length && prev.every((item, index) => Object.is(item, next[index])))
}

/**
 * Whether two results of `convertColumnsToColumnProps` describe the same columns. Inline
 * functions, vnodes and objects count as a change.
 */
export function isSameColumns(prev: readonly any[], next: readonly any[]): boolean {
  return prev.length === next.length && prev.every((prevColumn, index) => {
    const nextColumn = next[index]
    const keys = Object.keys(prevColumn)
    return keys.length === Object.keys(nextColumn).length
      && keys.every(key => key in nextColumn && (key === 'children' && Array.isArray(prevColumn[key]) && Array.isArray(nextColumn[key])
        ? isSameColumns(prevColumn[key], nextColumn[key])
        : isSameValue(prevColumn[key], nextColumn[key])))
  })
}

/**
 * Whether two plain copies hold the same fields. The same object in both counts as a change:
 * it may have been changed in place, and that can't be told from here.
 */
export function isSameFields(prev: Record<string, any>, next: Record<string, any>): boolean {
  const keys = Object.keys(prev)
  return keys.length === Object.keys(next).length
    && keys.every(key => key in next && Object.is(prev[key], next[key]) && !isObject(next[key]))
}

/** Like `isSameFields`, for objects that are created again with everything in them. */
export function isSameContent(prev: any, next: any): boolean {
  if (!isObject(prev) || !isObject(next)) {
    return Object.is(prev, next)
  }
  const keys = Object.keys(prev)
  return prev !== next
    && keys.length === Object.keys(next).length
    && keys.every(key => key in next && isSameContent((prev as any)[key], (next as any)[key]))
}
