import type { ComponentInternalInstance, ShallowRef, VNode } from 'vue'
import { defineComponent, getCurrentInstance, h, onBeforeUpdate, shallowRef, triggerRef } from 'vue'

export interface ResolvedSlotSource {
  source: unknown
  stable: boolean
}

/**
 * Vue wraps a plain slot function again on every parent render, so `slots[name]`
 * changes even when the caller passes the same function. The vnode still holds what
 * was passed; follow it up through components that only forward their own slots.
 */
export function resolveSlotSource(instance: ComponentInternalInstance, name: string): ResolvedSlotSource {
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

export function isSameSlotSource(prev: ResolvedSlotSource, next: ResolvedSlotSource) {
  return prev.source === next.source
    || (prev.stable && next.stable && !!prev.source && !!next.source)
}

/**
 * Renders nothing. Its update is queued by `version` while the host is patching, so it runs
 * right after that patch, but before any `updated` hook or post watcher.
 */
const SlotNotifier = defineComponent<{ version: ShallowRef<number>, notify: () => void }>(
  (props) => {
    return () => {
      void props.version.value
      props.notify()
      // Not `null`, which would leave a comment node
      return []
    }
  },
  {
    name: 'SlotNotifier',
    props: ['version', 'notify'] as any,
    inheritAttrs: false,
  },
)

export interface SlotSource {
  readonly value: unknown
}

/**
 * The functions a caller passed for the slots `names`, as refs that change only when the
 * slot was replaced.
 *
 * `slots` is not reactive. Code that hands a stable render function to a memoized
 * child can read such a ref inside that function: only its consumers re-run when the
 * caller swaps the slot (`v-if` / `v-else` templates), while the function keeps its
 * identity.
 *
 * The host must render `renderNotifier()` after the consumers.
 *
 * Limit: two slots flagged stable can't be told apart, so swapping whole templates from a
 * hand-written render (`slots[active]()`) without a `key` per template is not noticed.
 */
export function useSlotSources<Name extends string>(names: readonly Name[]) {
  const instance = getCurrentInstance()!
  const version = shallowRef(0)
  let replaced: ShallowRef<unknown>[] = []

  // Consumers that render during the patch already read the new slot, so they get a new
  // ref. The others are notified through the old one, after the patch: notifying before it
  // would queue every consumer up front, and Vue scans that queue for each child it updates.
  const notify = () => {
    const refs = replaced
    replaced = []
    refs.forEach(triggerRef)
  }

  const states = names.map((name) => {
    const current = resolveSlotSource(instance, name)
    return { name, slot: instance.slots[name], current, ref: shallowRef(current.source) }
  })

  onBeforeUpdate(() => {
    states.forEach((state) => {
      const slot = instance.slots[state.name]
      if (slot === state.slot) {
        return
      }
      const prev = state.current
      const current = resolveSlotSource(instance, state.name)
      state.slot = slot
      state.current = current
      if (!isSameSlotSource(prev, current)) {
        replaced.push(state.ref)
        state.ref = shallowRef(current.source)
      }
    })
    if (replaced.length) {
      version.value += 1
    }
  })

  return {
    sources: Object.fromEntries(states.map(state => [state.name, {
      get value() {
        return state.ref.value
      },
    }])) as Record<Name, SlotSource>,
    renderNotifier: (): VNode => h(SlotNotifier, { version, notify }),
  }
}
