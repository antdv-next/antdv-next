import type { MenuInfo, MenuItemType } from '@v-c/menu'
import type { SlotsType } from 'vue'
import type { EmitsMap, VueNode } from '../_util/type.ts'
import type { TooltipProps, TooltipSemanticClassNames } from '../tooltip'
import { Item } from '@v-c/menu'
import { clsx } from '@v-c/util'
import { filterEmpty } from '@v-c/util/dist/props-util'
import { omit } from 'es-toolkit/compat'
import { computed, createVNode, defineComponent, isVNode, shallowRef, Text, toRaw, watch } from 'vue'
import { getAttrStyleAndClass, pureAttrs } from '../_util/hooks'
import { isFunction } from '../_util/is'
import { omitUndefined } from '../_util/omitUndefined'
import { getSlotPropsFnRun } from '../_util/tools.ts'
import { cloneIfVNode } from '../_util/vueNode.ts'
import { useSiderCtx } from '../layout/Sider.tsx'
import Tooltip from '../tooltip'
import { useMenuContext } from './MenuContext.tsx'

export type MenuItemEmits = EmitsMap<{
  'click': (info: MenuInfo) => void
  'mouseEnter': (info: { key: string, domEvent: MouseEvent }) => void
  'mouseLeave': (info: { key: string, domEvent: MouseEvent }) => void
  'keyDown': (e: KeyboardEvent) => void
  'focus': (e: FocusEvent) => void
}>
export interface MenuItemEmitsProps {
  onClick?: MenuItemEmits['click']
  onMouseEnter?: MenuItemEmits['mouseEnter']
  onMouseLeave?: MenuItemEmits['mouseLeave']
  onKeyDown?: MenuItemEmits['keyDown']
  onFocus?: MenuItemEmits['focus']
}

export interface MenuItemProps extends
  Omit<MenuItemType, 'key' | 'onClick' | 'onMouseEnter' | 'onMouseLeave'>,
  /* @vue-ignore */
  MenuItemEmitsProps {
  icon?: VueNode
  danger?: boolean
  title?: VueNode
  /** @private Internal filled key. Do not set it directly */
  eventKey?: string

  /** @private Do not use. Private warning empty usage */
  warnKey?: boolean

  /** @deprecated No place to use this. Should remove */
  attribute?: Record<string, string>

  role?: string
}

export interface MenuItemSlots {
  default: () => any
  icon: () => any
  title: () => any
  extra: () => any
}

const MenuItem = defineComponent<
  MenuItemProps,
  MenuItemEmits,
  string,
  SlotsType<MenuItemSlots>
>(
  (props, { slots, attrs, emit }) => {
    const menuContext = useMenuContext()
    const { siderCollapsed } = useSiderCtx()

    const mergedCollapsed = computed(() => !!(siderCollapsed?.value || menuContext.value.inlineCollapsed))

    // Controlled tooltip state to prevent flash during collapse/expand transitions
    // ref: https://github.com/ant-design/ant-design/issues/56528
    const tooltipOpen = shallowRef(false)

    watch(mergedCollapsed, () => {
      tooltipOpen.value = false
    })

    const handleClick = (info: MenuInfo) => emit('click', info)
    const handleMouseEnter = (info: { key: string, domEvent: MouseEvent }) => emit('mouseEnter', info)
    const handleMouseLeave = (info: { key: string, domEvent: MouseEvent }) => emit('mouseLeave', info)
    const handleKeyDown = (e: KeyboardEvent) => emit('keyDown', e)
    const handleFocus = (e: FocusEvent) => emit('focus', e)

    return () => {
      const rawProps = toRaw(props)
      const extra = getSlotPropsFnRun(slots, props, 'extra')
      // With `items`, the extra node is already part of the children
      const hasExtraSlot = !!slots.extra && (!!extra || extra === 0)
      const icon = getSlotPropsFnRun(slots, props, 'icon')
      const title = getSlotPropsFnRun(slots, props, 'title', false)
      const { className, style } = getAttrStyleAndClass(attrs)
      const { danger } = rawProps
      const { prefixCls, firstLevel, direction, disableMenuItemTitleTooltip, tooltip, inlineCollapsed: isInlineCollapsed, styles, classes } = menuContext.value
      const children = filterEmpty(slots?.default?.())
      const renderItemChildren = (inlineCollapsed: boolean) => {
        const firstChild = children?.[0]
        const label = isVNode(firstChild) && firstChild.type === Text
          ? firstChild.children
          : firstChild
        const wrapNode = (
          <span
            class={clsx(
              `${prefixCls}-title-content`,
              firstLevel ? classes?.itemContent : classes?.subMenu?.itemContent,
              {
                [`${prefixCls}-title-content-with-extra`]: !!extra || extra === 0,
              },
            )}
            style={firstLevel ? styles?.itemContent : styles?.subMenu?.itemContent}
          >
            {hasExtraSlot
              ? [
                  <span class={`${prefixCls}-item-label`}>{children}</span>,
                  <span class={`${prefixCls}-item-extra`}>{extra}</span>,
                ]
              : children}
          </span>
        )

        // inline-collapsed.md demo 依赖 span 来隐藏文字,有 icon 属性，则内部包裹一个 span
        // ref: https://github.com/ant-design/ant-design/pull/23456
        if (!icon) {
          if (firstChild && inlineCollapsed && firstLevel && typeof label === 'string') {
            return <div class={`${prefixCls}-inline-collapsed-noicon`}>{label.charAt(0)}</div>
          }
        }
        return wrapNode
      }
      let tooltipTitle = title
      if (typeof title === 'undefined') {
        tooltipTitle = firstLevel ? children : ''
      }
      else if (title === false) {
        tooltipTitle = ''
      }

      const tooltipConfig = tooltip === false ? undefined : tooltip
      const mergedTooltipTitle
        = tooltipConfig && tooltipConfig.title !== undefined ? tooltipConfig.title : tooltipTitle

      const tooltipProps: TooltipProps = {
        ...(tooltipConfig ?? {}),
        title: mergedTooltipTitle,
      }

      if (!mergedCollapsed.value) {
        tooltipProps.title = null
        // Reset `open` to fix control mode tooltip display not correct
        // ref: https://github.com/ant-design/ant-design/issues/16742
        tooltipProps.open = false
      }
      else {
        // When collapsed, use controlled state to prevent flash during transitions
        // ref: https://github.com/ant-design/ant-design/issues/56528
        tooltipProps.open = tooltipConfig?.open ?? tooltipOpen.value
        // The title is the children of the item by default, so the same nodes are rendered twice
        tooltipProps.title = cloneIfVNode(tooltipProps.title)
        tooltipProps.onOpenChange = (open) => {
          tooltipOpen.value = open
          tooltipConfig?.onOpenChange?.(open)
        }
      }
      const childrenLength = children.length
      let returnNode = (
        <Item
          {...omit(pureAttrs(attrs), ['itemData']) as any}
          {...omitUndefined(rawProps as any, ['title', 'icon', 'danger', 'itemData'])}
          class={clsx(
            firstLevel ? classes?.item : classes?.subMenu?.item,
            {
              [`${prefixCls}-item-danger`]: !!danger,
              [`${prefixCls}-item-only-child`]: (icon ? childrenLength + 1 : childrenLength) === 1,
            },
            className,
          )}
          style={[firstLevel ? styles?.item : styles?.subMenu?.item, style] as any}
          title={typeof title === 'string' ? title : undefined}
          onClick={handleClick}
          onMouseEnter={handleMouseEnter}
          onMouseLeave={handleMouseLeave}
          onKeyDown={handleKeyDown}
          onFocus={handleFocus}
        >
          {
            icon
              ? createVNode(icon, {
                  class: clsx(`${prefixCls}-item-icon`, firstLevel ? classes?.itemIcon : classes?.subMenu?.itemIcon),
                  style: firstLevel ? styles?.itemIcon : styles?.subMenu?.itemIcon,
                })
              : null
          }
          {renderItemChildren(isInlineCollapsed)}
        </Item>
      )
      if (!disableMenuItemTitleTooltip && tooltip !== false) {
        const mergedTooltipPlacement
          = tooltipConfig && tooltipConfig.placement
            ? tooltipConfig.placement
            : direction === 'rtl'
              ? 'left'
              : 'right'

        const baseTooltipClassName = `${prefixCls}-inline-collapsed-tooltip`

        const mergeTooltipRootClassName = (classNames?: TooltipSemanticClassNames) => ({
          ...classNames,
          root: clsx(baseTooltipClassName, classNames?.root),
        })

        const mergedTooltipClassNames = isFunction(tooltipConfig?.classes)
          ? (info: { props: TooltipProps }) => {
              const resolvedClassNames = (tooltipConfig!.classes as (info: {
                props: TooltipProps
              }) => TooltipSemanticClassNames)(info)
              return mergeTooltipRootClassName(resolvedClassNames)
            }
          : mergeTooltipRootClassName(tooltipConfig?.classes)

        returnNode = (
          <Tooltip
            {...tooltipProps}
            placement={mergedTooltipPlacement}
            classes={mergedTooltipClassNames}
          >
            {returnNode}
          </Tooltip>
        )
      }
      return returnNode
    }
  },
  {
    name: 'AMenuItem',
    inheritAttrs: false,
  },
)

export default MenuItem
