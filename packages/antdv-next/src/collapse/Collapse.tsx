import type { ItemType } from '@v-c/collapse'
import type { App, CSSProperties, SlotsType } from 'vue'
import type { SemanticClassNamesType, SemanticStylesType } from '../_util/hooks'
import type { EmitsMap, VueNode } from '../_util/type.ts'
import type { SizeType } from '../config-provider/SizeContext.tsx'
import type { CollapsibleType } from './CollapsePanel.tsx'
import { RightOutlined } from '@antdv-next/icons'
import VcCollapse from '@v-c/collapse'
import { classNames } from '@v-c/util'
import { omit } from 'es-toolkit'
import { computed, defineComponent, toRaw } from 'vue'
import {
  useMergeSemantic,
  useSemanticRootStyle,
  useToArr,
  useToProps,
} from '../_util/hooks'
import { useTrackedSlots } from '../_util/hooks/useTrackedSlots'
import initCollapseMotion from '../_util/motion.ts'
import { toPropsRefs } from '../_util/tools.ts'
import { resolveSlotsNode } from '../_util/vnode'
import { checkRenderNode, cloneElement, getVNode } from '../_util/vueNode.ts'
import { useComponentBaseConfig } from '../config-provider/context.ts'
import { useSize } from '../config-provider/hooks/useSize.ts'
import useLocale from '../locale/useLocale'
import CollapsePanel, { COLLAPSE_PANEL_MARK } from './CollapsePanel.tsx'
import useStyle from './style'

export type ExpandIconPlacement = 'start' | 'end'

export type CollapseSemanticName = keyof CollapseSemanticClassNames & keyof CollapseSemanticStyles

export interface CollapseSemanticClassNames {
  root?: string
  header?: string
  title?: string
  body?: string
  icon?: string
}

export interface CollapseSemanticStyles {
  root?: CSSProperties
  header?: CSSProperties
  title?: CSSProperties
  body?: CSSProperties
  icon?: CSSProperties
}

export type CollapseClassNamesType = SemanticClassNamesType<
  CollapseProps,
  CollapseSemanticClassNames
>

export type CollapseStylesType = SemanticStylesType<CollapseProps, CollapseSemanticStyles>

export type CollapseItemType = Omit<ItemType, 'children' | 'classNames'> & {
  content?: ItemType['children']
  classes?: ItemType['classNames']
}
export interface CollapseProps extends
  /* @vue-ignore */
  CollapseEmitsProps {
  activeKey?: Array<string | number> | string | number
  defaultActiveKey?: Array<string | number> | string | number
  /** 手风琴效果 */
  accordion?: boolean
  destroyOnHidden?: boolean
  rootClass?: string
  bordered?: boolean
  prefixCls?: string
  expandIcon?: (panelProps: PanelProps) => any
  expandIconPlacement?: ExpandIconPlacement
  ghost?: boolean
  size?: SizeType
  collapsible?: CollapsibleType
  labelRender?: (params: { item: CollapseItemType, index: number }) => any
  contentRender?: (params: { item: CollapseItemType, index: number }) => any
  classes?: CollapseClassNamesType
  styles?: CollapseStylesType
  items?: CollapseItemType[]
}

export type CollapseEmits = EmitsMap<{
  'update:activeKey': (key: string[]) => void
  change: (key: string[]) => void
}>
export interface CollapseEmitsProps {
  'onUpdate:activeKey'?: CollapseEmits['update:activeKey']
  onChange?: CollapseEmits['change']
}

interface PanelProps {
  isActive?: boolean
  header?: VueNode
  className?: string
  style?: CSSProperties
  showArrow?: boolean
  forceRender?: boolean
  extra?: VueNode
  collapsible?: CollapsibleType
}

interface CollapseSlots {
  default?: () => any
  expandIcon: (panelProps: PanelProps) => any
  labelRender: (params: { item: CollapseItemType, index: number }) => any
  contentRender: (params: { item: CollapseItemType, index: number }) => any
}

const defaults = {
  expandIconPlacement: 'start',
  bordered: true,
} as any
const Collapse = defineComponent<
  CollapseProps,
  CollapseEmits,
  string,
  SlotsType<CollapseSlots>
>(
  (props = defaults, { attrs, emit, slots }) => {
    const trackedSlots = useTrackedSlots(slots)
    const {
      class: contextClassName,
      style: contextStyle,
      classes: contextClassNames,
      styles: contextStyles,
      direction,
      prefixCls,
      getPrefixCls,
      expandIcon,
    } = useComponentBaseConfig('collapse', props, ['expandIcon'])
    const { styles, classes } = toPropsRefs(props, 'styles', 'classes')
    const mergedSize = useSize<SizeType>(ctxSize => props?.size ?? ctxSize ?? 'middle')
    const [textLocale] = useLocale('Text')
    const rootPrefixCls = getPrefixCls()
    const [hashId, cssVarCls] = useStyle(prefixCls)
    const mergedPlacement = computed(() => props.expandIconPlacement ?? 'start')
    // =========== Merged Props for Semantic ===========
    const mergedProps = computed<CollapseProps>(() => ({
      ...props,
      size: mergedSize.value,
      bordered: props.bordered ?? true,
      expandIconPlacement: mergedPlacement.value,
    }))
    const contextStyleRoot = useSemanticRootStyle(contextStyle)
    const [mergedClassNames, mergedStyles] = useMergeSemantic<
      CollapseClassNamesType,
      CollapseStylesType,
      CollapseProps
    >(
      useToArr(contextClassNames, classes),
      useToArr(contextStyles, contextStyleRoot as any, styles),
      useToProps(mergedProps),
    )

    const renderExpandIcon = (panelProps: PanelProps = {}) => {
      const mergedExpandIcon = slots?.expandIcon ?? props?.expandIcon ?? expandIcon.value
      const iconIsInteractive
        = panelProps.collapsible === 'header' || panelProps.collapsible === 'icon'
      const icon = typeof mergedExpandIcon === 'function'
        ? mergedExpandIcon?.(panelProps)
        : (
            <RightOutlined
              rotate={panelProps.isActive ? (direction.value === 'rtl' ? -90 : 90) : undefined}
              {...(iconIsInteractive
                ? { 'aria-label': panelProps.isActive ? textLocale.value?.collapse : textLocale.value?.expand }
                : { 'aria-hidden': 'true' })}
            />
          )
      return cloneElement(icon, () => {
        return {
          class: classNames(
            icon.props?.class,
            `${prefixCls.value}-arrow`,
          ),
        }
      })
    }
    const openMotion = computed(() => {
      return {
        ...initCollapseMotion(rootPrefixCls),
        appear: false,
      }
    })
    const sourceItems = computed<CollapseItemType[]>(() => {
      if (props.items) {
        return props.items
      }

      return resolveSlotsNode<Record<string, any>>(trackedSlots, 'default', undefined, COLLAPSE_PANEL_MARK).map((item) => {
        return {
          ...item,
          label: item.header ?? item.label,
          content: item.content ?? item.children,
        }
      })
    })
    return () => {
      const rawProps = toRaw(props)
      const { bordered, ghost, rootClass, destroyOnHidden } = rawProps
      const collapseClassName = classNames(
        `${prefixCls.value}-icon-placement-${mergedPlacement.value}`,
        {
          [`${prefixCls.value}-borderless`]: !bordered,
          [`${prefixCls.value}-rtl`]: direction.value === 'rtl',
          [`${prefixCls.value}-ghost`]: !!ghost,
          [`${prefixCls.value}-${mergedSize.value}`]: mergedSize.value !== 'middle',
        },
        contextClassName.value,
        (attrs as any).class,
        rootClass,
        hashId.value,
        cssVarCls.value,
        mergedClassNames.value.root,
      )
      const labelRender = slots?.labelRender ?? rawProps?.labelRender
      const contentRender = slots?.contentRender ?? rawProps?.contentRender
      const items = sourceItems.value.map((item, index) => {
        const { classes: itemClasses, content: itemContent, ...restItem } = item
        // VcCollapse renders label, children and extra as they are, so run render functions first
        const { label: itemLabel, children: itemChildren, extra: itemExtra } = restItem as { label?: VueNode, children?: VueNode, extra?: VueNode }
        const _item: ItemType = {
          ...restItem,
          label: getVNode(itemLabel) as ItemType['label'],
          children: getVNode(itemChildren) as ItemType['children'],
          extra: getVNode(itemExtra) as ItemType['extra'],
          classNames: itemClasses,
        }
        const label = checkRenderNode(labelRender ? labelRender?.({ item, index }) : _item.label)
        const children = checkRenderNode(contentRender ? contentRender?.({ item, index }) : getVNode(itemContent as VueNode))
        if (label) {
          _item.label = label
        }
        if (children) {
          _item.children = children
        }
        return _item
      })
      return (
        <VcCollapse
          openMotion={openMotion.value}
          {...omit(attrs, ['class', 'style'])}
          {...omit(rawProps, ['rootClass', 'items', 'expandIconPlacement', 'classes', 'styles']) as any}
          class={collapseClassName}
          prefixCls={prefixCls.value}
          style={[mergedStyles.value.root, (attrs as any).style]}
          expandIcon={renderExpandIcon}
          classNames={mergedClassNames.value}
          styles={mergedStyles.value}
          onChange={(key) => {
            emit('update:activeKey', key as string[])
            emit('change', key as string[])
          }}
          destroyOnHidden={destroyOnHidden}
          items={items}
        />
      )
    }
  },
  {
    name: 'ACollapse',
    inheritAttrs: false,
  },
)

;(Collapse as any).install = (app: App) => {
  app.component(Collapse.name, Collapse)
  app.component(CollapsePanel.name, CollapsePanel)
}
export default Collapse
