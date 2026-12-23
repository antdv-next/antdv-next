import type { CSSProperties, SlotsType } from 'vue'
import type { EmptyEmit } from '../_util/type.ts'
import type { ThemeConfig } from '../config-provider/context'
import type { ModalFuncProps, ModalLocale } from './interface'
import { CheckCircleFilled, CloseCircleFilled, ExclamationCircleFilled, InfoCircleFilled } from '@antdv-next/icons'
import { clsx } from '@v-c/util'
import { getTransitionName } from '@v-c/util/dist/utils/transition'
import { computed, defineComponent, toRaw } from 'vue'
import fallbackProp from '../_util/fallbackProp.ts'
import { CONTAINER_MAX_OFFSET, normalizeMaskConfig } from '../_util/hooks'
import { isNonNullable, isRenderable } from '../_util/is.ts'
import { getSlotPropsFnRun } from '../_util/tools.ts'
import { devUseWarning, isDev } from '../_util/warning'
import { useComponentBaseConfig } from '../config-provider/context'
import ConfigProvider from '../config-provider/index'
import useLocale from '../locale/useLocale'
import { useToken } from '../theme/internal'
import ConfirmCancelBtn from './components/ConfirmCancelBtn'
import ConfirmOkBtn from './components/ConfirmOkBtn'
import { useModalProvider } from './context'
import { getConfirmLocale } from './locale'
import Modal from './Modal'
import Confirm from './style/confirm'

const CONFIRM_OMIT_SEMANTIC_NAMES = ['body']

export interface ConfirmDialogProps extends ModalFuncProps {
  prefixCls: string
  afterClose?: () => void
  close?: (...args: any[]) => any
  /**
   * `close` prop support `...args` that pass to the developer
   * that we can not break this.
   * Provider `onClose` for internal usage
   */
  onConfirm?: (confirmed: boolean) => void
  autoFocusButton?: null | 'ok' | 'cancel'
  rootPrefixCls?: string
  iconPrefixCls?: string

  /**
   * Only passed by static method
   */
  theme?: ThemeConfig

  /** @private Internal Usage. Do not override this */
  locale?: ModalLocale

  /**
   * Do not throw if is await mode
   */
  isSilent?: () => boolean
}

export const ConfirmContent = defineComponent<
  ConfirmDialogProps & {
    confirmPrefixCls: string
    contentClassName?: string
    contentStyle?: CSSProperties
  },
  EmptyEmit,
  string,
  SlotsType<{ default?: () => any }>
>(
  (props) => {
    if (isDev) {
      const { icon } = props
      const warning = devUseWarning('Modal')
      warning(
        !(typeof icon === 'string' && (icon as any)?.length > 2),
        'breaking',
        `\`icon\` is using VueNode instead of string naming. Please check \`${icon as any}\` at https://ant.design/components/icon`,
      )
    }

    const mergedType = computed(() => {
      const { type } = props
      return type || 'confirm'
    })

    const mergedOkCancel = computed(() => {
      const okCancel = props.okCancel
      return okCancel ?? mergedType.value === 'confirm'
    })

    const {
      infoIcon,
      successIcon,
      errorIcon,
      warningIcon,
    } = useComponentBaseConfig('modal', props, ['infoIcon', 'successIcon', 'errorIcon', 'warningIcon'])
    const autoFocusButton = props.autoFocusButton === null ? false : props.autoFocusButton || 'ok'

    const [locale] = useLocale('Modal', getConfirmLocale())
    const mergedLocale = computed(() => props.locale || locale?.value)
    const okTextLocale = computed(() => props?.okText ?? (mergedOkCancel.value ? mergedLocale.value?.okText : mergedLocale.value?.justOkText))
    const cancelTextLocale = computed(() => props?.cancelText ?? mergedLocale.value?.cancelText)

    const { closable } = props
    const { onClose } = closable && typeof closable === 'object' ? closable : {}

    const memoizedValue = computed(() => ({
      autoFocusButton,
      cancelTextLocale: cancelTextLocale.value,
      okTextLocale: okTextLocale.value,
      mergedOkCancel: mergedOkCancel.value,
      onClose,
      ...props,
    }))

    useModalProvider(memoizedValue as any)

    return () => {
      const rawProps = toRaw(props)
      const {
        confirmPrefixCls,
        footer,
        contentClassName,
        contentStyle,
      } = rawProps
      const content = getSlotPropsFnRun({}, props, 'content', false)
      const icon = getSlotPropsFnRun({}, props, 'icon', false)
      const title = getSlotPropsFnRun({}, props, 'title', false)
      let mergedIcon = icon as any
      if (icon === undefined) {
        switch (mergedType.value) {
          case 'info':
            mergedIcon = fallbackProp(infoIcon.value, <InfoCircleFilled />)
            break
          case 'success':
            mergedIcon = fallbackProp(successIcon.value, <CheckCircleFilled />)
            break
          case 'error':
            mergedIcon = fallbackProp(errorIcon.value, <CloseCircleFilled />)
            break
          default:
            mergedIcon = fallbackProp(warningIcon.value, <ExclamationCircleFilled />)
        }
      }

      const hasTitle = isNonNullable(title) && title !== ''
      const hasIcon = isRenderable(mergedIcon)
      const bodyCls = `${confirmPrefixCls}-body`

      const footerOriginNode = (
        <>
          <ConfirmCancelBtn />
          <ConfirmOkBtn />
        </>
      )
      return (
        <div class={`${confirmPrefixCls}-body-wrapper`}>
          <div
            class={clsx(bodyCls, {
              [`${bodyCls}-has-title`]: hasTitle,
              [`${bodyCls}-no-icon`]: !hasIcon,
            })}
          >
            {mergedIcon}
            <div class={`${confirmPrefixCls}-paragraph`}>
              {hasTitle && <span class={`${confirmPrefixCls}-title`}>{title}</span>}
              <div
                class={clsx(`${confirmPrefixCls}-content`, contentClassName)}
                style={contentStyle}
              >
                {content}
              </div>
            </div>
          </div>
          {footer === undefined || typeof footer === 'function'
            ? (
                <div class={`${confirmPrefixCls}-btns`}>
                  {typeof footer === 'function'
                    ? footer({ originNode: footerOriginNode, extra: { OkBtn: ConfirmOkBtn, CancelBtn: ConfirmCancelBtn } })
                    : footerOriginNode}
                </div>
              )
            : footer}
          <Confirm prefixCls={rawProps.prefixCls} />
        </div>
      )
    }
  },
  {
    name: 'ConfirmContent',
    inheritAttrs: false,
  },
)

const defaults = {
  closable: false,
} as any

const ConfirmDialog = defineComponent<ConfirmDialogProps>(
  (props = defaults) => {
    const {
      cancelButtonProps: contextCancelButtonProps,
      okButtonProps: contextOkButtonProps,
    } = useComponentBaseConfig('modal', props, ['okButtonProps', 'cancelButtonProps'])

    if (isDev) {
      const warning = devUseWarning('Modal')
      ;[
        ['bodyStyle', 'styles.body'],
        ['maskStyle', 'styles.mask'],
      ].forEach(([deprecatedName, newName]) => {
        warning.deprecated(!((props as any)[deprecatedName!] !== undefined), deprecatedName!, newName!)
      })
    }
    const [, token] = useToken()
    const mergedZIndex = computed(() => props.zIndex ?? token.value.zIndexPopupBase + CONTAINER_MAX_OFFSET)

    return () => {
      const rawProps = toRaw(props)
      const {
        close,
        maskStyle,
        direction,
        prefixCls,
        wrapClassName,
        rootPrefixCls,
        bodyStyle,
        closable = false,
        styles,
        title,
        class: className,
        style,
        width = 416,
        type,
        maskClosable: customMaskClosable,
        mask,
        // JSX merges `on*` listeners instead of overriding them, so leaving it in
        // `restProps` would call it on top of the `close` below.
        onCancel: _onCancel,
        ...restProps
      } = rawProps

      const confirmPrefixCls = `${prefixCls}-confirm`

      const mergedMaskFn = () => {
        const nextMaskConfig = normalizeMaskConfig(mask, customMaskClosable)
        nextMaskConfig.closable ??= false
        return nextMaskConfig
      }

      const mergedMask = mergedMaskFn()

      const semanticStyles = typeof styles === 'function'
        ? (info: any) => ({ body: bodyStyle, mask: maskStyle, ...(styles as any)(info) })
        : { body: bodyStyle, mask: maskStyle, ...styles }

      const mergedType = type || 'confirm'
      const classString = clsx(
        confirmPrefixCls,
        `${confirmPrefixCls}-${mergedType}`,
        { [`${confirmPrefixCls}-rtl`]: direction === 'rtl' },
        className,
      )

      return (
        <Modal
          {...restProps as any}
          class={classString}
          wrapClassName={clsx({ [`${confirmPrefixCls}-centered`]: !!rawProps.centered }, wrapClassName)}
          onCancel={() => {
            try {
              return close?.({ triggerCancel: true })
            }
            finally {
              // Settles `await modal.confirm()`, even if `onCancel` throws
              props.onConfirm?.(false)
            }
          }}
          title={title}
          footer={null}
          transitionName={getTransitionName(rootPrefixCls || '', 'zoom', rawProps.transitionName)}
          maskTransitionName={getTransitionName(rootPrefixCls || '', 'fade', rawProps.maskTransitionName)}
          mask={mergedMask}
          style={style as any}
          styles={semanticStyles}
          width={width}
          zIndex={mergedZIndex.value}
          closable={closable}
          destroyOnHidden={props.destroyOnHidden ?? false}
          _semanticOmit={CONFIRM_OMIT_SEMANTIC_NAMES}
          _renderSemanticContent={({ classNames: mergedClassNames, styles: mergedStyles }) => (
            <ConfirmContent
              {...props}
              confirmPrefixCls={confirmPrefixCls}
              okButtonProps={{ ...contextOkButtonProps.value, ...props.okButtonProps }}
              cancelButtonProps={{ ...contextCancelButtonProps.value, ...props.cancelButtonProps }}
              contentClassName={mergedClassNames.body}
              contentStyle={mergedStyles.body}
            />
          )}
        />
      )
    }
  },
  {
    name: 'ConfirmDialog',
    inheritAttrs: false,
  },
)

const ConfirmDialogWrapper = defineComponent<ConfirmDialogProps>(
  (props) => {
    return () => {
      const rawProps = toRaw(props)
      const { rootPrefixCls, iconPrefixCls, direction, theme } = rawProps
      return (
        <ConfigProvider
          prefixCls={rootPrefixCls}
          iconPrefixCls={iconPrefixCls}
          direction={direction}
          theme={theme}
        >
          <ConfirmDialog {...props} />
        </ConfigProvider>
      )
    }
  },
  {
    name: 'ConfirmDialogWrapper',
    inheritAttrs: false,
  },
)

export default ConfirmDialogWrapper
