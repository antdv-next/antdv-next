import type { ShallowRef } from 'vue'
import type { ResolvedSlotSource } from './useSlotSources'
import { getCurrentInstance, onBeforeUpdate, shallowRef, triggerRef } from 'vue'
import { isSameSlotSource, resolveSlotSource } from './useSlotSources'

interface TrackedSlot {
  slot: unknown
  source: ResolvedSlotSource
  ref: ShallowRef<unknown>
}

/**
 * `slots` for use inside a `computed`.
 *
 * `slots` is not reactive: a computed that reads it keeps the first answer when the parent
 * adds, removes or replaces the slot. The content of a slot is replaced as well whenever it
 * captures a value, e.g. the item of a `v-for` or a local variable in JSX. Reading a slot
 * from the object returned here makes the computed run again in those cases. A slot that a
 * template marks as unchanged does not.
 *
 * Everything that depends on the slot is invalidated at once. For a render function which
 * is handed to many children (the cells of a table), use `useSlotSources` instead.
 */
export function useTrackedSlots<T extends object>(slots: T): T {
  const instance = getCurrentInstance()!
  const tracked = new Map<string, TrackedSlot>()

  // Vue does not let a component trigger itself in this hook, and it runs right before the
  // render, so the new slot is picked up without an extra render.
  onBeforeUpdate(() => {
    tracked.forEach((state, name) => {
      const slot = instance.slots[name]
      if (slot === state.slot) {
        return
      }
      const prev = state.source
      state.slot = slot
      state.source = resolveSlotSource(instance, name)
      if (!isSameSlotSource(prev, state.source)) {
        triggerRef(state.ref)
      }
    })
  })

  return new Proxy(slots, {
    get(target, name) {
      if (typeof name === 'string' && !name.startsWith('_') && name !== '$stable') {
        let state = tracked.get(name)
        if (!state) {
          state = { slot: instance.slots[name], source: resolveSlotSource(instance, name), ref: shallowRef() }
          tracked.set(name, state)
        }
        void state.ref.value
      }
      return Reflect.get(target, name)
    },
  })
}
