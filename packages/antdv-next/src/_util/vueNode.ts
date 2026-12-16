import type { FunctionalComponent, VNodeChild } from 'vue'
import type { AnyObject, RenderNodeFn, VueNode } from './type.ts'
import { isFragment } from '@v-c/util/dist/Children/isFragment'
import { filterEmpty } from '@v-c/util/dist/props-util'
import { cloneVNode, defineComponent, Fragment, getCurrentInstance, h, isVNode, Text } from 'vue'

export {
  isFragment,
}

type RenderProps = AnyObject | ((originProps: AnyObject) => AnyObject | undefined)

export function replaceElement(element: VNodeChild, replacement: VNodeChild, props?: RenderProps) {
  if (!isVNode(element)) {
    return replacement
  }
  return cloneVNode(element, typeof props === 'function' ? props(element.props || {}) : props)
}

export function cloneElement(element: VNodeChild, props?: RenderProps) {
  return replaceElement(element, element, props)
}

/**
 * 当传入值是 VNode 时返回一个全新的克隆，数组会逐项处理，其余值原样返回。
 *
 * 用于模块级共享的默认 vnode（图标 / 图片等）。一旦原始 vnode 被真正挂载，
 * Vue 会把 el / component 写回它身上；而模块级常量是常驻的 GC Root，Vue 在
 * unmount 时又不会清空这些字段，于是这条引用会把已卸载页面的整条实例链一直
 * 保留下来，造成内存泄漏。渲染前克隆可让模块原始 vnode 永远保持未挂载
 * （el 恒为 null），从而彻底切断该引用链。
 *
 * cloneVNode 会把已挂载 vnode 的 el 一并复制；而在 createSSRApp 创建的应用（Nuxt）中，
 * 带 el 的组件 vnode 挂载时会直接「认领」那个旧 DOM 而不是新建，图标因此只显示一次，
 * 所以要清空克隆出来的组件 vnode 的挂载状态。组件 props 里的 vnode（如 Avatar 的 icon）
 * 同样会被组件直接渲染，也要一并克隆。
 */
export function cloneIfVNode<T>(node: T): T {
  if (Array.isArray(node)) {
    return node.map(item => cloneIfVNode(item)) as unknown as T
  }
  if (!isVNode(node)) {
    return node
  }
  const cloned = cloneVNode(node)
  if (cloned.component) {
    cloned.el = null
    cloned.component = null
  }
  if (cloned.props && typeof cloned.type !== 'string') {
    const props: AnyObject = { ...cloned.props }
    for (const key in props) {
      if (isVNode(props[key])) {
        props[key] = cloneIfVNode(props[key])
      }
    }
    cloned.props = props
  }
  if (Array.isArray(cloned.children)) {
    cloned.children = cloned.children.map(item => cloneIfVNode(item))
    // dynamicChildren 仍指向源子 vnode，清空后 Vue 会按 children 完整 diff
    ;(cloned as any).dynamicChildren = null
  }
  return cloned as unknown as T
}

const ReusableNode = defineComponent<{ node: any }>(
  (props, { attrs }) => {
    const { vnode, parent } = getCurrentInstance()!
    // The vnode of this component is the one that is shared, see `cloneIfVNode`. Its `el`
    // is only valid while the parent is hydrated: then it is the server rendered node.
    if (!parent || parent.isMounted || !parent.vnode.el) {
      vnode.el = null
    }
    return () => {
      const node = cloneIfVNode(props.node)
      return isVNode(node) ? cloneVNode(node, attrs) : node
    }
  },
  {
    name: 'ReusableNode',
    // Several root nodes cannot take attrs, which is fine without a warning
    inheritAttrs: false,
    props: ['node'],
  },
)

/**
 * Make a vnode safe to hand to a component that renders it for many items, or again after
 * it was removed. Use `cloneIfVNode` where the vnode is rendered right here.
 */
export function reusableNode<T>(node: T): T {
  return (isVNode(node) || Array.isArray(node)) ? h(ReusableNode, { node }) as T : node
}

export function getVNode(node: VueNode) {
  if (typeof node === 'function') {
    return node?.()
  }
  return node
}

const RenderNode: FunctionalComponent<{ render: RenderNodeFn }> = props => props.render()
RenderNode.props = ['render']

/**
 * Wraps a render function in a component, so it is called while rendering and the
 * reactive state it reads stays tracked. Other values are returned as they are.
 */
export function wrapRenderNode(node: VueNode): VueNode {
  return typeof node === 'function' ? h(RenderNode, { render: node }) : node
}

export function checkRenderNode(node: any) {
  if (!node) {
    return undefined
  }
  const child = Array.isArray(node) ? node : [node]
  const pureChild = filterEmpty(child)
  if (pureChild.length > 0) {
    if (pureChild.length === 1) {
      return pureChild[0]
    }
    else {
      return h(Fragment, null, pureChild)
    }
  }

  return undefined
}

export function getTextByNode(node: any) {
  if (isVNode(node) && node.type === Text) {
    return node.children
  }
  else if ((typeof node === 'object' && node !== null) && (typeof node.children === 'string' || typeof node.children === 'number')) {
    return node.children
  }
  return node
}

export function getTextNodeArr(nodes: any[]) {
  const res: any[] = []
  for (let i = 0; i < nodes.length; i++) {
    const node = nodes[i]
    res.push(getTextByNode(node))
  }
  return res
}

export type EmitToProps<T extends Record<string, any>> = {
  [K in keyof T as `on${Capitalize<K & string>}`]: T[K]
}
