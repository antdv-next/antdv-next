import { isProxy, isVNode } from 'vue'

function isPlainObject(value: any): value is Record<string, any> {
  return Object.prototype.toString.call(value) === '[object Object]' && !isVNode(value) && !isProxy(value)
}

/** Same keys and same values. Nested plain objects (`styles.root`) are compared one more level. */
function isSameObject(prev: any, next: any, deep = true): boolean {
  if (!isPlainObject(prev) || !isPlainObject(next)) {
    return false
  }
  const keys = Object.keys(next)
  return keys.length === Object.keys(prev).length && keys.every(key =>
    key in prev && (Object.is(prev[key], next[key]) || (deep && isSameObject(prev[key], next[key], false))))
}

/**
 * Returns the previous object while the content is the same, for objects that a render has to build
 * (such as `{ ...contextStyle, ...attrs.style }`, as `attrs` is not reactive).
 */
export function useStableObject<T extends object>() {
  let prev: T | undefined
  return (next: T): T => {
    if (!isSameObject(prev, next)) {
      prev = next
    }
    return prev!
  }
}
