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

  const height = getHeight()
  // A padding stops the margin from collapsing through that side, so it becomes part of the height
  style.paddingTop = '1px'
  const topHeight = getHeight()
  style.paddingBottom = '1px'
  const bothHeight = getHeight()
  style.paddingTop = ''
  style.paddingBottom = ''

  // Ignore the sub-pixel error of zoomed pages
  const getMargin = (value: number) => Math.abs(value) > 0.05 ? value : 0

  return {
    marginTop: getMargin(topHeight - height - 1),
    marginBottom: getMargin(bothHeight - topHeight - 1),
    // The node is empty in the flow when its content is floated or absolute
    extraHeight: height ? height - contentHeight : 0,
  }
}
