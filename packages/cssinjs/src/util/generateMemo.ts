import type CacheEntity from '../Cache'
import type { StyleContextProps } from '../StyleContext'
import { isClientSide } from '../util'

const isDev = process.env.NODE_ENV !== 'production'

/**
 * Remembers generated plain values after their reference-counted cache entry is
 * gone, so a component type that comes back later does not generate them again.
 *
 * It lives beside the cache entity (never inside it): `extractStyle`, reference
 * counts and `<style>` insertion / removal do not know about it.
 */
export type GenerateMemo<T> = (cache: CacheEntity, key: string, generate: () => T) => T

/**
 * Let a register hook reuse previously generated values.
 *
 * - `memo` must be created next to the generator function (module level), so a
 *   new generator, for example after HMR, starts empty.
 * - `getDeps` lists the generator inputs which are not part of the cache path.
 *   Return `undefined` if they cannot be identified.
 */
export interface RegisterMemo<T> {
  memo: GenerateMemo<T>
  getDeps: () => unknown[] | undefined
}

/**
 * Values are kept per cache entity and dropped least recently used first.
 * Only plain data may be stored, never something that reaches a component scope.
 */
export function createGenerateMemo<T>(maxSize = 5): GenerateMemo<T> {
  let memos: WeakMap<CacheEntity, Map<string, T>> | undefined

  return (cache, key, generate) => {
    memos ||= new WeakMap()
    let values = memos.get(cache)
    if (!values) {
      values = new Map()
      memos.set(cache, values)
    }

    const value = values.has(key) ? values.get(key)! : generate()
    values.delete(key)
    values.set(key, value)
    if (values.size > maxSize) {
      values.delete(values.keys().next().value!)
    }
    return value
  }
}

/** Never on the server: nothing may be kept there between requests. */
export function canGenerateMemo({ mock, linters }: StyleContextProps) {
  return isClientSide
    && mock !== 'server'
    // Custom linters should see every generation. They only run in development.
    && !(isDev && linters?.length)
}

let uuid = 0
const objectIds = new WeakMap<object, number>()

/** Identify an object or function by reference inside a memo key. */
export function getObjectId(obj: object | undefined | null) {
  if (!obj) {
    return 0
  }
  let id = objectIds.get(obj)
  if (!id) {
    uuid += 1
    id = uuid
    objectIds.set(obj, id)
  }
  return id
}
