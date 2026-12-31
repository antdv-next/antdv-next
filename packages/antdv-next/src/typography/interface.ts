import type { TextAreaProps as VcTextAreaProps } from '@v-c/textarea'
import type { CSSProperties } from 'vue'
import type { SemanticClassNamesType, SemanticStylesType } from '../_util/hooks'
import type { EmitsMap, VueNode } from '../_util/type'
import type { ComponentBaseProps, DirectionType } from '../config-provider/context'
import type { TooltipProps } from '../tooltip'

export type BaseType = 'secondary' | 'success' | 'warning' | 'danger'

export interface CopyConfig {
  text?: string | (() => string | Promise<string>)
  onCopy?: (event?: MouseEvent) => void
  icon?: VueNode | VueNode[]
  tooltips?: VueNode | VueNode[] | false
  format?: 'text/plain' | 'text/html'
  tabIndex?: number
}

export interface EditConfig {
  text?: string
  editing?: boolean
  icon?: VueNode
  tooltip?: VueNode
  onStart?: () => void
  onChange?: (value: string) => void
  onCancel?: () => void
  onEnd?: () => void
  maxLength?: number
  autoSize?: boolean | VcTextAreaProps['autoSize']
  triggerType?: ('icon' | 'text')[]
  enterIcon?: VueNode
  tabIndex?: number
}

export interface EllipsisConfig {
  rows?: number
  expandable?: boolean | 'collapsible'
  suffix?: string
  symbol?: VueNode | ((expanded: boolean) => VueNode)
  defaultExpanded?: boolean
  expanded?: boolean
  onExpand?: (e: MouseEvent, info: { expanded: boolean }) => void
  onEllipsis?: (ellipsis: boolean) => void
  tooltip?: VueNode | VueNode[] | TooltipProps
}

/**
 * @since 1.3.0 (mirrors ant-design 6.4 ActionsConfig)
 */
export interface ActionsConfig {
  placement?: 'start' | 'end'
}

export interface TypographySemanticClassNames {
  root?: string
  actions?: string
  action?: string
  textarea?: string
}

export interface TypographySemanticStyles {
  root?: CSSProperties
  actions?: CSSProperties
  action?: CSSProperties
  textarea?: CSSProperties
}

export type TypographyClassNamesType = SemanticClassNamesType<BlockProps, TypographySemanticClassNames>
export type TypographyStylesType = SemanticStylesType<BlockProps, TypographySemanticStyles>

export interface ShimmerConfig {
  duration?: number | [motionTime: number, waitTime: number]
}

export interface BlockProps extends ComponentBaseProps {
  title?: string
  editable?: boolean | EditConfig
  copyable?: boolean | CopyConfig
  type?: BaseType
  disabled?: boolean
  ellipsis?: boolean | EllipsisConfig
  /**
   * @since 1.7.0
   */
  shimmer?: boolean | ShimmerConfig
  /**
   * @since 1.3.0
   */
  actions?: ActionsConfig
  code?: boolean
  mark?: boolean
  underline?: boolean
  delete?: boolean
  strong?: boolean
  keyboard?: boolean
  italic?: boolean
  component?: keyof HTMLElementTagNameMap | string
  direction?: DirectionType
  classes?: TypographyClassNamesType
  styles?: TypographyStylesType
  id?: string
  [key: `data-${string}`]: string | number | undefined
}

export interface TypographySlots {
  default?: () => any
}

export type TypographyBaseEmits = EmitsMap<{
  'click': (e: MouseEvent) => void
  'expand': (expanded: boolean, e: MouseEvent) => void
  'copy': (e?: MouseEvent) => void
  'edit:start': () => void
  'edit:change': (value: string) => void
  'edit:cancel': () => void
  'edit:end': () => void
  'update:expanded': (expanded: boolean) => void
  'update:editing': (editing: boolean) => void
}>

export interface TypographyBaseProps extends ComponentBaseProps {
  prefixCls?: string
  rootClass?: string
  component?: keyof HTMLElementTagNameMap | string
  direction?: DirectionType
  // classes?: TypographyClassNamesType
  // styles?: TypographyStylesType
  title?: string
}
