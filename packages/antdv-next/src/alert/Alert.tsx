import type { AriaAttributes, CSSProperties, SlotsType } from 'vue'
import type { SemanticType } from '../_util/hooks'
import type { ClosableType } from '../_util/hooks/useClosable'
import type { EmitsMap, SlotsDefineType, VueNode } from '../_util/type.ts'
import type { ComponentBaseProps } from '../config-provider/context'
import { CheckCircleFilled, CloseCircleFilled, CloseOutlined, ExclamationCircleFilled, InfoCircleFilled } from '@antdv-next/icons'
import { classNames, clsx } from '@v-c/util'
import pickAttrs from '@v-c/util/dist/pickAttrs'
import { filterEmpty } from '@v-c/util/dist/props-util'
import { computed, defineComponent, shallowRef, toRaw, toRef, Transition } from 'vue'
import { getAttrStyleAndClass, pureAttrs, useMergeSemanticNoRef } from '../_util/hooks'
import { useStableObject } from '../_util/hooks/useStableObject'
import { isPlainObject, isRenderable } from '../_util/is.ts'
import { getSlotPropsFnRun, toPropsRefs } from '../_util/tools'
import { useComponentBaseConfig } from '../config-provider/context'
import useVariant from '../form/hooks/useVariant'
import defaultLocale from '../locale/en_US'
import useLocale from '../locale/useLocale'
import useStyle from './style'

export interface AlertSemanticType {
  classes: {
    root?: string
    icon?: string
    section?: string
    title?: string
    description?: string
    actions?: string
    close?: string
  }
  styles: {
    root?: CSSProperties
    icon?: CSSProperties
    section?: CSSProperties
    title?: CSSProperties
    description?: CSSProperties
    actions?: CSSProperties
    close?: CSSProperties
  }
}
export type AlertClassNamesType = SemanticType<AlertProps, AlertSemanticType['classes']>
export type AlertStylesType = SemanticType<AlertProps, AlertSemanticType['styles']>

export type AlertClosableType = boolean | (Exclude<ClosableType, boolean> & {
  onClose?: (e?: MouseEvent) => void
  afterClose?: () => void
})

export type AlertVariant = 'filled' | 'outlined'

export interface AlertProps extends ComponentBaseProps,
  /* @vue-ignore */
  AlertEmitsProps {
  /** Type of Alert styles, options:`success`, `info`, `warning`, `error` */
  type?: 'success' | 'info' | 'warning' | 'error'
  /**
   * Visual variant. `filled` keeps the existing solid background, `outlined`
   * renders with the colored border style.
   * @default 'outlined'
   */
  variant?: AlertVariant
  /** Whether Alert can be closed */
  closable?: AlertClosableType
  /** Content of Alert */
  title?: VueNode
  /**
   * @deprecated please use `title` instead.
   */
  message?: VueNode
  /** Additional content of Alert */
  description?: VueNode
  /** Trigger when animation ending of Alert */
  afterClose?: () => void
  /** Whether to show icon */
  showIcon?: boolean
  /** https://www.w3.org/TR/2014/REC-html5-20141028/dom.html#aria-role-attribute */
  role?: string
  classes?: AlertClassNamesType
  styles?: AlertStylesType
  banner?: boolean
  icon?: VueNode
  closeIcon?: VueNode
  action?: VueNode

  id?: string
}

export type AlertSlots = SlotsDefineType<{
  message?: () => any
  description?: () => any
  icon?: () => any
  closeIcon?: () => any
  action?: () => any
  title?: () => any
}>

export interface AlertRef {
  nativeElement: HTMLDivElement
}

export type AlertEmits = EmitsMap<{
  /** Callback when close Alert */
  close: (e: any) => any
  mouseenter: (e: any) => any
  mouseleave: (e: any) => any
  click: (e: any) => any
}>
export interface AlertEmitsProps {
  onClose?: AlertEmits['close']
  onMouseenter?: AlertEmits['mouseenter']
  onMouseleave?: AlertEmits['mouseleave']
  onClick?: AlertEmits['click']
}

interface IconNodeProps {
  type: AlertProps['type']
  icon?: AlertProps['icon']
  successIcon?: VueNode
  infoIcon?: VueNode
  warningIcon?: VueNode
  errorIcon?: VueNode
}
const alertDefaultProps = {
  showIcon: undefined,
} as any

const IconNode = defineComponent<IconNodeProps>(
  (props, { attrs }) => {
    return () => {
      const rawProps = toRaw(props)
      const { type } = rawProps
      const icon = getSlotPropsFnRun({}, props, 'icon')
      const { className, style } = getAttrStyleAndClass(attrs)
      const getTypeIcon = () => {
        switch (type) {
          case 'success':
            return getSlotPropsFnRun({}, props, 'successIcon') ?? <CheckCircleFilled />
          case 'info':
            return getSlotPropsFnRun({}, props, 'infoIcon') ?? <InfoCircleFilled />
          case 'error':
            return getSlotPropsFnRun({}, props, 'errorIcon') ?? <CloseCircleFilled />
          case 'warning':
            return getSlotPropsFnRun({}, props, 'warningIcon') ?? <ExclamationCircleFilled />
        }
      }
      return (
        <span class={className} style={style}>
          {icon ?? getTypeIcon()}
        </span>
      )
    }
  },
  { inheritAttrs: false },
)

interface CloseIconProps {
  isClosable: boolean
  disabled?: boolean
  prefixCls: AlertProps['prefixCls']
  closeIcon?: AlertProps['closeIcon']
  handleClose: (e: MouseEvent) => void
  ariaProps: AriaAttributes
}

const CloseIconNode = defineComponent<CloseIconProps>(
  (props, { slots, attrs }) => {
    return () => {
      const rawProps = toRaw(props)
      const { isClosable, disabled, prefixCls, handleClose, ariaProps } = rawProps
      const { className, style } = getAttrStyleAndClass(attrs)
      const closeIcon = getSlotPropsFnRun(slots, props, 'closeIcon', false)
      const mergedCloseIcon = closeIcon === true || closeIcon === undefined ? <CloseOutlined /> : closeIcon
      return isClosable
        ? (
            <button
              type="button"
              disabled={disabled}
              onClick={handleClose}
              class={clsx(`${prefixCls}-close-icon`, className)}
              style={style}
              {...ariaProps}
            >
              {mergedCloseIcon}
            </button>
          )
        : null
    }
  },
  { inheritAttrs: false },
)
const Alert = defineComponent<
  AlertProps,
  AlertEmits,
  string,
  SlotsType<AlertSlots>
>(
  (props = alertDefaultProps, { slots, emit, attrs, expose }) => {
    const {
      closable: contextClosable,
      closeIcon: contextCloseIcon,
      class: contextClassName,
      style: contextStyle,
      classes: contextClassNames,
      styles: contextStyles,
      direction,
      prefixCls,
      successIcon,
      errorIcon,
      infoIcon,
      warningIcon,
    } = useComponentBaseConfig('alert', props, ['closable', 'closeIcon', 'successIcon', 'errorIcon', 'infoIcon', 'warningIcon'])
    const [variant] = useVariant('alert', toRef(() => props.variant), {
      variants: ['outlined', 'filled'],
      defaultVariant: 'outlined',
    })
    const { classes, styles } = toPropsRefs(props, 'classes', 'styles')
    const [contextLocale] = useLocale('global', defaultLocale.global)
    const closed = shallowRef(false)
    const internalRef = shallowRef<HTMLDivElement>()
    expose({ nativeElement: internalRef })
    const [hashId, cssVarCls] = useStyle(prefixCls)
    const handleClose = (e?: MouseEvent) => {
      closed.value = true
      const closable = props.closable
      if (typeof closable === 'object' && closable?.onClose) {
        closable.onClose(e)
      }
      else {
        emit('close', e)
      }
    }

    const type = computed(() => {
      if (props.type) {
        return props.type
      }
      // banner mode defaults to 'warning'
      return props?.banner ? 'warning' : 'info'
    })
    const handleBeforeLeave = (el: Element) => {
      if (el) {
        const _el = el as HTMLDivElement
        _el.style.maxHeight = `${_el.offsetHeight}px`
      }
    }
    const handleAfterLeave = () => {
      const closable = props.closable
      if (typeof closable === 'object' && closable?.afterClose) {
        closable.afterClose()
      }
      else {
        props?.afterClose?.()
      }
    }
    const getStableAriaProps = useStableObject<AriaAttributes>()
    return () => {
      const rawProps = toRaw(props)
      const { closable, banner, showIcon, rootClass } = rawProps
      const { className, style } = getAttrStyleAndClass(attrs)
      // closeable when closeText or closeIcon is assigned
      const isClosableFn = () => {
        const closeIcon = getSlotPropsFnRun(slots, props, 'closeIcon')
        if (isPlainObject(closable))
          return true
        if (typeof closable === 'boolean') {
          return closable
        }

        const closeIconNode = typeof closeIcon === 'function' ? filterEmpty(closeIcon()) : closeIcon
        if (Array.isArray(closeIconNode) && closeIconNode.length > 0) {
          return true
        }
        if (closeIconNode) {
          return true
        }
        // should be true when closeIcon is 0 or ''
        if (closeIcon !== false && closeIcon !== null && closeIcon !== undefined) {
          return true
        }
        return !!contextClosable.value
      }
      const isClosable = isClosableFn()
      const message = getSlotPropsFnRun(slots, props, 'message')
      const title = getSlotPropsFnRun(slots, props, 'title')
      const mergedTitle = title ?? message
      const description = getSlotPropsFnRun(slots, props, 'description')
      const action = getSlotPropsFnRun(slots, props, 'action')
      const icon = getSlotPropsFnRun(slots, props, 'icon')
      // banner mode defaults to Icon
      const isShowIcon = banner && showIcon === undefined ? true : showIcon

      // =========== Merged Props for Semantic ==========
      const mergedVariant = variant.value
      const mergedProps: AlertProps = {
        ...rawProps,
        variant: mergedVariant,
        prefixCls: prefixCls.value,
        type: type.value,
        showIcon: isShowIcon,
        closable: isClosable,
      }
      const contextStyleRoot = contextStyle.value ? { root: contextStyle.value } : undefined
      const [mergedClassNames, mergedStyles] = useMergeSemanticNoRef<
        AlertClassNamesType,
        AlertStylesType,
        AlertProps
      >([contextClassNames.value, classes.value], [contextStyles.value, contextStyleRoot as any, styles.value], {
        props: mergedProps,
      })

      const alertCls = classNames(
        prefixCls.value,
        `${prefixCls.value}-${type.value}`,
        `${prefixCls.value}-${mergedVariant}`,
        {
          [`${prefixCls.value}-with-description`]: isRenderable(description),
          [`${prefixCls.value}-no-icon`]: !isShowIcon,
          [`${prefixCls.value}-banner`]: !!banner,
          [`${prefixCls.value}-rtl`]: direction.value === 'rtl',
        },
        contextClassName.value,
        className,
        rootClass,
        mergedClassNames.root,
        cssVarCls.value,
        hashId.value,
      )
      const mergedCloseIconFn = () => {
        if (typeof closable === 'object' && closable?.closeIcon) {
          return closable.closeIcon
        }
        const closeIcon = getSlotPropsFnRun(slots, props, 'closeIcon', false)
        if (closeIcon !== undefined) {
          return closeIcon
        }
        if (typeof contextClosable.value === 'object' && contextClosable.value?.closeIcon) {
          return contextClosable.value.closeIcon
        }
        return contextCloseIcon.value
      }
      const mergedCloseIcon = mergedCloseIconFn()

      const mergedAriaPropsFn = () => {
        const merged = closable ?? contextClosable.value
        const ariaProps: AriaAttributes = typeof merged === 'object' && merged
          ? pickAttrs(merged, { aria: true, data: true })
          : {}
        // Only the default icon is named here. A custom close icon or text is named by its content.
        // `undefined` and `true` are what `CloseIconNode` replaces with the default icon.
        const isDefaultIcon = mergedCloseIcon === undefined || mergedCloseIcon === true
        if (isDefaultIcon && ariaProps['aria-label'] === undefined) {
          return { ...ariaProps, 'aria-label': contextLocale.value?.close }
        }
        return ariaProps
      }
      const mergedAriaProps = getStableAriaProps(mergedAriaPropsFn())

      return (
        <Transition
          name={`${prefixCls.value}-motion`}
          appear={false}
          leaveFromClass={`${prefixCls.value}-motion-leave`}
          leaveActiveClass={`${prefixCls.value}-motion-leave ${prefixCls.value}-motion-leave-active`}
          leaveToClass={`${prefixCls.value}-motion-leave ${prefixCls.value}-motion-leave-active`}
          onBeforeLeave={handleBeforeLeave}
          onAfterLeave={handleAfterLeave}
        >
          {!closed.value
            ? (
                <div
                  id={props.id}
                  ref={internalRef}
                  data-show={!closed.value}
                  role={props.role || 'alert'}
                  class={alertCls}
                  style={[
                    mergedStyles.root,
                    style,
                  ]}
                  onMouseenter={e => emit('mouseenter', e)}
                  onMouseleave={e => emit('mouseleave', e)}
                  onClick={e => emit('click', e)}
                  {...pureAttrs(attrs)}
                >
                  {isShowIcon
                    ? (
                        <IconNode
                          class={clsx(`${prefixCls.value}-icon`, mergedClassNames.icon)}
                          style={mergedStyles.icon}
                          icon={icon}
                          type={type.value}
                          successIcon={successIcon.value}
                          infoIcon={infoIcon.value}
                          warningIcon={warningIcon.value}
                          errorIcon={errorIcon.value}
                        />
                      )
                    : null}
                  <div
                    class={[`${prefixCls.value}-section`, mergedClassNames.section]}
                    style={mergedStyles.section}
                  >
                    {isRenderable(mergedTitle)
                      ? (
                          <div
                            class={[`${prefixCls.value}-title`, mergedClassNames.title]}
                            style={mergedStyles.title}
                          >
                            {mergedTitle}
                          </div>
                        )
                      : null}
                    {isRenderable(description)
                      ? (
                          <div
                            class={[`${prefixCls.value}-description`, mergedClassNames.description]}
                            style={mergedStyles.description}
                          >
                            {description}
                          </div>
                        )
                      : null}
                  </div>
                  {isRenderable(action)
                    ? (
                        <div
                          class={[`${prefixCls.value}-actions`, mergedClassNames.actions]}
                          style={mergedStyles.actions}
                        >
                          {action}
                        </div>
                      )
                    : null}
                  <CloseIconNode
                    class={mergedClassNames.close}
                    style={mergedStyles.close}
                    isClosable={isClosable}
                    disabled={typeof closable === 'object' ? closable?.disabled : undefined}
                    prefixCls={prefixCls.value}
                    ariaProps={mergedAriaProps}
                    handleClose={handleClose}
                    closeIcon={mergedCloseIcon}
                  />
                </div>
              )
            : null }
        </Transition>

      )
    }
  },
  {
    name: 'AAlert',
    inheritAttrs: false,
  },
)
;(Alert as any).install = (app: any) => {
  app.component(Alert.name, Alert)
}
export default Alert
