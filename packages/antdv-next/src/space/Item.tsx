import type { CSSProperties, SlotsType } from 'vue'
import type { EmptyEmit } from '../_util/type.ts'
import { filterEmpty } from '@v-c/util/dist/props-util'
import { defineComponent, toRaw } from 'vue'
import { cloneIfVNode } from '../_util/vueNode.ts'
import { useSpaceContext } from './context.ts'

export interface ItemProps {
  index: number
  className: string
  prefix: string
  classes: {
    separator?: string
  }
  styles: {
    separator?: CSSProperties
  }
}

export interface ItemSlots {
  default?: () => any
  separator?: () => any
}

const Item = defineComponent<ItemProps, EmptyEmit, string, SlotsType<ItemSlots>>(
  (props, { slots, attrs }) => {
    const spaceContext = useSpaceContext()
    return () => {
      const rawProps = toRaw(props)
      const { index, className, prefix, classes, styles } = rawProps
      const { latestIndex } = spaceContext.value
      const children = filterEmpty(slots?.default?.())
      const separator = filterEmpty(slots?.separator?.())
      if (children.length === 0) {
        return null
      }
      return (
        <>
          <div class={className} {...attrs}>
            {children}
          </div>
          {index < latestIndex && !!separator.length && (
            <span
              class={[`${prefix}-item-separator`, classes.separator]}
              style={styles.separator}
            >
              {/* Passed as a prop it is the same vnode for every item */}
              {cloneIfVNode(separator)}
            </span>
          )}
        </>
      )
    }
  },
)

export default Item
