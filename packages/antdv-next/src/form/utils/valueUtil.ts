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

  if (!partialMatch && namePath.length !== subNamePath.length) {
    return false
  }

  return subNamePath.every((nameUnit, i) => namePath[i] === nameUnit)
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
 * Whether two values hold the same content. Every object is visited once, so this stays linear
 * and ends for circular values. Instances of a class are only equal when they have the same
 * primitive value, like dates.
 */
export function isSameContent(a: any, b: any, visited = new Map<object, object>()): boolean {
  const rawA: any = toRaw(a)
  const rawB: any = toRaw(b)
  if (Object.is(rawA, rawB))
    return true
  if (!rawA || !rawB || typeof rawA !== 'object' || typeof rawB !== 'object')
    return false
  if (Object.getPrototypeOf(rawA) !== Object.getPrototypeOf(rawB))
    return false
  if (!Array.isArray(rawA) && !isPlainObject(rawA)) {
    const primitive = rawA.valueOf?.()
    return typeof primitive !== 'object' && Object.is(primitive, rawB.valueOf())
  }
  if (visited.has(rawA))
    return visited.get(rawA) === rawB
  visited.set(rawA, rawB)
  const keys = Object.keys(rawA)
  return keys.length === Object.keys(rawB).length
    && keys.every(key => Object.prototype.hasOwnProperty.call(rawB, key) && isSameContent((rawA as any)[key], rawB[key], visited))
}
