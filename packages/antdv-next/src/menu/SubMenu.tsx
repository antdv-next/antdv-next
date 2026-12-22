import type { MenuInfo } from '@v-c/menu'
import type { SlotsType } from 'vue'
import type { EmitsMap, VueNode } from '../_util/type.ts'
import type { SubMenuType } from './interface.ts'
import { useFullPath, SubMenu as VcSubMenu } from '@v-c/menu'
import { clsx } from '@v-c/util'
import { omit } from 'es-toolkit'
import { computed, createVNode, defineComponent, isVNode, Text, toRaw } from 'vue'
import { pureAttrs, useZIndex } from '../_util/hooks'
import { getSlotPropsFnRun } from '../_util/tools.ts'
import { useMenuContext, useMenuContextProvider } from './MenuContext.tsx'

export type SubMenuEmits = EmitsMap<{
  'click': (info: MenuInfo) => void
  'mouseEnter': (info: { key: string, domEvent: MouseEvent }) => void
  'mouseLeave': (info: { key: string, domEvent: MouseEvent }) => void
  'titleClick': (info: { key: string, domEvent: MouseEvent }) => void
  'titleMouseEnter': (info: { key: string, domEvent: MouseEvent }) => void
  'titleMouseLeave': (info: { key: string, domEvent: MouseEvent }) => void
}>
export interface SubMenuEmitsProps {
  onClick?: SubMenuEmits['click']
  onMouseEnter?: SubMenuEmits['mouseEnter']
  onMouseLeave?: SubMenuEmits['mouseLeave']
  onTitleClick?: SubMenuEmits['titleClick']
  onTitleMouseEnter?: SubMenuEmits['titleMouseEnter']
  onTitleMouseLeave?: SubMenuEmits['titleMouseLeave']
}

export interface SubMenuProps extends
  Omit<SubMenuType, 'key' | 'label' | 'children' | 'title' | 'onClick' | 'onMouseEnter' | 'onMouseLeave' | 'onTitleClick' | 'onTitleMouseEnter' | 'onTitleMouseLeave'>,
  /* @vue-ignore */
  SubMenuEmitsProps {
  title?: VueNode
}

export interface SubMenuSlots {
  title: () => any
  icon: () => any
  default: () => any
}

const SubMenu = defineComponent<
  SubMenuProps,
  SubMenuEmits,
  string,
  SlotsType<SubMenuSlots>
>(
  (props, { slots, attrs, emit }) => {
    const menuContext = useMenuContext()
    const parentPath = useFullPath()

    const contextValue = computed(() => {
      return {
        ...menuContext.value,
        firstLevel: false,
      }
    })

    useMenuContextProvider(contextValue)

    // ============================ zIndex ============================
    const [zIndex] = useZIndex('Menu')

    const handleClick = (info: MenuInfo) => emit('click', info)
    const handleMouseEnter = (info: { key: string, domEvent: MouseEvent }) => emit('mouseEnter', info)
    const handleMouseLeave = (info: { key: string, domEvent: MouseEvent }) => emit('mouseLeave', info)
    const handleTitleClick = (info: { key: string, domEvent: MouseEvent }) => emit('titleClick', info)
    const handleTitleMouseEnter = (info: { key: string, domEvent: MouseEvent }) => emit('titleMouseEnter', info)
    const handleTitleMouseLeave = (info: { key: string, domEvent: MouseEvent }) => emit('titleMouseLeave', info)

    return () => {
      const rawProps = toRaw(props)
      const { popupClassName, theme: customTheme } = rawProps

      const { inlineCollapsed, prefixCls, theme: contextTheme, classes, styles = {} as any } = menuContext.value
      let titleNode: any
      const title = getSlotPropsFnRun(slots, props, 'title')
      const icon = getSlotPropsFnRun(slots, props, 'icon')
      const titleText = isVNode(title) && title.type === Text ? title.children : title
      if (!icon) {
        titleNode = inlineCollapsed && !parentPath.value?.length && typeof titleText === 'string' && titleText
          ? (
              <div class={`${prefixCls}-inline-collapsed-noicon`}>{titleText.charAt(0)}</div>
            )
          : (<span class={`${prefixCls}-title-content`}>{title}</span>)
      }
      else {
        // inline-collapsed.md demo 依赖 span 来隐藏文字,有 icon 属性，则内部包裹一个 span
        // ref: https://github.com/ant-design/ant-design/pull/23456
        const titleIsSpan = isVNode(title) && title.type === 'span'
        titleNode = (
          <>
            {
              createVNode(icon, {
                class: clsx(`${prefixCls}-item-icon`, classes?.itemIcon),
                style: styles.itemIcon,
              })
            }
            {titleIsSpan ? title : <span class={`${prefixCls}-title-content`}>{title}</span>}
          </>
        )
      }
      return (
        <VcSubMenu
          {...pureAttrs(attrs)}
          {...omit(rawProps, ['icon'])}
          onClick={handleClick}
          onMouseEnter={handleMouseEnter}
          onMouseLeave={handleMouseLeave}
          onTitleClick={handleTitleClick}
          onTitleMouseEnter={handleTitleMouseEnter}
          onTitleMouseLeave={handleTitleMouseLeave}
          title={titleNode}
          classes={{
            list: classes?.subMenu?.list,
            listTitle: classes?.subMenu?.itemTitle,
          }}
          styles={{
            list: styles?.subMenu?.list,
            listTitle: styles?.subMenu?.itemTitle,
          }}
          popupClassName={
            clsx(prefixCls, popupClassName, classes?.popup?.root, `${prefixCls}-${customTheme || contextTheme}`)
          }
          popupStyle={{
            zIndex: zIndex.value,
            ...rawProps?.popupStyle,
            ...styles?.popup?.root,
          }}
        >
          {slots?.default?.()}
        </VcSubMenu>
      )
    }
  },
  {
    name: 'ASubMenu',
    inheritAttrs: false,
  },
)

export default SubMenu
