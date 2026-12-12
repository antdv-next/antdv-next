import type { ComponentInternalInstance, ShallowRef } from 'vue'
import { getCurrentInstance, onBeforeUpdate, shallowRef } from 'vue'

/**
 * Vue wraps a plain slot function again on every parent render, so `slots[name]`
 * changes even when the caller passes the same function. The vnode still holds what
 * was passed; follow it up through components that only forward their own slots.
 */
function resolveSlotSource(instance: ComponentInternalInstance, name: string): unknown {
  let current = instance
  let source = (current.vnode.children as any)?.[name]
  while (source && current.parent && source === current.parent.slots[name]) {
    current = current.parent
    source = (current.vnode.children as any)?.[name]
  }
  return source
}

/**
 * The function a caller passed for slot `name`, as a ref.
 *
 * `slots` is not reactive. Code that hands a stable render function to a memoized
 * child can read this ref inside that function: only its consumers re-run when the
 * caller swaps the slot (`v-if` / `v-else` templates), while the function keeps its
 * identity.
 */
export function useSlotSource(name: string): Readonly<ShallowRef<unknown>> {
  const instance = getCurrentInstance()!
  const source = shallowRef(resolveSlotSource(instance, name))
  onBeforeUpdate(() => {
    source.value = resolveSlotSource(instance, name)
  })
  return source
}
