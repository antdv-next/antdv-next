import type { App, CSSProperties, SlotsType } from 'vue'
import type { EmitsMap } from '../../_util/type'
import type { Locale } from '../../locale'
import type { CopyConfig } from '../interface'
import { CheckOutlined, CopyOutlined, LoadingOutlined } from '@antdv-next/icons'
import { classNames } from '@v-c/util'
import { defineComponent, toRaw } from 'vue'
import { cloneIfVNode } from '../../_util/vueNode'
import Tooltip from '../../tooltip'

import { getNode, toList } from './util'

export interface CopyBtnProps extends Omit<CopyConfig, 'onCopy'>,
  /* @vue-ignore */
  CopyBtnEmitsProps {
  prefixCls: string
  copied: boolean
  locale: Locale['Text']
  iconOnly: boolean
  loading: boolean
  className?: string
  style?: CSSProperties
}

export type CopyBtnEmits = EmitsMap<{
  copy: (e: MouseEvent) => void
}>
export interface CopyBtnEmitsProps {
  onCopy?: CopyBtnEmits['copy']
}

const CopyBtn = defineComponent<
  CopyBtnProps,
  CopyBtnEmits,
  string,
  SlotsType<Record<string, never>>
>(
  (props, { emit }) => {
    const handleCopy = (e: MouseEvent) => {
      emit('copy', e)
    }

    return () => {
      const rawProps = toRaw(props)
      const tooltipNodes = toList(rawProps.tooltips as any)
      const iconNodes = toList(rawProps.icon as any)
      const { copied: copiedText, copy: copyText } = rawProps.locale ?? {}
      const systemStr = rawProps.copied ? copiedText : copyText
      const copyTitle = getNode(tooltipNodes[rawProps.copied ? 1 : 0], systemStr as any)
      const ariaLabel = typeof copyTitle === 'string' ? copyTitle : (systemStr as string)

      return (
        <Tooltip title={copyTitle}>
          <button
            type="button"
            class={classNames(
              `${props.prefixCls}-copy`,
              {
                [`${props.prefixCls}-copy-success`]: props.copied,
                [`${props.prefixCls}-copy-icon-only`]: props.iconOnly,
              },
              props.className,
            )}
            onClick={handleCopy}
            aria-label={ariaLabel}
            tabindex={props.tabIndex}
            style={props.style}
          >
            {props.copied
              ? getNode(cloneIfVNode(iconNodes[1]), <CheckOutlined />, true)
              : getNode(cloneIfVNode(iconNodes[0]), props.loading ? <LoadingOutlined /> : <CopyOutlined />, true)}
          </button>
        </Tooltip>
      )
    }
  },
  {
    name: 'TypographyCopyBtn',
    inheritAttrs: false,
  },
)

;(CopyBtn as any).install = (app: App) => {
  app.component(CopyBtn.name, CopyBtn)
}

export default CopyBtn
