import type { ComputedRef, CSSProperties, Ref } from 'vue'

import type { TimelineItemType, TimelineMode, TimelineProps } from './Timeline'
import { LoadingOutlined } from '@antdv-next/icons'
import { classNames as clsx } from '@v-c/util'
import { computed } from 'vue'
import { normalizeStyle } from '../_util/styleUtils'
import { genCssVar } from '../theme/util/genStyleUtils'

export interface TimelineItemRenders {
  dotRender?: TimelineProps['dotRender']
  labelRender?: TimelineProps['labelRender']
  contentRender?: TimelineProps['contentRender']
}

function useItems(
  rootPrefixCls: Ref<string>,
  prefixCls: Ref<string>,
  mode: ComputedRef<TimelineMode>,
  items?: ComputedRef<TimelineItemType[] | undefined>,
  pending?: ComputedRef<TimelineProps['pending']>,
  pendingDot?: ComputedRef<TimelineProps['pendingDot']>,
  renders?: ComputedRef<TimelineItemRenders>,
) {
  const itemCls = computed(() => `${prefixCls.value}-item`)

  // Merge items and children
  const parseItems = computed<TimelineItemType[]>(() => {
    return items && Array.isArray(items.value)
      ? items.value
      : []
  })

  // convert legacy type
  return computed(() => {
    const [varName] = genCssVar(rootPrefixCls.value, 'cmp-steps')
    const { dotRender, labelRender, contentRender } = renders?.value ?? {}
    const getModePlacement = (index: number) =>
      mode.value === 'alternate' ? (index % 2 === 0 ? 'start' : 'end') : mode.value

    const mergedItems = parseItems.value.map<TimelineItemType>((item, index) => {
      const {
        label,
        children,
        title,
        content,
        color,
        className,
        style,
        icon,
        dot,
        placement,
        position,
        loading,
        ...restProps
      } = item

      let mergedStyle = style
      let mergedClass = className

      if (color) {
        if (['blue', 'red', 'green', 'gray'].includes(color)) {
          mergedClass = clsx(className, `${itemCls.value}-color-${color}`)
        }
        else {
          mergedStyle = {
            [varName('item-icon-dot-color')]: color,
            ...(normalizeStyle(style) as CSSProperties | undefined),
          }
        }
      }

      // Placement
      const mergedPlacement = placement ?? position ?? getModePlacement(index)

      mergedClass = clsx(mergedClass, `${itemCls.value}-placement-${mergedPlacement}`)

      // Icon
      let mergedIcon = dotRender?.({ item, index }) ?? icon ?? dot
      if (!mergedIcon && loading) {
        mergedIcon = <LoadingOutlined />
      }

      return {
        ...restProps,
        title: labelRender?.({ item, index }) ?? title ?? label,
        content: contentRender?.({ item, index }) ?? content ?? children,
        style: mergedStyle,
        class: mergedClass,
        icon: mergedIcon,
        status: loading ? 'process' : 'finish',
      }
    })

    if (pending?.value) {
      mergedItems.push({
        icon: pendingDot?.value ?? <LoadingOutlined />,
        content: pending.value,
        class: `${itemCls.value}-placement-${getModePlacement(mergedItems.length)}`,
        status: 'process',
      } as TimelineItemType)
    }

    return mergedItems
  })
}

export default useItems
