import type { ConfigConsumerProps } from '../context'
import canUseDom from '@v-c/util/dist/Dom/canUseDom'
import { isPlainObject } from 'es-toolkit'
import { isProxy, isVNode, toRaw } from 'vue'

interface FieldEntry {
  source: unknown
  content: string | undefined
  value: unknown
}

/** `undefined` when the content is more than plain data, e.g. functions or vnodes. */
function getContent(config: object): string | undefined {
  let isData = true
  try {
    // Raw, so that the provider does not subscribe to the content of a reactive config
    const content = JSON.stringify(toRaw(config), (_, value) => {
      if (
        typeof value === 'function'
        || (value && typeof value === 'object' && (isProxy(value) || isVNode(value) || !(Array.isArray(value) || isPlainObject(value))))
      ) {
        isData = false
      }
      return isData ? value : undefined
    })
    return isData ? content : undefined
  }
  catch {
    return undefined
  }
}

/**
 * Consumers follow a config field by reference, see `useConfigField`. A field can
 * have a new result under the same reference: a plain object that was changed in
 * place, or a function that reads values which are not reactive. Hand out a new
 * reference for these when the provider updates.
 */
export function createFieldRefresh() {
  const entries = new Map<keyof ConfigConsumerProps, FieldEntry>()

  return <T>(field: keyof ConfigConsumerProps, source: T): T => {
    const isFunction = typeof source === 'function'
    // The server renders once
    if (!canUseDom() || !(isFunction || isPlainObject(source))) {
      entries.delete(field)
      return source
    }

    const content = isFunction ? undefined : getContent(source as object)
    const entry = entries.get(field)
    if (!entry || entry.source !== source) {
      entries.set(field, { source, content, value: source })
      return source
    }
    if (content === undefined || content !== entry.content) {
      entry.content = content
      entry.value = isFunction
        ? function (this: unknown, ...args: unknown[]) {
          return source.apply(this, args)
        }
        // Still reads the source, which may be reactive or change again
        : new Proxy(source as object, {})
    }
    return entry.value as T
  }
}
