import type { ItemType } from './hooks/useItems'
import type { InternalPanelProps, PanelProps } from './interface'
import { clsx } from '@v-c/util'
import { defineComponent, toRaw } from 'vue'
import { normalizeStyle } from '../_util/styleUtils'

/**
 * Renders the slot of a panel on its own, so that it runs again only for a new `item` or a
 * change of its own dependencies, not for a new size.
 */
export const PanelContent = defineComponent<{ item: ItemType }>(
  props => () => props.item._$slots?.default?.(),
  {
    name: 'ASplitterPanelContent',
    inheritAttrs: false,
  },
)

export const InternalPanel = defineComponent<InternalPanelProps>(
  (props, { slots, attrs }) => {
    return () => {
      const rawProps = toRaw(props)
      const { prefixCls, class: className, size, style = {}, destroyOnHidden, supportMotion } = rawProps

      const isHidden = size === 0
      const panelClassName = clsx(
        `${prefixCls}-panel`,
        {
          [`${prefixCls}-panel-hidden`]: isHidden,
          [`${prefixCls}-panel-transition`]: supportMotion,
        },
        className,
      )

      const hasSize = size !== undefined

      return (
        <div
          {...attrs}
          class={panelClassName}
          style={{
            ...(normalizeStyle(style) || {}),
            // Use auto when start from ssr
            flexBasis: hasSize ? (typeof size === 'number' ? `${size}px` : size) : 'auto',
            flexGrow: hasSize ? 0 : 1,
          }}
        >
          {/* ant-design 6.4.0 #56772: optionally drop slot content when collapsed. */}
          {(isHidden && destroyOnHidden) ? null : slots?.default?.()}
        </div>
      )
    }
  },
  {
    name: 'ASplitterPanel',
    inheritAttrs: false,
  },
)

const Panel = defineComponent<PanelProps>(
  () => () => null,
  {
    name: 'ASplitterPanel',
  },
)

export default Panel
