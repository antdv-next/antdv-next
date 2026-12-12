import type { ComponentInternalInstance, ShallowRef } from 'vue'
import { getCurrentInstance, onBeforeUpdate, onUpdated, shallowRef, triggerRef } from 'vue'

/**
 * Vue wraps a plain slot function again on every parent render, so `slots[name]`
 * changes even when the caller passes the same function. The vnode still holds what
 * was passed; follow it up through components that only forward their own slots.
 */
function resolveSlotSource(instance: ComponentInternalInstance, name: string) {
  let current = instance
  let children = current.vnode.children as any
  while (children?.[name] && current.parent && children[name] === current.parent.slots[name]) {
    current = current.parent
    children = current.vnode.children
  }
  return {
    source: children?.[name] as unknown,
    // A compiled template passes a new function on every render, but flags slots that are
    // the same one each time. (Vue itself only keeps the old function in optimized mode,
    // which is off for anything inside the slot of a render function component.)
    stable: children?._ === 1,
  }
}

/**
 * The function a caller passed for slot `name`, as a ref that changes only when the slot
 * was replaced.
 *
 * `slots` is not reactive. Code that hands a stable render function to a memoized
 * child can read this ref inside that function: only its consumers re-run when the
 * caller swaps the slot (`v-if` / `v-else` templates), while the function keeps its
 * identity.
 */
export function useSlotSource(name: string): { readonly value: unknown } {
  const instance = getCurrentInstance()!
  let currentSlot = instance.slots[name]
  let current = resolveSlotSource(instance, name)
  let source = shallowRef(current.source)
  let replaced: ShallowRef<unknown> | undefined

  // Consumers that render during this patch already read the new slot, so they get a new
  // ref. The others are notified through the old one, after the patch: notifying before it
  // would queue every consumer up front, and Vue scans that queue for each child it updates.
  onBeforeUpdate(() => {
    if (instance.slots[name] === currentSlot) {
      return
    }
    currentSlot = instance.slots[name]
    const prev = current
    current = resolveSlotSource(instance, name)
    const sameSlot = prev.source === current.source
      || (prev.stable && current.stable && prev.source && current.source)
    if (!sameSlot) {
      replaced = source
      source = shallowRef(current.source)
    }
  })
  onUpdated(() => {
    if (replaced) {
      const ref = replaced
      replaced = undefined
      triggerRef(ref)
    }
  })

  return {
    get value() {
      return source.value
    },
  }
}
