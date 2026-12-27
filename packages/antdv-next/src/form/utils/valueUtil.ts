import type { EventArgs, InternalNamePath, NamePath, Store } from '../types'
import getValue from '@v-c/util/dist/utils/get'
import setValue from '@v-c/util/dist/utils/set'
import { isPlainObject } from 'es-toolkit'
import { isReactive, toRaw } from 'vue'
import { toArray } from './typeUtil'

export { getValue, setValue }

/**
 * Convert name to internal supported format.
 * Support formats:
 * 'a' => ['a']
 * 'a.b.c' => ['a', 'b', 'c']
 * 123 => [123]
 * ['a', 123] => ['a', 123]
 * ['a', 'b', 'c'] => ['a', 'b', 'c']
 */
export function getNamePath(path: NamePath | null): InternalNamePath {
  if (typeof path === 'string') {
    return path.split('.')
  }
  return toArray(path)
}

/** Writes of one `resetFields` or `setFields` call, see `setModelValue` */
export interface ModelWriteBatch {
  /** Containers copied by this batch. */
  copied: WeakSet<object>
  /** Model keys whose copied containers were written again. */
  rewritten: Set<PropertyKey>
}

export function createModelWriteBatch(): ModelWriteBatch {
  return { copied: new WeakSet(), rewritten: new Set() }
}

function isObject(value: any) {
  return typeof value === 'object' && value !== null
}

/** Whether the model holds the primitive value already */
function hasValue(model: any, namePath: InternalNamePath, value: any) {
  // A missing key is created for `undefined`
  if (value === undefined || isObject(value)) {
    return false
  }
  // A container that is not reactive must be replaced to notify its readers
  const parent = getValue(model, namePath.slice(0, -1))
  return isReactive(parent) && Object.is((toRaw(parent) as any)[namePath[namePath.length - 1]!], value)
}

/**
 * Write `value` at `namePath` of the model. As with `setValue`, the containers
 * on the path are replaced by shallow copies, since the user may hold the
 * current ones elsewhere, but only the changed key is assigned.
 *
 * Containers copied earlier in the same `batch` are written directly. Call
 * `commitModelWrites` at the end of the batch.
 */
export function setModelValue(
  model: Record<PropertyKey, any>,
  namePath: InternalNamePath,
  value: any,
  { copied, rewritten }: ModelWriteBatch = createModelWriteBatch(),
) {
  if (!namePath.length) {
    Object.assign(model, value)
    return
  }

  // Nothing to write. Copies of the containers would only run their watchers again, without
  // end when it is such a watcher that sets a derived value of every row.
  if (namePath.length > 1 && hasValue(model, namePath, value)) {
    return
  }

  const lastIndex = namePath.length - 1
  let container = model
  let index = 0
  for (; index < lastIndex; index += 1) {
    const child = container[namePath[index]!]
    // A write into a non-reactive copy would not notify its readers
    if (!isReactive(child) || !copied.has(toRaw(child)))
      break
    container = child
  }
  if (index)
    rewritten.add(namePath[0]!)

  const key = namePath[index]!
  let copy = setValue(container[key], namePath.slice(index + 1), value)
  container[key] = copy
  for (index += 1; index <= lastIndex; index += 1) {
    copied.add(copy)
    copy = copy[namePath[index]!]
  }
}

/**
 * Assign the containers that were written more than once again. A setter or a
 * sync watcher of the container has only seen the first of these writes.
 */
export function commitModelWrites(model: Record<PropertyKey, any>, { copied, rewritten }: ModelWriteBatch) {
  const copyContainer = (value: any): any => {
    const raw = toRaw(value)
    if (!copied.has(raw))
      return value
    const copy: any = Array.isArray(raw) ? [...raw] : { ...raw }
    // Keys of the source: a field name can also be set on an array, e.g. on an
    // empty object that the backend sent as `[]`
    Object.keys(raw).forEach((key) => {
      copy[key] = copyContainer(raw[key])
    })
    return copy
  }
  rewritten.forEach((key) => {
    if (copied.has(toRaw(model[key])))
      model[key] = copyContainer(model[key])
  })
}

/**
 * Create a new store object that contains only the values referenced by
 * the provided list of name paths.
 */
export function cloneByNamePathList(store: Store, namePathList: InternalNamePath[]): Store {
  let newStore = {}
  namePathList.forEach((namePath) => {
    const value = getValue(store, namePath)
    newStore = setValue(newStore, namePath, value)
  })

  return newStore
}

/**
 * Check if `namePathList` includes `namePath`.
 * @param namePathList A list of `InternalNamePath[]`
 * @param namePath Compare `InternalNamePath`
 * @param partialMatch True will make `[a, b]` match `[a, b, c]`
 */
export function containsNamePath(
  namePathList: InternalNamePath[],
  namePath: InternalNamePath,
  partialMatch = false,
) {
  return namePathList && namePathList.some(path => matchNamePath(namePath, path, partialMatch))
}

/**
 * Check if `namePath` is super set or equal of `subNamePath`.
 * @param namePath A list of `InternalNamePath[]`
 * @param subNamePath Compare `InternalNamePath`
 * @param partialMatch True will make `[a, b]` match `[a, b, c]`
 */
export function matchNamePath(
  namePath: InternalNamePath,
  subNamePath: InternalNamePath | null,
  partialMatch = false,
) {
  if (!namePath || !subNamePath) {
    return false
  }

  if (partialMatch ? namePath.length < subNamePath.length : namePath.length !== subNamePath.length) {
    return false
  }

  // `'list.0'` and `['list', 0]` are the same path. From the end, where the paths of rows differ.
  for (let i = subNamePath.length - 1; i >= 0; i -= 1) {
    const unit = namePath[i]
    const subUnit = subNamePath[i]
    if (unit !== subUnit && (typeof unit === typeof subUnit || String(unit) !== String(subUnit)))
      return false
  }
  return true
}

/** Whether the path leads through an index that its list does not have (any more). */
export function isBeyondList(model: any, namePath: InternalNamePath) {
  let container = toRaw(model)
  for (const unit of namePath) {
    if (!isObject(container))
      return false
    if (Array.isArray(container) && /^\d+$/.test(String(unit)) && Number(unit) >= container.length)
      return true
    container = toRaw(container[unit])
  }
  return false
}

// Like `shallowEqual`, but we not check the data which may cause re-render
type SimilarObject = string | number | object
export function isSimilar(source: SimilarObject, target: SimilarObject) {
  if (source === target) {
    return true
  }

  if ((!source && target) || (source && !target)) {
    return false
  }

  if (!source || !target || typeof source !== 'object' || typeof target !== 'object') {
    return false
  }

  const sourceKeys = Object.keys(source)
  const targetKeys = Object.keys(target)
  const keys = new Set([...sourceKeys, ...targetKeys])

  return [...keys].every((key) => {
    const sourceValue = (source as any)[key]
    const targetValue = (target as any)[key]

    if (typeof sourceValue === 'function' && typeof targetValue === 'function') {
      return true
    }
    return sourceValue === targetValue
  })
}

export function defaultGetValueFromEvent(valuePropName: string, ...args: EventArgs) {
  const event = args[0]
  if (event && event.target && typeof event.target === 'object' && valuePropName in event.target) {
    return (event.target as HTMLInputElement)[valuePropName as keyof HTMLInputElement]
  }

  return event
}

/**
 * Moves an array item from one position in an array to another.
 *
 * Note: This is a pure function so a new array will be returned, instead
 * of altering the array argument.
 *
 * @param array         Array in which to move an item.         (required)
 * @param moveIndex     The index of the item to move.          (required)
 * @param toIndex       The index to move item at moveIndex to. (required)
 */
export function move<T>(array: T[], moveIndex: number, toIndex: number) {
  const { length } = array
  if (moveIndex < 0 || moveIndex >= length || toIndex < 0 || toIndex >= length) {
    return array
  }
  const item = array[moveIndex]
  const diff = moveIndex - toIndex

  if (diff > 0) {
    // move left
    return [
      ...array.slice(0, toIndex),
      item,
      ...array.slice(toIndex, moveIndex),
      ...array.slice(moveIndex + 1, length),
    ]
  }
  if (diff < 0) {
    // move right
    return [
      ...array.slice(0, moveIndex),
      ...array.slice(moveIndex + 1, toIndex + 1),
      item,
      ...array.slice(toIndex + 1, length),
    ]
  }
  return array
}

/**
 * Only these are looked into. Anything else, e.g. a file or a date object, counts as one value.
 * So do VNodes (`labelInValue`) and `markRaw` objects: a VNode leads to the whole component tree.
 */
function isContainer(value: any): value is Record<PropertyKey, any> {
  return !value?.__v_skip && (Array.isArray(value) || isPlainObject(value))
}

/** Copies arrays and plain objects, to compare with `isSameContent` after they were changed in place. */
export function snapshotContent(value: any, copies = new Map<object, any>()): any {
  const raw: any = toRaw(value)
  if (!isContainer(raw))
    return raw
  if (copies.has(raw))
    return copies.get(raw)
  const copy: any = Array.isArray(raw) ? [] : {}
  copies.set(raw, copy)
  if (Array.isArray(raw))
    copy.length = raw.length
  Object.keys(raw).forEach((key) => {
    copy[key] = snapshotContent((raw as any)[key], copies)
  })
  return copy
}

function getPrimitive(value: any) {
  try {
    return value.valueOf()
  }
  catch {
    // Temporal objects throw
    return value
  }
}

/**
 * Whether two values hold the same content. A pair of objects is compared once, so this ends for
 * circular values. Other objects are the same when their primitive value is, like dates.
 */
export function isSameContent(a: any, b: any, compared = new Map<object, Set<object>>()): boolean {
  const rawA: any = toRaw(a)
  const rawB: any = toRaw(b)
  if (Object.is(rawA, rawB))
    return true
  if (!rawA || !rawB || typeof rawA !== 'object' || typeof rawB !== 'object')
    return false
  if (!isContainer(rawA) || !isContainer(rawB)) {
    const primitive = getPrimitive(rawA)
    return Object.getPrototypeOf(rawA) === Object.getPrototypeOf(rawB)
      && typeof primitive !== 'object'
      && Object.is(primitive, getPrimitive(rawB))
  }
  if (Array.isArray(rawA) !== Array.isArray(rawB) || rawA.length !== rawB.length)
    return false
  const partners = compared.get(rawA) ?? new Set()
  if (partners.has(rawB))
    return true
  compared.set(rawA, partners.add(rawB))
  const keys = Object.keys(rawA)
  return keys.length === Object.keys(rawB).length
    && keys.every(key => Object.prototype.hasOwnProperty.call(rawB, key) && isSameContent(rawA[key], rawB[key], compared))
}
