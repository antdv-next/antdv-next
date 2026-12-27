import type { VNode } from 'vue'
import { Fragment, isVNode } from 'vue'

/** Events by which a user enters a value. A click is none: it may be a button that fills the field. */
const USER_EVENTS = /^on(?:Blur|Change|Clear|Deselect|Input|Key|Paste|PressEnter|Search|Select|Step|Update:)/

/** Events that always come with a new value */
const VALUE_EVENTS = /^on(?:Change|Update:)/

type AnyFunction = (...args: any[]) => any

// A cached node (`v-once`) comes again with the wrappers of an earlier render, or of an earlier item
const originals = new WeakMap<object, any>()

/**
 * Returns a function that lets `run` call the listeners of all controls in the given nodes. It looks
 * into elements, fragments and the slots of components, but not into another `FormItem`.
 */
export function createUserEventWrapper(
  run: (handler: AnyFunction, args: any[], hasValue: boolean) => any,
  isItem: (node: VNode) => boolean,
) {
  // The same result for the same function, otherwise the controls would render again
  const slotWrappers = new WeakMap<object, any>()
  const eventWrappers = new WeakMap<object, any>()
  const valueEventWrappers = new WeakMap<object, any>()

  const getWrapper = <T extends object>(wrappers: WeakMap<object, any>, source: T, create: (original: T) => T): T => {
    const original: T = originals.get(source) ?? source
    let wrapper = wrappers.get(original)
    if (!wrapper) {
      wrapper = create(original)
      wrappers.set(original, wrapper)
      originals.set(wrapper, original)
    }
    return wrapper
  }

  const wrapHandler = (handler: any, hasValue: boolean): any => {
    const wrappers = hasValue ? valueEventWrappers : eventWrappers
    if (typeof handler === 'function') {
      return getWrapper<AnyFunction>(wrappers, handler, original => (...args) => run(original, args, hasValue))
    }
    // Vue calls the functions of an array one by one: each may fail or stop the others
    if (Array.isArray(handler)) {
      return getWrapper<any[]>(wrappers, handler, original => original.map(item => wrapHandler(item, hasValue)))
    }
    // Not a listener, e.g. a prop of the control with such a name
    return handler
  }

  const wrapNodes = (nodes: any) => {
    if (Array.isArray(nodes)) {
      nodes.forEach(wrapNodes)
      return
    }
    if (!isVNode(nodes) || isItem(nodes)) {
      return
    }
    const { props, type, children } = nodes
    const wrapped: Record<string, any> = {}
    Object.keys(props ?? {}).forEach((key) => {
      if (USER_EVENTS.test(key)) {
        const handler = wrapHandler(props![key], VALUE_EVENTS.test(key))
        if (handler !== props![key]) {
          wrapped[key] = handler
        }
      }
    })
    if (Object.keys(wrapped).length) {
      // The props may be an object of the user
      nodes.props = { ...props, ...wrapped }
    }
    if (typeof type === 'string' || type === Fragment) {
      wrapNodes(children)
    }
    else if (children && typeof children === 'object' && !Array.isArray(children)) {
      wrapSlots(nodes, children)
    }
  }

  // Vue reads and writes flags on the slot functions, a proxy leaves them where they are
  const wrapSlot = (slot: AnyFunction) => getWrapper(slotWrappers, slot, original => new Proxy(original, {
    apply(target, thisArg, args) {
      const nodes = Reflect.apply(target, thisArg, args)
      wrapNodes(nodes)
      return nodes
    },
  }))

  function wrapSlots(node: VNode, slots: Record<string, any>) {
    const wrapped: Record<string, any> = {}
    Object.keys(slots).forEach((name) => {
      if (typeof slots[name] === 'function') {
        wrapped[name] = wrapSlot(slots[name])
      }
    })
    // Keeps internal keys, which are not enumerable for slots of a parent that are passed on
    node.children = Object.assign(Object.create(Object.getPrototypeOf(slots), Object.getOwnPropertyDescriptors(slots)), wrapped)
  }

  return wrapNodes
}
