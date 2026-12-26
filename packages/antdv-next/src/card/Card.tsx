import type { CSSProperties, SlotsType } from 'vue'
import type { SemanticClassNamesType, SemanticStylesType } from '../_util/hooks'
import type { EmitsMap, VueNode } from '../_util/type'
import type { ComponentBaseProps } from '../config-provider/context'
import type { SizeType } from '../config-provider/SizeContext'
import type { Tab, TabsSlots } from '../tabs'
import { clsx } from '@v-c/util'
import { filterEmpty } from '@v-c/util/dist/props-util'
import { computed, defineComponent, isVNode, shallowRef, toRaw } from 'vue'
import { getAttrStyleAndClass, useMergeSemantic, useSemanticRootStyle, useToArr, useToProps } from '../_util/hooks'
import { isRenderable } from '../_util/is'
import { getSlotPropsFnRun, toPropsRefs } from '../_util/tools'
import { devUseWarning, isDev } from '../_util/warning'
import { useComponentBaseConfig } from '../config-provider/context'
import { useSize } from '../config-provider/hooks/useSize'
import useVariant from '../form/hooks/useVariant'
import Skeleton from '../skeleton'
import Tabs from '../tabs'
import useStyle from './style'

export type CardType = 'inner'

/**
 * Note: `default` is deprecated and will be removed in later versions, please use `medium` instead.
 */
export type CardSize = Exclude<SizeType, 'large'> | 'default'

export interface CardTabListType extends Omit<Tab, 'label'> {
  key: string
  /** @deprecated Please use `label` instead */
  tab?: VueNode
  label?: VueNode
}

export type CardSemanticName = keyof CardSemanticClassNames & keyof CardSemanticStyles

export interface CardSemanticClassNames {
  root?: string
  header?: string
  body?: string
  extra?: string
  title?: string
  actions?: string
  cover?: string
}

export interface CardSemanticStyles {
  root?: CSSProperties
  header?: CSSProperties
  body?: CSSProperties
  extra?: CSSProperties
  title?: CSSProperties
  actions?: CSSProperties
  cover?: CSSProperties
}

export type CardClassNamesType = SemanticClassNamesType<CardProps, CardSemanticClassNames>

export type CardStylesType = SemanticStylesType<CardProps, CardSemanticStyles>

export interface CardProps extends ComponentBaseProps,
  /* @vue-ignore */
  CardEmitsProps {
  title?: VueNode
  extra?: VueNode
  /** @deprecated Please use `variant` instead */
  bordered?: boolean
  /** @deprecated Please use `styles.header` instead */
  headStyle?: CSSProperties
  /** @deprecated Please use `styles.body` instead */
  bodyStyle?: CSSProperties
  loading?: boolean
  hoverable?: boolean
  id?: string
  size?: CardSize
  type?: CardType
  cover?: VueNode
  actions?: VueNode[]
  tabList?: CardTabListType[]
  tabBarExtraContent?: VueNode | { [key: string]: VueNode }
  // onTabChange?: (key: string) => void
  activeTabKey?: string
  defaultActiveTabKey?: string
  tabProps?: Record<string, any>
  classes?: CardClassNamesType
  styles?: CardStylesType
  variant?: 'borderless' | 'outlined'
}

export type CardEmits = EmitsMap<{
  'tabChange': (key: string) => void
  'update:activeTabKey': (key: string) => void
}>
export interface CardEmitsProps {
  onTabChange?: CardEmits['tabChange']
  'onUpdate:activeTabKey'?: CardEmits['update:activeTabKey']
}

export interface CardSlots {
  default?: () => any
  title?: () => any
  extra?: () => any
  cover?: () => any
  actions?: () => any
  tabContentRender?: TabsSlots['contentRender']
  tabLabelRender?: TabsSlots['labelRender']
  tabBarExtraContent?: () => any
}

export interface CardRef {
  nativeElement: HTMLDivElement
}

const ActionNode = defineComponent<{
  actionClasses: string
  actions: any[]
  actionStyle?: CSSProperties
}>(
  (props) => {
    return () => {
      const rawProps = toRaw(props)
      const { actionClasses, actions = [], actionStyle } = rawProps
      return (
        <ul class={actionClasses} style={actionStyle}>
          {actions.map((action, index) => {
            // Move this out since eslint not allow index key
            // And eslint-disable makes conflict with rollup
            // ref https://github.com/ant-design/ant-design/issues/46022
            const key = `action-${index}`
            return (
              <li style={{ width: `${100 / actions.length}%` }} key={key}>
                <span>{action}</span>
              </li>
            )
          })}
        </ul>
      )
    }
  },
)

const Card = defineComponent<
  CardProps,
  CardEmits,
  string,
  SlotsType<CardSlots>
>(
  (props, { slots, emit, attrs, expose }) => {
    const {
      prefixCls,
      direction,
      class: contextClassName,
      style: contextStyle,
      classes: contextClassNames,
      styles: contextStyles,
    } = useComponentBaseConfig('card', props)
    const {
      styles,
      classes,
      size: customizeSize,
      variant: customVariant,
      bordered,
    } = toPropsRefs(props, 'bordered', 'variant', 'classes', 'styles', 'size')
    const [variant] = useVariant('card', customVariant, bordered)

    const mergedSize = useSize(customizeSize)

    // =========== Merged Props for Semantic ==========
    const mergedProps = computed(() => {
      return {
        ...props,
        size: mergedSize.value,
        variant: variant.value,
      } as CardProps
    })

    const contextStyleRoot = useSemanticRootStyle(contextStyle)
    const [mergedClassNames, mergedStyles] = useMergeSemantic<
      CardClassNamesType,
      CardStylesType,
      CardProps
    >(useToArr(contextClassNames, classes), useToArr(contextStyles, contextStyleRoot as any, styles), useToProps(mergedProps))

    // =================Warning===================
    if (isDev) {
      const warning = devUseWarning('Card')
      warning.deprecated(props.size !== 'default', 'size="default"', 'size="medium"')
      ;[
        ['headStyle', 'styles.header'],
        ['bodyStyle', 'styles.body'],
        ['bordered', 'variant'],
      ].forEach(([deprecatedName, newName]) => {
        warning.deprecated(!((props as any)[deprecatedName!] !== undefined), deprecatedName!, newName!)
      })
    }

    const onTabChange = (key: string) => {
      emit('tabChange', key)
      emit('update:activeTabKey', key)
    }

    const [hashId, cssVarCls] = useStyle(prefixCls)

    const nativeElementRef = shallowRef<HTMLDivElement>()
    expose({
      nativeElement: nativeElementRef,
    })

    return () => {
      const rawProps = toRaw(props)
      const {
        activeTabKey,
        tabProps,
        defaultActiveTabKey,
        tabList,
        headStyle,
        bodyStyle,
        loading,
        rootClass,
        hoverable,
        type,
      } = rawProps
      const { style, className, restAttrs } = getAttrStyleAndClass(attrs)
      const children = filterEmpty(slots?.default?.() ?? [])
      const title = getSlotPropsFnRun(slots, props, 'title')
      const extra = getSlotPropsFnRun(slots, props, 'extra')
      let actions = getSlotPropsFnRun(slots, props, 'actions')
      if (actions) {
        actions = filterEmpty(Array.isArray(actions) ? actions : [actions])
      }
      const cover = getSlotPropsFnRun(slots, props, 'cover')

      const isContainGrid = children.some(child => isVNode(child) && (child.type as any)?.name === 'ACardGrid')

      const loadingBlock = (
        <Skeleton loading active paragraph={{ rows: 4 }} title={false}>
          {children}
        </Skeleton>
      )
      const hasActiveTabKey = activeTabKey !== undefined
      const extraProps = {
        ...tabProps,
        [hasActiveTabKey ? 'activeKey' : 'defaultActiveKey']: hasActiveTabKey
          ? activeTabKey
          : defaultActiveTabKey ?? tabProps?.defaultActiveKey,
        // Only a missing slot and an `undefined` prop fall back to `tabProps`
        tabBarExtraContent: slots.tabBarExtraContent || rawProps.tabBarExtraContent !== undefined
          ? getSlotPropsFnRun(slots, props, 'tabBarExtraContent')
          : tabProps?.tabBarExtraContent,
      }

      let head: any

      const tabSize = mergedSize.value === 'small' ? mergedSize.value : 'large'

      const tabsSlots: Record<string, any> = {
        contentRender: slots?.tabContentRender,
        labelRender: slots?.tabLabelRender,
      }
      const tabs = tabList
        ? (
            <Tabs
              size={tabSize}
              {...extraProps}
              class={`${prefixCls.value}-head-tabs`}
              {
                ... {
                  'onUpdate:activeKey': (key: string) => {
                    onTabChange(key)
                  },
                }
              }
              items={tabList.map(({ tab, ...item }) => {
                return { label: tab, ...item }
              })}
              v-slots={tabsSlots}
            />
          )
        : null
      if (isRenderable(title) || isRenderable(extra) || tabs) {
        const headClasses = clsx(`${prefixCls.value}-head`, mergedClassNames.value.header)
        const titleClasses = clsx(`${prefixCls.value}-head-title`, mergedClassNames.value.title)
        const extraClasses = clsx(`${prefixCls.value}-extra`, mergedClassNames.value.extra)
        const mergedHeadStyle: CSSProperties = {
          ...headStyle,
          ...mergedStyles.value.header,
        }
        head = (
          <div class={headClasses} style={mergedHeadStyle}>
            <div class={`${prefixCls.value}-head-wrapper`}>
              {isRenderable(title) && (
                <div class={titleClasses} style={mergedStyles.value.title}>
                  {title}
                </div>
              )}
              {isRenderable(extra) && (
                <div class={extraClasses} style={mergedStyles.value.extra}>
                  {extra}
                </div>
              )}
            </div>
            {tabs}
          </div>
        )
      }
      const coverClasses = clsx(`${prefixCls.value}-cover`, mergedClassNames.value.cover)

      const coverDom = isRenderable(cover)
        ? (
            <div class={coverClasses} style={mergedStyles.value.cover}>{cover}</div>
          )
        : null

      const bodyClasses = clsx(`${prefixCls.value}-body`, mergedClassNames.value.body)

      const mergedBodyStyle = {
        ...bodyStyle,
        ...mergedStyles.value.body,
      }

      const body = loading || children.length
        ? (
            <div class={bodyClasses} style={mergedBodyStyle}>
              {loading ? loadingBlock : children}
            </div>
          )
        : null

      const actionClasses = clsx(`${prefixCls.value}-actions`, mergedClassNames.value.actions)
      // 需要处理一下actions

      const actionDom = actions?.length
        ? (
            <ActionNode actionClasses={actionClasses} actionStyle={mergedStyles.value.actions} actions={actions} />
          )
        : null

      const divProps = {
        ...restAttrs,
        id: rawProps.id,
      }

      const classString = clsx(
        prefixCls.value,
        contextClassName.value,
        {
          [`${prefixCls.value}-loading`]: loading,
          [`${prefixCls.value}-bordered`]: variant.value !== 'borderless',
          [`${prefixCls.value}-hoverable`]: hoverable,
          [`${prefixCls.value}-contain-grid`]: isContainGrid,
          [`${prefixCls.value}-contain-tabs`]: tabList?.length,
          [`${prefixCls.value}-small`]: mergedSize.value === 'small',
          [`${prefixCls.value}-type-${type}`]: !!type,
          [`${prefixCls.value}-rtl`]: direction.value === 'rtl',
        },
        className,
        rootClass,
        hashId.value,
        cssVarCls.value,
        mergedClassNames.value.root,
      )

      const mergedStyle: CSSProperties = {
        ...mergedStyles.value.root,
        ...style,
      }

      return (
        <div {...divProps} ref={nativeElementRef} class={classString} style={mergedStyle}>
          {head}
          {coverDom}
          {body}
          {actionDom}
        </div>
      )
    }
  },
  {
    inheritAttrs: false,
    name: 'ACard',
  },
)

export default Card
