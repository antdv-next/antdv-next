import type { CSSProperties } from 'vue'
import type { PopconfirmProps, PopconfirmSemanticClassNames, PopconfirmSemanticStyles } from '.'
import type { ButtonProps } from '../button'
import { ExclamationCircleFilled } from '@antdv-next/icons'
import { clsx } from '@v-c/util'
import { computed, defineComponent, toRaw } from 'vue'
import ActionButton from '../_util/ActionButton'
import { isRenderable } from '../_util/is.ts'
import { cloneIfVNode } from '../_util/vueNode.ts'
import Button from '../button'
import { useComponentBaseConfig, useConfig } from '../config-provider/context'
import { useConfigField } from '../config-provider/hooks/useConfigField'
import defaultLocale from '../locale/en_US'
import useLocale from '../locale/useLocale'
import PopoverPurePanel from '../popover/PurePanel'
import useStyle from './style'

export interface PopconfirmLocale {
  okText: string
  cancelText: string
}

export interface OverlayProps
  extends Pick<
    PopconfirmProps,
    | 'icon'
    | 'okButtonProps'
    | 'cancelButtonProps'
    | 'cancelText'
    | 'okText'
    | 'okType'
    | 'showCancel'
    | 'title'
    | 'description'
  > {
  prefixCls: string
  close?: (...args: any[]) => void
  onConfirm?: (e?: MouseEvent) => void
  onCancel?: (e?: MouseEvent) => void
  onPopupClick?: (e: MouseEvent) => void
  classes?: PopconfirmSemanticClassNames
  styles?: PopconfirmSemanticStyles
}

export const Overlay = defineComponent<OverlayProps>(
  (props) => {
    const getPrefixCls = useConfigField(useConfig(), 'getPrefixCls')
    const btnPrefixCls = computed(() => getPrefixCls.value?.('btn') ?? 'ant-btn')
    const [contextLocale] = useLocale('Popconfirm', defaultLocale.Popconfirm)

    return () => {
      const rawProps = toRaw(props)
      const {
        prefixCls,
        icon = <ExclamationCircleFilled />,
        title,
        description,
        cancelText,
        okText,
        okType = 'primary',
        okButtonProps,
        cancelButtonProps,
        showCancel = true,
        close,
        onConfirm,
        onCancel,
        onPopupClick,
        classes,
        styles,
      } = rawProps
      const cancelButtonAttrs: ButtonProps = {
        size: 'small',
        ...(cancelButtonProps ?? {}),
      }
      const okButtonAttrs: ButtonProps = {
        size: 'small',
        ...(okButtonProps ?? {}),
      }
      const mergedCancelText = cancelText || contextLocale?.value?.cancelText
      const mergedOkText = okText || contextLocale?.value?.okText
      const mergedShowCancel = showCancel !== false

      const handlePopupClick = (e: MouseEvent) => {
        onPopupClick?.(e)
      }

      return (
        <div class={`${prefixCls}-inner-content`} onClick={handlePopupClick}>
          <div class={`${prefixCls}-message`}>
            {isRenderable(icon) && (
              <span
                class={clsx(`${prefixCls}-message-icon`, classes?.icon)}
                style={styles?.icon}
              >
                {cloneIfVNode(icon)}
              </span>
            )}
            <div class={`${prefixCls}-message-text`}>
              {isRenderable(title) && (
                <div class={clsx(`${prefixCls}-title`, classes?.title)} style={styles?.title}>
                  {cloneIfVNode(title)}
                </div>
              )}
              {isRenderable(description) && (
                <div class={clsx(`${prefixCls}-description`, classes?.content)} style={styles?.content}>
                  {cloneIfVNode(description)}
                </div>
              )}
            </div>
          </div>
          <div class={`${prefixCls}-buttons`}>
            {mergedShowCancel && (
              <Button onClick={onCancel} {...cancelButtonAttrs}>
                {cloneIfVNode(mergedCancelText)}
              </Button>
            )}
            <ActionButton
              type={okType}
              actionFn={onConfirm}
              close={close}
              prefixCls={btnPrefixCls.value}
              buttonProps={okButtonAttrs}
              emitEvent
              quitOnNullishReturnValue
            >
              {cloneIfVNode(mergedOkText)}
            </ActionButton>
          </div>
        </div>
      )
    }
  },
  {
    name: 'APopconfirmOverlay',
    inheritAttrs: false,
  },
)

export interface PurePanelProps
  extends Omit<OverlayProps, 'prefixCls'>,
  Pick<PopconfirmProps, 'placement'> {
  class?: string
  style?: CSSProperties
}

const PurePanel = defineComponent<PurePanelProps>(
  (props) => {
    const { prefixCls } = useComponentBaseConfig('popconfirm', props as any)
    const [hashId, cssVarCls] = useStyle(prefixCls)

    return () => {
      const rawProps = toRaw(props)
      return (
        <PopoverPurePanel
          placement={rawProps.placement}
          class={clsx(prefixCls.value, hashId.value, cssVarCls.value, rawProps.class)}
          style={rawProps.style}
          content={<Overlay prefixCls={prefixCls.value} {...rawProps} />}
        />
      )
    }
  },
  {
    name: 'PopconfirmPurePanel',
    inheritAttrs: false,
  },
)

export default PurePanel
