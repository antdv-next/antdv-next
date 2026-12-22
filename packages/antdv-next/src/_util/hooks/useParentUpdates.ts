import type { ShallowRef } from 'vue'
import { getCurrentInstance, onBeforeUpdate, shallowRef } from 'vue'

/**
 * Counts the updates of the current component that come from its parent or from `$forceUpdate()`,
 * as opposed to the ones caused by its own state.
 *
 * Slots and render props may read values that are not reactive, and users expect them to
 * run again when the parent renders. A component that skips them while it only follows its
 * own state (a drag, a new layout) can depend on this count to keep that. Its render has to
 * read the count.
 */
export function useParentUpdates(): Readonly<ShallowRef<number>> {
  const instance = getCurrentInstance()!
  const count = shallowRef(0)
  let vnode = instance.vnode

  // Vue does not let a component trigger itself in this hook, and it runs right before the
  // render, so the new count is picked up without an extra render.
  onBeforeUpdate(() => {
    if (instance.vnode !== vnode) {
      vnode = instance.vnode
      count.value += 1
    }
  })

  // `f` is where Vue keeps the function behind `$forceUpdate`. The render depends on the count,
  // so changing it is enough; calling the original too would render twice.
  ;(instance as unknown as { f: () => void }).f = () => {
    count.value += 1
  }

  return count
}
