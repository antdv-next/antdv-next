import type { Key } from '@v-c/util/dist/type'
import type { App, CSSProperties, SlotsType } from 'vue'
import type { SemanticClassNamesType, SemanticStylesType } from '../_util/hooks'
import type { Breakpoint } from '../_util/responsiveObserver.ts'
import type { EmptyEmit, VueNode } from '../_util/type.ts'
import type { ComponentBaseProps } from '../config-provider/context.ts'
import type { SizeType } from '../config-provider/SizeContext.tsx'
import type { DescriptionsItemProps } from './Item.tsx'
import { classNames } from '@v-c/util'
import { omit } from 'es-toolkit'
import { computed, defineComponent, shallowRef, toRaw } from 'vue'
import {

  useMergeSemantic,
  useSemanticRootStyle,
  useToArr,
  useToProps,
} from '../_util/hooks'
import { useTrackedSlots } from '../_util/hooks/useTrackedSlots'
import { isRenderable } from '../_util/is.ts'
import { matchScreen } from '../_util/responsiveObserver.ts'
import { getSlotPropsFnRun, toPropsRefs } from '../_util/tools.ts'
import { resolveSlotsNode } from '../_util/vnode'
import { devUseWarning, isDev } from '../_util/warning'
import { useComponentBaseConfig } from '../config-provider/context.ts'
import { useSize } from '../config-provider/hooks/useSize.ts'
import { useBreakpoint } from '../grid'
import DEFAULT_COLUMN_MAP from './constant.ts'
import { useDescriptionsProvider } from './DescriptionsContext.ts'
import useItems from './hooks/useItems.ts'
import useRow from './hooks/useRow.ts'
import DescriptionsItem, { DESCRIPTIONS_ITEM_MARK } from './Item.tsx'
import Row from './Row.tsx'
import useStyle from './style'

export type DescriptionsSemanticName = keyof DescriptionsSemanticClassNames
  & keyof DescriptionsSemanticStyles

export interface DescriptionsSemanticClassNames {
  root?: string
  header?: string
  title?: string
  extra?: string
  label?: string
  content?: string
}

export interface DescriptionsSemanticStyles {
  root?: CSSProperties
  header?: CSSProperties
  title?: CSSProperties
  extra?: CSSProperties
  label?: CSSProperties
  content?: CSSProperties
}

export type DescriptionsClassNamesType = SemanticClassNamesType<
  DescriptionsProps,
  DescriptionsSemanticClassNames
>

export type DescriptionsStylesType = SemanticStylesType<
  DescriptionsProps,
  DescriptionsSemanticStyles
>
export interface InternalDescriptionsItemType extends Omit<DescriptionsItemProps, 'span'> {
  key?: Key
  filled?: boolean
  span?: number
  /**
   * @internal 记录当前项的索引，用于渲染时的辅助计算
   */
  _$index?: number
}

export interface DescriptionsItemType extends Omit<DescriptionsItemProps, 'prefixCls'> {
  key?: Key
}

export type RenderDescriptionsItem = (params: { item: InternalDescriptionsItemType, index: number, value: any }) => any

export interface DescriptionsProps extends ComponentBaseProps {
  bordered?: boolean
  size?: SizeType | 'default'
  title?: VueNode
  extra?: VueNode
  labelRender?: RenderDescriptionsItem
  contentRender?: RenderDescriptionsItem
  column?: number | Partial<Record<Breakpoint, number>>
  layout?: 'horizontal' | 'vertical'
  colon?: boolean
  styles?: DescriptionsStylesType
  classes?: DescriptionsClassNamesType
  items?: DescriptionsItemType[]
  id?: string
}

export interface DescriptionsRef {
  nativeElement: HTMLDivElement
}

const defaults = {
  colon: true,
} as any

export interface DescriptionsSlots {
  default?: () => any
  title?: () => any
  extra?: () => any
  labelRender?: RenderDescriptionsItem
  contentRender?: RenderDescriptionsItem
}

const Descriptions = defineComponent<
  DescriptionsProps,
  EmptyEmit,
  string,
  SlotsType<DescriptionsSlots>
>(
  (props = defaults, { slots, attrs, expose }) => {
    const trackedSlots = useTrackedSlots(slots)
    const {
      class: contextClassName,
      style: contextStyle,
      classes: contextClassNames,
      styles: contextStyles,
      prefixCls,
      direction,
    } = useComponentBaseConfig('descriptions', props)
    const { classes, styles } = toPropsRefs(props, 'classes', 'styles')
    const screens = useBreakpoint()
    const items = computed<DescriptionsItemType[]>(() => {
      if (props.items) {
        return props.items
      }
      return resolveSlotsNode<Record<string, any>>(trackedSlots, 'default', undefined, DESCRIPTIONS_ITEM_MARK).map((item) => {
        return {
          ...item,
          content: item.content ?? item.children,
        }
      })
    })
    const customizeSize = computed(() => props.size)
    // Column count
    // Mobile-first cascade: try the user-supplied map first (so a lower
    // breakpoint like `md` stays "active" on a larger `lg` viewport). Only
    // fall back to DEFAULT_COLUMN_MAP when no user-supplied breakpoint
    // matches at all. Merging user + default upfront would let default's
    // wider breakpoint override the user's narrower one.
    const mergedColumn = computed(() => {
      if (typeof props.column === 'number') {
        return props.column
      }
      return (
        matchScreen(screens.value!, props.column as Partial<Record<Breakpoint, number>> | undefined)
        ?? matchScreen(screens.value!, DEFAULT_COLUMN_MAP)
        ?? 3
      )
    })
    // Items with responsive
    const mergedItems = useItems(screens as any, items)

    const mergedSize = useSize(customizeSize)
    const rows = useRow(mergedColumn, mergedItems)
    const [hashId, cssVarCls] = useStyle(prefixCls)
    // =========== Merged Props for Semantic ==========
    const mergedProps = computed(() => {
      return {
        ...props,
        column: mergedColumn.value,
        items: mergedItems.value,
        size: mergedSize.value,
      }
    })
    const contextStyleRoot = useSemanticRootStyle(contextStyle)
    const [mergedClassNames, mergedStyles] = useMergeSemantic<
      DescriptionsClassNamesType,
      DescriptionsStylesType,
      DescriptionsProps
    >(
      useToArr(contextClassNames, classes as any),
      useToArr(contextStyles, contextStyleRoot as any, styles),
      useToProps(mergedProps),
    )

    if (isDev) {
      const warning = devUseWarning('Descriptions')
      warning.deprecated(props.size !== 'default', 'size="default"', 'size="large"')
    }

    // ======================== Render ========================
    const contextValue = computed(() => {
      return {
        styles: {
          content: mergedStyles.value?.content,
          label: mergedStyles.value.label,
        },
        classes: {
          content: mergedClassNames.value.content,
          label: mergedClassNames.value.label,
        },
      }
    })
    useDescriptionsProvider(contextValue)

    const nativeElementRef = shallowRef<HTMLDivElement>()
    expose({
      nativeElement: nativeElementRef,
    })

    return () => {
      const rawProps = toRaw(props)
      const { bordered, rootClass, colon, layout } = rawProps
      const title = getSlotPropsFnRun(slots, props, 'title')
      const extra = getSlotPropsFnRun(slots, props, 'extra')
      const hasTitle = isRenderable(title)
      const hasExtra = isRenderable(extra)
      const labelRender = slots?.labelRender ?? rawProps?.labelRender
      const contentRender = slots?.contentRender ?? rawProps?.contentRender
      return (
        <div
          ref={nativeElementRef}
          class={classNames(
            prefixCls.value,
            contextClassName.value,
            mergedClassNames.value.root,
            {
              [`${prefixCls.value}-medium`]: mergedSize.value === 'medium' || mergedSize.value === 'middle',
              [`${prefixCls.value}-small`]: mergedSize.value === 'small',
              [`${prefixCls.value}-bordered`]: !!bordered,
              [`${prefixCls.value}-rtl`]: direction.value === 'rtl',
            },
            (attrs as any).class,
            rootClass,
            hashId.value,
            cssVarCls.value,
          )}
          id={rawProps.id}
          style={[mergedStyles.value.root, (attrs as any).style]}
          {...omit(attrs, ['class', 'style'])}
        >
          {(hasTitle || hasExtra) && (
            <div
              class={classNames(
                `${prefixCls.value}-header`,
                mergedClassNames.value?.header,
              )}
              style={mergedStyles.value.header}
            >
              {hasTitle && (
                <div
                  class={classNames(
                    `${prefixCls.value}-title`,
                    mergedClassNames.value.title,
                  )}
                  style={mergedStyles.value.title}
                >
                  {title}
                </div>
              )}
              {hasExtra && (
                <div
                  class={classNames(
                    `${prefixCls.value}-extra`,
                    mergedClassNames.value.extra,
                  )}
                  style={mergedStyles.value.extra}
                >
                  {extra}
                </div>
              )}
            </div>
          )}

          <div class={`${prefixCls.value}-view`}>
            <table>
              <tbody>
                {rows.value.map(
                  (row, index) => (
                    <Row
                      key={index}
                      index={index}
                      labelRender={labelRender}
                      contentRender={contentRender}
                      colon={!!colon}
                      prefixCls={prefixCls.value}
                      vertical={layout === 'vertical'}
                      bordered={bordered}
                      row={row}
                    />
                  ),
                )}
              </tbody>
            </table>
          </div>
        </div>
      )
    }
  },
  {
    name: 'ADescriptions',
    inheritAttrs: false,
  },
)
;(Descriptions as any).install = (app: App) => {
  app.component(Descriptions.name, Descriptions)
  app.component(DescriptionsItem.name, DescriptionsItem)
}

;(Descriptions as any).Item = DescriptionsItem

export {
  DescriptionsItem,
}
export type {
  DescriptionsItemProps,
  DescriptionsItemSlots,
} from './Item.tsx'
export default Descriptions
