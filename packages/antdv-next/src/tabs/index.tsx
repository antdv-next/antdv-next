import type { GetIndicatorSize, MoreProps, TabsProps as VcTabsProps, Tab as VcTabType } from '@v-c/tabs'
import type { App, CSSProperties, PublicProps, SlotsType } from 'vue'
import type { SemanticClassNamesType, SemanticStylesType } from '../_util/hooks'
import type { EmitsMap, VueNode } from '../_util/type.ts'
import type { ComponentBaseProps } from '../config-provider/context.ts'
import type { SizeType } from '../config-provider/SizeContext.tsx'
import { CloseOutlined, EllipsisOutlined, PlusOutlined } from '@antdv-next/icons'
import VcTabs from '@v-c/tabs'
import { clsx } from '@v-c/util'
import { omit } from 'es-toolkit'
import { computed, defineComponent, shallowRef, toRaw, toRef } from 'vue'
import { getAttrStyleAndClass, useMergeSemantic, useSemanticRootStyle, useToArr, useToProps } from '../_util/hooks'
import { useTrackedSlots } from '../_util/hooks/useTrackedSlots'
import { getSlotPropsFnRun, toPropsRefs } from '../_util/tools.ts'
import { devUseWarning, isDev } from '../_util/warning.ts'
import { useComponentBaseConfig } from '../config-provider/context.ts'
import useCSSVarCls from '../config-provider/hooks/useCSSVarCls.ts'
import { useSize } from '../config-provider/hooks/useSize.ts'
import useAnimateConfig from './hooks/useAnimateConfig'
import useLegacyItems from './hooks/useLegacyItems'
import useStyle from './style'
import TabPane from './TabPane'

export type TabsType = 'line' | 'card' | 'editable-card'

export type TabPosition = 'top' | 'right' | 'bottom' | 'left'

export type TabPlacement = 'top' | 'end' | 'bottom' | 'start'

export type TabsSemanticName = keyof TabsSemanticClassNames & keyof TabsSemanticStyles

export interface TabsSemanticClassNames {
  root?: string
  item?: string
  indicator?: string
  body?: string
  content?: string
  header?: string
  remove?: string
}

export interface TabsSemanticStyles {
  root?: CSSProperties
  item?: CSSProperties
  indicator?: CSSProperties
  body?: CSSProperties
  content?: CSSProperties
  header?: CSSProperties
  remove?: CSSProperties
}

export type TabsClassNamesType = SemanticClassNamesType<
  TabsProps,
  TabsSemanticClassNames,
  {
    popup?: { root?: string }
  }
>

export type TabsStylesType = SemanticStylesType<
  TabsProps,
  TabsSemanticStyles,
  {
    popup?: { root?: CSSProperties }
  }
>

export interface CompatibilityProps {
  /** @deprecated Please use `destroyOnHidden` instead */
  destroyInactiveTabPane?: boolean
}

export interface Tab extends Omit<VcTabType, 'children' | 'className'> {
  content?: VueNode
  class?: string
}

export type TabItem = Tab & Record<string, any>

export interface TabsRef {
  nativeElement: any
}
export interface BaseTabsProps<Item extends Tab = TabItem> extends ComponentBaseProps {
  type?: TabsType
  size?: SizeType
  hideAdd?: boolean
  centered?: boolean
  classes?: TabsClassNamesType
  styles?: TabsStylesType
  /** @deprecated please use `tabPlacement` instead */
  tabPosition?: TabPosition
  tabPlacement?: TabPlacement
  /** Scroll alignment of the active tab when switching. `auto` keeps the legacy edge-aligned behavior. */
  scrollPosition?: VcTabsProps['scrollPosition']
  /** @deprecated Please use `indicator={{ size: ... }}` instead */
  indicatorSize?: GetIndicatorSize
  items?: Item[]
}

export type TabsEmits = EmitsMap<{
  'edit': (e: MouseEvent | KeyboardEvent | string, action: 'add' | 'remove') => void
  'change': NonNullable<VcTabsProps['onChange']>
  'tabClick': NonNullable<VcTabsProps['onTabClick']>
  'tabScroll': NonNullable<VcTabsProps['onTabScroll']>
  'update:activeKey': (activeKey: string) => void
}>
export interface TabsEmitsProps {
  onEdit?: TabsEmits['edit']
  onChange?: TabsEmits['change']
  onTabClick?: TabsEmits['tabClick']
  onTabScroll?: TabsEmits['tabScroll']
  'onUpdate:activeKey'?: TabsEmits['update:activeKey']
}

export interface TabsProps<Item extends Tab = TabItem> extends BaseTabsProps<Item>, CompatibilityProps, Omit<
  VcTabsProps,
  | 'editable'
  | 'items'
  | 'classNames'
  | 'className'
  | 'popupClassName'
  | 'styles'
  | 'style'
  | 'onChange'
  | 'onTabScroll'
  | 'onTabClick'
  | 'renderTabBar'
>,
  /* @vue-ignore */
  TabsEmitsProps {
  addIcon?: VueNode
  moreIcon?: VueNode
  more?: MoreProps
  removeIcon?: VueNode
  styles?: TabsStylesType
  classes?: TabsClassNamesType
  /** @deprecated Please use `classes.popup` instead */
  popupClassName?: string
  renderTabBar?: (args: { props: any, TabNavListComponent: any }) => any
}

export interface TabsSlots<Item extends Tab = TabItem> {
  default: () => any
  addIcon: () => any
  moreIcon: () => any
  removeIcon: () => any
  labelRender: (args: { item: Item, index: number }) => any
  contentRender: (args: { item: Item, index: number }) => any
  renderTabBar?: (args: { props: any, TabNavListComponent: any }) => any
  rightExtra?: () => any
  leftExtra?: () => any
}

const InternalTabs = defineComponent<
  TabsProps,
  TabsEmits,
  string,
  SlotsType<TabsSlots>
>(
  (props, { attrs, slots, emit, expose }) => {
    const trackedSlots = useTrackedSlots(slots)
    const {
      classes,
      styles,
      type,
      size: customSize,
      tabPlacement: tabPlacementProp,
      tabPosition,
      hideAdd,
      centered,
      indicatorSize,
    } = toPropsRefs(
      props,
      'classes',
      'styles',
      'type',
      'size',
      'tabPlacement',
      'tabPosition',
      'hideAdd',
      'centered',
      'indicatorSize',
    )
    const more = toRef(props, 'more')
    const popupClassName = toRef(props, 'popupClassName')
    const indicator = toRef(props, 'indicator')

    const {
      prefixCls,
      direction,
      class: contextClassName,
      style: contextStyle,
      classes: contextClassNames,
      styles: contextStyles,
      getPopupContainer,
      getPrefixCls,
      scrollPosition: contextScrollPosition,
      indicator: contextIndicator,
      indicatorSize: contextIndicatorSize,
      moreIcon: contextMoreIcon,
      addIcon: contextAddIcon,
      removeIcon: contextRemoveIcon,
      more: contextMore,
    } = useComponentBaseConfig('tabs', props, [
      'scrollPosition',
      'indicator',
      'indicatorSize',
      'moreIcon',
      'addIcon',
      'removeIcon',
      'more',
    ])

    const size = useSize(customSize)
    const mergedScrollPosition = computed(() => props.scrollPosition ?? contextScrollPosition.value)

    const mergedPlacement = computed<TabPosition | undefined>(() => {
      const placement = tabPlacementProp.value ?? tabPosition.value
      const isRTL = direction.value === 'rtl'
      switch (placement) {
        case 'start':
          return isRTL ? 'right' : 'left'
        case 'end':
          return isRTL ? 'left' : 'right'
        default:
          return placement as TabPosition | undefined
      }
    })

    const mergedItems = useLegacyItems(() => props.items, trackedSlots)
    const mergedProps = computed(() => {
      return {
        ...props,
        size: size.value,
        tabPlacement: mergedPlacement.value as TabPlacement,
        items: mergedItems.value,
      } as TabsProps
    })

    const contextStyleRoot = useSemanticRootStyle(contextStyle)
    const [mergedClassNames, mergedStyles] = useMergeSemantic<
      TabsClassNamesType,
      TabsStylesType,
      TabsProps
    >(
      useToArr(contextClassNames, classes),
      useToArr(contextStyles, contextStyleRoot as any, styles),
      useToProps(mergedProps),
      computed(() => ({
        popup: {
          _default: 'root',
        },
      })),
    )

    const mergedAnimated = computed(() => useAnimateConfig(prefixCls.value, props.animated))
    const mergedIndicator = computed(() => ({
      align: indicator.value?.align ?? contextIndicator.value?.align,
      size: indicator.value?.size ?? indicatorSize.value ?? contextIndicator.value?.size ?? contextIndicatorSize.value,
    }))

    const tabsRef = shallowRef<any>()

    expose({
      nativeElement: computed(() => (tabsRef.value as any)?.$el ?? tabsRef.value ?? null),
    })

    if (isDev) {
      const warning = devUseWarning('Tabs')
      warning.deprecated(!popupClassName.value, 'popupClassName', 'classes.popup')
      warning.deprecated(!tabPosition.value, 'tabPosition', 'tabPlacement')
      warning(
        !((attrs as any).onPrevClick || (attrs as any).onNextClick),
        'breaking',
        '`onPrevClick` and `onNextClick` has been removed. Please use `onTabScroll` instead.',
      )
      warning.deprecated(
        !(indicatorSize.value || contextIndicatorSize.value),
        'indicatorSize',
        'indicator',
      )
      warning.deprecated(
        !(
          props.destroyInactiveTabPane
          || props.items?.some(item => 'destroyInactiveTabPane' in (item as any))
        ),
        'destroyInactiveTabPane',
        'destroyOnHidden',
      )
      // warning.deprecated(!slots.default, 'Tabs.TabPane', 'items')
      if (more.value) {
        ;([
          ['visible', 'open'],
          ['onVisibleChange', 'onOpenChange'],
        ] as const).forEach(([deprecatedName, newName]) => {
          warning.deprecated(!(deprecatedName in more.value!), `more.${deprecatedName}`, `more.${newName}`)
        })
      }
    }

    const rootCls = useCSSVarCls(prefixCls)
    const [hashId, cssVarCls] = useStyle(prefixCls, rootCls)

    const onInternalChange: VcTabsProps['onChange'] = (activeKey) => {
      emit('update:activeKey', activeKey)
      emit('change', activeKey)
    }
    const onInternalTabClick: VcTabsProps['onTabClick'] = (activeKey, e) => {
      emit('tabClick', activeKey, e)
    }
    const onInternalTabScroll: VcTabsProps['onTabScroll'] = (info) => {
      emit('tabScroll', info)
    }

    return () => {
      const rawProps = toRaw(props)
      const { className: attrClassName, style: attrStyle, restAttrs } = getAttrStyleAndClass(attrs)
      const addIcon = (getSlotPropsFnRun(slots, props, 'addIcon') ?? contextAddIcon.value) || <PlusOutlined />
      const removeIcon = getSlotPropsFnRun(slots, props, 'removeIcon') ?? contextRemoveIcon.value ?? <CloseOutlined />
      const moreIcon = getSlotPropsFnRun(slots, props, 'moreIcon')
      const editableFn = () => {
        if (type.value !== 'editable-card') {
          return undefined
        }
        return {
          onEdit: (editType: 'add' | 'remove', { key, event }: { key?: string, event: MouseEvent | KeyboardEvent }) => {
            emit('edit', editType === 'add' ? event : key ?? '', editType)
          },
          removeIcon,
          addIcon,
          showAdd: hideAdd.value !== true,
        }
      }

      const mergedMoreFn = () => {
        const rootPrefixCls = getPrefixCls()
        const { visible: moreVisible, ...restMoreProps } = (more.value ?? {}) as MoreProps
        // Map deprecated `visible` to `open`. `onVisibleChange` is still invoked by `@v-c/dropdown`
        // directly, so it is passed through instead of being merged into `onOpenChange`.
        const legacyMoreProps = more.value && !('open' in more.value) && 'visible' in more.value
          ? { open: moreVisible }
          : {}
        if (!rootPrefixCls) {
          return {
            icon: moreIcon ?? contextMore.value?.icon ?? contextMoreIcon.value ?? <EllipsisOutlined />,
            ...restMoreProps,
            ...legacyMoreProps,
          }
        }
        return {
          icon: moreIcon ?? contextMore.value?.icon ?? contextMoreIcon.value ?? <EllipsisOutlined />,
          transitionName: `${rootPrefixCls}-slide-up`,
          ...restMoreProps,
          ...legacyMoreProps,
        }
      }

      const mergedMore = mergedMoreFn()

      const editable = editableFn()
      const restProps = omit(
        rawProps,
        [
          'items',
          'styles',
          'classes',
          'type',
          'size',
          'hideAdd',
          'centered',
          'addIcon',
          'removeIcon',
          'moreIcon',
          'more',
          'indicatorSize',
          'tabPlacement',
          'tabPosition',
          'rootClass',
          'popupClassName',
          'animated',
          'indicator',
          'destroyInactiveTabPane',
          'renderTabBar',
          'tabBarExtraContent',
        ],
      )
      const rootClassName = clsx(
        rawProps.rootClass,
        contextClassName.value,
        mergedClassNames.value.root,
        {
          [`${prefixCls.value}-large`]: size.value === 'large',
          [`${prefixCls.value}-small`]: size.value === 'small',
          [`${prefixCls.value}-card`]: ['card', 'editable-card'].includes(type.value ?? ''),
          [`${prefixCls.value}-editable-card`]: type.value === 'editable-card',
          [`${prefixCls.value}-centered`]: centered.value,
        },
        hashId.value,
        cssVarCls.value,
        rootCls.value,
        attrClassName,
      )

      const popupCls = clsx(
        popupClassName.value,
        hashId.value,
        cssVarCls.value,
        rootCls.value,
        mergedClassNames.value?.popup?.root,
      )

      const mergedStyle = {
        ...mergedStyles.value.root,
        ...attrStyle,
      }
      let renderTabBar: any | undefined
      if (slots.renderTabBar || rawProps.renderTabBar) {
        renderTabBar = (tabBarProps: any, TabNavListComponent: any) => {
          return getSlotPropsFnRun(slots, props, 'renderTabBar', true, { props: tabBarProps, TabNavListComponent })
        }
      }
      let tabBarExtraContent: any
      if (rawProps.tabBarExtraContent) {
        tabBarExtraContent = rawProps.tabBarExtraContent
      }
      else {
        const leftExtra = getSlotPropsFnRun(slots, {}, 'leftExtra')
        const rightExtra = getSlotPropsFnRun(slots, {}, 'rightExtra')
        if (!leftExtra && rightExtra) {
          tabBarExtraContent = rightExtra
        }
        else if (leftExtra && rightExtra) {
          tabBarExtraContent = {
            left: leftExtra,
            right: rightExtra,
          }
        }
        else if (leftExtra && !rightExtra) {
          tabBarExtraContent = {
            left: leftExtra,
          }
        }
      }
      return (
        <VcTabs
          ref={tabsRef}
          getPopupContainer={getPopupContainer}
          {...restAttrs}
          {...restProps}
          items={mergedItems.value}
          className={rootClassName}
          classNames={{
            ...mergedClassNames.value,
            popup: popupCls,
          }}
          renderTabBar={renderTabBar}
          tabBarExtraContent={tabBarExtraContent}
          // `popup` is nested as `{ root }` in antdv-next but flat in @v-c/tabs, same as `classNames` above
          styles={{ ...mergedStyles.value, popup: mergedStyles.value.popup?.root }}
          style={mergedStyle}
          editable={editable}
          more={mergedMore}
          prefixCls={prefixCls.value}
          animated={mergedAnimated.value}
          indicator={mergedIndicator.value}
          scrollPosition={mergedScrollPosition.value}
          destroyOnHidden={rawProps.destroyOnHidden ?? rawProps.destroyInactiveTabPane}
          tabPosition={mergedPlacement.value}
          // must stay after the spreads: `restProps` carries `direction: undefined`
          // (inherited VcTabs prop) which would clobber the context-derived value (#883)
          direction={rawProps.direction ?? direction.value}
          onChange={onInternalChange}
          onTabClick={onInternalTabClick}
          onTabScroll={onInternalTabScroll}
        />
      )
    }
  },
  {
    name: 'ATabs',
    inheritAttrs: false,
  },
)

type TabsInstance<Item extends Tab = TabItem> = {
  $props: TabsProps<Item> & PublicProps
  $emit: {
    (event: 'edit', e: MouseEvent | KeyboardEvent | string, action: 'add' | 'remove'): void
    (event: 'change', ...args: Parameters<TabsEmits['change']>): void
    (event: 'tabClick', ...args: Parameters<TabsEmits['tabClick']>): void
    (event: 'tabScroll', ...args: Parameters<TabsEmits['tabScroll']>): void
    (event: 'update:activeKey', activeKey: string): void
  }
  $slots: TabsSlots<Item>
} & TabsRef

export interface TabsConstructor {
  new<Item extends Tab = TabItem>(props: TabsProps<Item>): TabsInstance<Item>
  /**
   * Non-generic fallback signature. TypeScript infers from the last overload,
   * so this keeps render-function usage like `h(Tabs, props)` resolvable
   * against Vue's `Constructor<P>` overload of `h` (see #634), while the
   * generic signature above still drives template/Volar inference.
   */
  new (props: TabsProps<any>): TabsInstance<any>
  install: (app: App) => void
  TabPane: typeof TabPane
}

const Tabs = InternalTabs as unknown as TabsConstructor

Tabs.TabPane = TabPane

Tabs.install = (app: App) => {
  app.component(InternalTabs.name, Tabs)
  app.component(TabPane.name, TabPane)
}

export { TabPane }
export type { TabPaneProps } from './TabPane'
export default Tabs
