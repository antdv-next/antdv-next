import type { ModalEmits, ModalProps } from './interface.ts'
import { CloseOutlined } from '@antdv-next/icons'
import { computed, defineComponent, toRaw } from 'vue'
import { isRenderable } from '../_util/is.ts'
import { getSlotPropsFnRun } from '../_util/tools.ts'
import { DisabledContextProvider } from '../config-provider/DisabledContext.tsx'
import useLocale from '../locale/useLocale.ts'
import NormalCancelBtn from './components/NormalCancelBtn.tsx'
import NormalOkBtn from './components/NormalOkBtn.tsx'
import { useModalProvider } from './context.ts'
import { getConfirmLocale } from './locale.ts'

export function renderCloseIcon(prefixCls: string, closeIcon?: any) {
  closeIcon = getSlotPropsFnRun({}, { closeIcon }, 'closeIcon')

  return (
    <span class={`${prefixCls}-close-x`}>
      {isRenderable(closeIcon) ? closeIcon : <CloseOutlined class={`${prefixCls}-close-icon`} />}
    </span>
  )
}

export interface FooterProps
  extends Pick<
    ModalProps,
    'footer' | 'okText' | 'okType' | 'cancelText' | 'confirmLoading' | 'okButtonProps' | 'cancelButtonProps'
  > {
  onOk?: ModalEmits['ok']
  onCancel?: ModalEmits['cancel'] // aligned with ModalEmits to support MouseEvent | KeyboardEvent
}

export const Footer = defineComponent<
  FooterProps
>(
  (props) => {
    const [locale] = useLocale('Modal', getConfirmLocale())

    const okTextLocale = computed(() => {
      return props.okText ?? locale?.value?.okText
    })
    const cancelTextLocale = computed(() => {
      return props.cancelText ?? locale?.value?.cancelText
    })

    const memoizedValue = computed(() => ({
      confirmLoading: props.confirmLoading,
      okButtonProps: props.okButtonProps,
      cancelButtonProps: props.cancelButtonProps,
      okTextLocale: okTextLocale.value,
      cancelTextLocale: cancelTextLocale.value,
      okType: props.okType ?? 'primary',
      onOk: props.onOk,
      onCancel: props.onCancel,
    }))

    useModalProvider(memoizedValue as any)

    return () => {
      const rawProps = toRaw(props)
      const { footer } = rawProps
      const defaultFooter = (
        <>
          <NormalCancelBtn />
          <NormalOkBtn />
        </>
      )
      let footerNode: any
      if (typeof footer === 'function') {
        footerNode = footer({
          originNode: defaultFooter,
          extra: { OkBtn: NormalOkBtn, CancelBtn: NormalCancelBtn },
        })
      }
      else {
        footerNode = footer
      }
      if (footerNode === undefined) {
        footerNode = defaultFooter
      }

      return (
        <DisabledContextProvider disabled={false}>
          {footerNode}
        </DisabledContextProvider>
      )
    }
  },
  {
    name: 'ModalFooter',
    inheritAttrs: false,
  },
)
