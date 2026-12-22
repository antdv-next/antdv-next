import type { NotificationProps } from '@v-c/notification'
import type { VueNode } from '../_util/type'
import type {
  ArgsClassNamesType,
  ArgsStylesType,
  MessageSemanticClassNames,
  MessageSemanticStyles,
  NoticeType,
} from './interface'
import { CheckCircleFilled, CloseCircleFilled, ExclamationCircleFilled, InfoCircleFilled, LoadingOutlined } from '@antdv-next/icons'
import { Notification } from '@v-c/notification'
import { clsx } from '@v-c/util'
import { omit } from 'es-toolkit'
import { computed, defineComponent, toRaw } from 'vue'
import { pureAttrs, useMergeSemantic, useToArr, useToProps } from '../_util/hooks'
import { isRenderable } from '../_util/is'
import { toPropsRefs } from '../_util/tools'
import { useComponentBaseConfig } from '../config-provider/context'
import useCSSVarCls from '../config-provider/hooks/useCSSVarCls'
import useStyle, { PurePanelStyle } from './style'

export interface PureContentProps {
  prefixCls: string
  type?: NoticeType
  icon?: VueNode
  classNames?: MessageSemanticClassNames
  styles?: MessageSemanticStyles
}

export const TypeIcon: Record<NoticeType, any> = {
  info: InfoCircleFilled,
  success: CheckCircleFilled,
  error: CloseCircleFilled,
  warning: ExclamationCircleFilled,
  loading: LoadingOutlined,
}

/**
 * Mirrors ant-design 6.4 `getMessageIcon`. Returns a renderable icon vnode for
 * the type, allowing a custom `icon` to take precedence. The notice element
 * wraps it with `${prefixCls}-notice-icon`, so the returned vnode does NOT
 * need the `${prefixCls}-icon` class anymore.
 */
export function resolveMessageIcon(
  _prefixCls: string,
  icon: VueNode | undefined,
  type: NoticeType | undefined,
): VueNode {
  if (isRenderable(icon)) {
    return icon as VueNode
  }
  const IconNode = type ? TypeIcon[type] : null
  return IconNode ? <IconNode /> : null
}

export const PureContent = defineComponent<PureContentProps>(
  (props, { slots }) => {
    return () => {
      const rawProps = toRaw(props)
      const { prefixCls, type, icon } = rawProps
      const iconNode = resolveMessageIcon(prefixCls, icon, type)
      return (
        <>
          {iconNode}
          {slots.default?.()}
        </>
      )
    }
  },
  {
    name: 'MessagePureContent',
    inheritAttrs: false,
  },
)

export interface PurePanelProps extends Omit<PureContentProps, 'prefixCls' | 'children' | 'classNames' | 'styles'> {
  content?: VueNode
  duration?: number | false | null
  showProgress?: boolean
  pauseOnHover?: boolean
  closable?:
    | boolean
    | ({ closeIcon?: VueNode, onClose?: VoidFunction } & Record<string, any>)
  closeIcon?: VueNode
  props?: Record<string, any>
  onClose?: VoidFunction
  onClick?: (event: Event) => void
  prefixCls?: string
  class?: string
  classes?: ArgsClassNamesType
  styles?: ArgsStylesType
}

const omitKeys: (keyof PurePanelProps)[] = [
  'prefixCls',
  'type',
  'icon',
  'content',
  'classes',
  'styles',
  'class',
]

/** @private Internal Component. Do not use in your production. */
const PurePanel = defineComponent<PurePanelProps>(
  (props, { attrs }) => {
    const { classes: messageClassNames, styles } = toPropsRefs(props, 'classes', 'styles')
    const {
      getPrefixCls,
      class: contextClassName,
      style: contextStyle,
      classes: contextClassNames,
      styles: contextStyles,
    } = useComponentBaseConfig('message', props)
    const prefixCls = computed(() => props.prefixCls ?? getPrefixCls('message'))
    const mergedProps = computed(() => props)
    const rootCls = useCSSVarCls(prefixCls)
    const [hashId, cssVarCls] = useStyle(prefixCls, rootCls)

    const [mergedClassNames, mergedStyles] = useMergeSemantic<
      ArgsClassNamesType,
      ArgsStylesType,
      PurePanelProps
    >(
      useToArr(contextClassNames, messageClassNames),
      useToArr(contextStyles, styles),
      useToProps(mergedProps),
    )

    return () => {
      const rawProps = toRaw(props)
      const restProps = omit(rawProps, omitKeys)
      const noticePrefixCls = `${prefixCls.value}-notice`
      const iconNode = resolveMessageIcon(prefixCls.value, rawProps.icon, rawProps.type)
      const typeIconCls = rawProps.type ? `${noticePrefixCls}-icon-${rawProps.type}` : undefined

      return (
        <div
          class={clsx(
            `${noticePrefixCls}-pure-panel`,
            hashId.value,
            rawProps.class,
            cssVarCls.value,
            rootCls.value,
            mergedClassNames.value?.root,
          )}
          style={mergedStyles.value?.root}
        >
          <PurePanelStyle prefixCls={prefixCls.value} />
          <Notification
            {...pureAttrs(attrs)}
            {...restProps as NotificationProps}
            prefixCls={prefixCls.value}
            duration={null}
            classNames={{
              wrapper: clsx(rawProps.type && `${prefixCls.value}-${rawProps.type}`, mergedClassNames.value?.wrapper),
              icon: clsx(typeIconCls, mergedClassNames.value?.icon),
              title: mergedClassNames.value?.title,
            }}
            styles={{
              wrapper: mergedStyles.value?.wrapper,
              icon: mergedStyles.value?.icon,
              title: mergedStyles.value?.title,
            }}
            class={clsx(
              contextClassName.value,
              rawProps.type && `${noticePrefixCls}-${rawProps.type}`,
            )}
            style={{
              ...contextStyle.value,
              ...(attrs as any).style,
            }}
            icon={iconNode}
            title={rawProps.content}
          />
        </div>
      )
    }
  },
  {
    name: 'MessagePurePanel',
    inheritAttrs: false,
  },
)

export default PurePanel
