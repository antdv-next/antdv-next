export type BindElement = HTMLElement | Window | null | undefined

export function getTargetRect(target: BindElement): DOMRect {
  return target !== window
    ? (target as HTMLElement).getBoundingClientRect()
    : ({ top: 0, bottom: window.innerHeight } as DOMRect)
}

export function getFixedTop(placeholderRect: DOMRect, targetRect: DOMRect, offsetTop?: number) {
  if (
    offsetTop !== undefined
    && Math.round(targetRect.top) > Math.round(placeholderRect.top) - offsetTop
  ) {
    return offsetTop + targetRect.top
  }
  return undefined
}

export function getFixedBottom(
  placeholderRect: DOMRect,
  targetRect: DOMRect,
  offsetBottom?: number,
) {
  if (
    offsetBottom !== undefined
    && Math.round(targetRect.bottom) < Math.round(placeholderRect.bottom) + offsetBottom
  ) {
    const targetBottomOffset = window.innerHeight - targetRect.bottom
    return offsetBottom + targetBottomOffset
  }
  return undefined
}

export interface FlowSpace {
  /** Margin of the content that collapses through the top of the node */
  marginTop: number
  /** Margin of the content that collapses through the bottom of the node */
  marginBottom: number
  /** Height the node has in addition to the content, e.g. from the line box of inline content */
  extraHeight: number
}

/**
 * Measure the space the node takes in the flow besides the height of its content.
 * Must be called while the node is not fixed.
 */
export function getFlowSpace(node: HTMLElement, contentHeight: number): FlowSpace {
  const { style } = node
  const getHeight = () => getTargetRect(node).height
  // Page styles like `* { transition: all; padding: 0 !important }` must not affect the measure
  const setStyle = (name: string, value: string) => style.setProperty(name, value, 'important')

  const height = getHeight()
  setStyle('transition', 'none')
  // A padding stops the margin from collapsing through that side, so it becomes part of the height
  setStyle('padding-top', '1px')
  const topHeight = getHeight()
  setStyle('padding-bottom', '1px')
  const bothHeight = getHeight()
  setStyle('padding-top', '2px')
  // Differs from 1 when the page is scaled, e.g. by `zoom`. It is 0 when the height of the node
  // does not depend on its padding, then the margins are unknown.
  const scale = getHeight() - bothHeight
  style.removeProperty('padding-top')
  style.removeProperty('padding-bottom')
  // Apply the removed padding before the transition comes back
  getHeight()
  style.removeProperty('transition')

  const getMargin = (growth: number) => {
    const margin = scale > 0 ? growth / scale - 1 : 0
    // Ignore the sub-pixel error of scaled pages
    return Math.abs(margin) > 0.05 ? margin : 0
  }

  return {
    marginTop: getMargin(topHeight - height),
    marginBottom: getMargin(bothHeight - topHeight),
    // The node is empty in the flow when its content is floated or absolute
    extraHeight: height ? height - contentHeight : 0,
  }
}
