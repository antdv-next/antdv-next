import type { VueNode } from '../../_util/type'
import { Comment, Fragment, isVNode, Text } from 'vue'
import { getSlotPropsFnRun } from '../../_util/tools.ts'
import { isDev } from '../../_util/warning.ts'

export function toList<T>(val: T | T[]): T[] {
  if (val === false) {
    return [false, false] as T[]
  }
  return Array.isArray(val) ? val : [val]
}

export function getNode(dom: VueNode, defaultNode: VueNode, needDom?: boolean) {
  dom = getSlotPropsFnRun({}, { dom }, 'dom', false)
  defaultNode = getSlotPropsFnRun({}, { defaultNode }, 'defaultNode')
  if (dom === true || dom === undefined) {
    return defaultNode
  }
  return dom || (needDom && defaultNode)
}

/**
 * Check for element is native ellipsis
 * ref:
 * - https://github.com/ant-design/ant-design/issues/50143
 * - https://github.com/ant-design/ant-design/issues/50414
 */
export function isEleEllipsis(ele: HTMLElement): boolean {
  // Create a new div to get the size
  const childDiv = document.createElement('em')
  ele.appendChild(childDiv)

  // For test case
  if (isDev) {
    childDiv.className = 'ant-typography-css-ellipsis-content-measure'
  }

  const rect = ele.getBoundingClientRect()
  const childRect = childDiv.getBoundingClientRect()

  // Reset
  ele.removeChild(childDiv)

  // Browser zoom can introduce tiny differences between the two DOMRects.
  const horizontalTolerance = 0.001

  // Range checker
  return (
    // Horizontal out of range
    rect.left - childRect.left > horizontalTolerance
    || childRect.right - rect.right > horizontalTolerance
    // Vertical out of range
    || rect.top > childRect.top
    || childRect.bottom > rect.bottom
  )
}

export const isValidText = (val: any): val is string | number => ['string', 'number'].includes(typeof val)

/** Joins children that only contain text. Returns `undefined` when there is any other node. */
export function getPlainText(node: any): string | undefined {
  if (node === null || node === undefined || typeof node === 'boolean') {
    return ''
  }
  if (isValidText(node)) {
    return String(node)
  }
  if (Array.isArray(node)) {
    const texts = node.map(getPlainText)
    return texts.includes(undefined) ? undefined : texts.join('')
  }
  if (isVNode(node)) {
    if (node.type === Comment) {
      return ''
    }
    if (node.type === Text || node.type === Fragment) {
      return getPlainText(node.children)
    }
  }
  return undefined
}
