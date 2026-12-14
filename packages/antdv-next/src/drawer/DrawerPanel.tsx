import type { DrawerProps as VcDrawerProps } from '@v-c/drawer'
import type { CSSProperties, VNodeChild } from 'vue'
import type { DrawerProps } from '.'
import type { SemanticClassNamesType, SemanticStylesType } from '../_util/hooks'
import type { ClosableType } from '../_util/hooks/useClosable'
import type { VueNode } from '../_util/type'
import { clsx } from '@v-c/util'
import { computed, defineComponent, toRaw } from 'vue'
import { useMergeSemantic, useToArr, useToProps } from '../_util/hooks'
import useClosable, { pickClosable } from '../_util/hooks/useClosable'
import { useTrackedSlots } from '../_util/hooks/useTrackedSlots'
import { isRenderable } from '../_util/is.ts'
import { getSlotPropsFnRun, toPropsRefs } from '../_util/tools'
import { cloneElement } from '../_util/vueNode'
import { useComponentBaseConfig } from '../config-provider/context'
import Skeleton from '../skeleton'

export type DrawerSemanticName = keyof DrawerSemanticClassNames & keyof DrawerSemanticStyles

export interface DrawerSemanticClassNames {
  root?: string
  mask?: string
  header?: string
  title?: string
  extra?: string
  section?: string
  body?: string
  footer?: string
  wrapper?: string
  dragger?: string
  close?: string
}

export interface DrawerSemanticStyles {
  root?: CSSProperties
  mask?: CSSProperties
  header?: CSSProperties
  title?: CSSProperties
  extra?: CSSProperties
  section?: CSSProperties
  body?: CSSProperties
  footer?: CSSProperties
  wrapper?: CSSProperties
  dragger?: CSSProperties
  close?: CSSProperties
}

export type DrawerClassNamesType = SemanticClassNamesType<DrawerProps, DrawerSemanticClassNames>

export type DrawerStylesType = SemanticStylesType<DrawerProps, DrawerSemanticStyles>

export interface DrawerPanelProps {
  prefixCls: string
  ariaId?: string
  title?: VueNode
  footer?: VueNode
  extra?: VueNode
  size?: DrawerProps['size']
  /**
   * Recommend to use closeIcon instead
   *
   * e.g.
   *
   * `<Drawer closeIcon={false} />`
   */
  closable?: boolean | (Extract<ClosableType, object> & { placement?: 'start' | 'end' })
  closeIcon?: VueNode
  onClose?: VcDrawerProps['onClose']
  classes?: DrawerClassNamesType
  styles?: DrawerStylesType
  loading?: boolean

  /** @deprecated Please use `styles.header` instead */
  headerStyle?: CSSProperties
  /** @deprecated Please use `styles.body` instead */
  bodyStyle?: CSSProperties
  /** @deprecated Please use `styles.footer` instead */
  footerStyle?: CSSProperties
  /** @deprecated Please use `styles.wrapper` instead */
  contentWrapperStyle?: CSSProperties
  /** @deprecated Please use `styles.mask` instead */
  maskStyle?: CSSProperties
  /** @deprecated Please use `styles.content` instead */
  drawerStyle?: CSSProperties
}

const DrawerPanel = defineComponent<DrawerPanelProps>(
  (props, { slots }) => {
    const trackedSlots = useTrackedSlots(slots)
    const {
      classes: contextClassNames,
      styles: contextStyles,
      closable: contextClosable,
      closeIcon: contextCloseIcon,
    } = useComponentBaseConfig('drawer', props, ['closable', 'closeIcon'])

    const {
      classes: drawerClassNames,
      styles: drawerStyles,
    } = toPropsRefs(props, 'classes', 'styles')

    const mergedProps = computed(() => {
      return {
        ...props,
        closable: props?.closable ?? contextClosable.value,
      }
    })

    const [mergedClassNames, mergedStyles] = useMergeSemantic<
      DrawerClassNamesType,
      DrawerStylesType,
      DrawerPanelProps
    >(useToArr(contextClassNames, drawerClassNames), useToArr(contextStyles, drawerStyles), useToProps(mergedProps))

    const closablePlacement = computed<'start' | 'end' | undefined>(
      () => {
        const merged = props?.closable ?? contextClosable.value
        if (merged === false) {
          return undefined
        }
        if (typeof merged === 'object' && merged.placement === 'end') {
          return 'end'
        }
        return 'start'
      },
    )

    const customCloseIconRender = (icon: VueNode) => {
      icon = getSlotPropsFnRun({}, { icon }, 'icon')
      const { onClose, prefixCls } = props
      return (
        <button
          type="button"
          onClick={onClose}
          class={clsx(
            `${prefixCls}-close`,
            {
              [`${prefixCls}-close-${closablePlacement.value}`]: closablePlacement.value === 'end',
            },
            mergedClassNames.value.close,
          )}
          style={mergedStyles.value.close}
        >
          {icon}
        </button>
      )
    }

    const closableInfo = useClosable(
      pickClosable(
        computed(() => {
          return {
            closable: props.closable,
            closeIcon: trackedSlots?.closeIcon ?? props.closeIcon,
          }
        }),
      ) as any,
      pickClosable(
        computed(() => {
          return {
            closable: contextClosable.value,
            closeIcon: contextCloseIcon.value,
          }
        }),
      ) as any,
      computed(() => {
        return {
          closable: true,
          closeIconRender: customCloseIconRender,
        }
      }) as any,
    )
    return () => {
      const rawProps = toRaw(props)
      const {
        headerStyle,
        prefixCls,
        ariaId,
        bodyStyle,
        loading,
        footerStyle,
      } = rawProps
      const title = getSlotPropsFnRun(slots, props, 'title')
      const footer = getSlotPropsFnRun(slots, props, 'footer')
      const extra = getSlotPropsFnRun(slots, props, 'extra')
      const [mergedClosable, mergedCloseIcon, closeBtnIsDisabled] = closableInfo.value!
      const mergedCloseButton = cloneElement(mergedCloseIcon as VNodeChild, { disabled: closeBtnIsDisabled })
      const hasTitle = isRenderable(title)
      const hasExtra = isRenderable(extra)
      const renderHeader = () => {
        if (!hasTitle && !mergedClosable && !hasExtra) {
          return null
        }
        return (
          <div
            style={{
              ...mergedStyles.value?.header,
              ...headerStyle,
            }}
            class={clsx(`${prefixCls}-header`, mergedClassNames.value.header, {
              [`${prefixCls}-header-close-only`]: mergedClosable && !hasTitle && !hasExtra,
            })}
          >
            <div class={`${prefixCls}-header-title`}>
              {closablePlacement.value === 'start' && mergedCloseButton}
              {hasTitle && (
                <div
                  class={clsx(`${prefixCls}-title`, mergedClassNames.value.title)}
                  style={mergedStyles.value.title}
                  id={ariaId}
                >
                  {title}
                </div>
              )}
            </div>
            {
              hasExtra && (
                <div class={clsx(`${prefixCls}-extra`, mergedClassNames.value.extra)} style={mergedStyles.value.extra}>
                  {extra}
                </div>
              )
            }
            {closablePlacement.value === 'end' && mergedCloseButton}
          </div>
        )
      }

      const renderFooter = () => {
        if (!isRenderable(footer)) {
          return null
        }
        return (
          <div
            class={clsx(`${prefixCls}-footer`, mergedClassNames.value.footer)}
            style={[mergedStyles.value.footer, footerStyle]}
          >
            {footer}
          </div>
        )
      }
      return (
        <>
          {renderHeader()}
          <div
            class={clsx(`${prefixCls}-body`, mergedClassNames.value.body)}
            style={{
              ...mergedStyles.value.body,
              ...bodyStyle,
            }}
          >
            {loading
              ? (
                  <Skeleton active title={false} paragraph={{ rows: 5 }} class={`${prefixCls}-body-skeleton`} />
                )
              : slots?.default?.()}
          </div>
          {renderFooter()}
        </>
      )
    }
  },
  {
    name: 'DrawerPanel',
    inheritAttrs: false,
  },
)

export default DrawerPanel
