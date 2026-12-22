import type CacheEntity from '../Cache'
import type { StyleContextProps } from '../StyleContext'
import Theme from '../theme/Theme'
import { hash, isClientSide } from '../util'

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
export function canGenerateMemo({ mock }: StyleContextProps) {
  return isClientSide && mock !== 'server'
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

/**
 * Hash the content of a token. Unlike `flattenToken` it tells `4` from `'4'`:
 * they share a cache path but not the generated CSS (`4px` / `4`).
 */
export function hashContent(content: unknown): string {
  return hash(JSON.stringify(content, (_, value) => {
    if (value instanceof Theme) {
      return ['theme', value.id]
    }
    if (typeof value === 'function') {
      return ['function', getObjectId(value)]
    }
    // Not supported by JSON
    if (value === undefined || typeof value === 'bigint' || (typeof value === 'number' && !Number.isFinite(value))) {
      return [typeof value, String(value)]
    }
    return value
  }))
}

const contentHashes = new WeakMap<object, string>()

/** Same as `hashContent`, once per object. Only for objects which never change. */
export function getContentHash(obj: object) {
  let contentHash = contentHashes.get(obj)
  if (!contentHash) {
    contentHash = hashContent(obj)
    contentHashes.set(obj, contentHash)
  }
  return contentHash
}
