import type {
  PopoverClassNamesType,
  PopoverProps,
  PopoverSemanticClassNames,
  PopoverSemanticStyles,
  PopoverStylesType,
} from '.'
import type { VueNode } from '../_util/type.ts'
import { Popup } from '@v-c/tooltip'
import { clsx } from '@v-c/util'
import { filterEmpty } from '@v-c/util/dist/props-util'
import { omit } from 'es-toolkit'
import { computed, defineComponent, toRaw } from 'vue'
import { useMergeSemantic, useToArr, useToProps } from '../_util/hooks'
import { isRenderable } from '../_util/is.ts'
import { getSlotPropsFnRun, toPropsRefs } from '../_util/tools.ts'
import { cloneIfVNode } from '../_util/vueNode.ts'
import { useComponentBaseConfig } from '../config-provider/context.ts'
import useStyle from './style'

interface OverlayProps {
  prefixCls?: string
  title?: VueNode
  content?: VueNode
  classes?: PopoverSemanticClassNames
  styles?: PopoverSemanticStyles
}

export const Overlay = defineComponent<OverlayProps>(
  (props, { slots }) => {
    return () => {
      const rawProps = toRaw(props)
      const { prefixCls, classes, styles } = rawProps
      const title = getSlotPropsFnRun(slots, props, 'title')
      const content = getSlotPropsFnRun(slots, props, 'content')
      if (!isRenderable(title) && !isRenderable(content)) {
        return null
      }
      // With `destroyOnHidden` the same nodes are rendered again on every opening
      return (
        <>
          {isRenderable(title) && (
            <div class={clsx(`${prefixCls}-title`, classes?.title)} style={styles?.title}>
              {cloneIfVNode(title)}
            </div>
          )}
          {isRenderable(content) && (
            <div class={clsx(`${prefixCls}-content`, classes?.content)} style={styles?.content}>
              {cloneIfVNode(content)}
            </div>
          )}
        </>
      )
    }
  },
)

export interface PurePanelProps extends PopoverProps {

}

interface RawPurePanelProps extends PopoverProps {
  hashId: string
}
const defaults = {
  placement: 'top',
} as any

export const RawPurePanel = defineComponent<RawPurePanelProps>(
  (props = defaults, { slots, attrs }) => {
    const { classes, styles } = toPropsRefs(props, 'styles', 'classes')
    const mergedProps = computed(() => {
      return props
    })

    const [mergedClassNames, mergedStyles] = useMergeSemantic<
      PopoverClassNamesType,
      PopoverStylesType,
      PopoverProps
    >(useToArr(classes), useToArr(styles), useToProps(mergedProps))
    return () => {
      const rawProps = toRaw(props)
      const titleNode = getSlotPropsFnRun(slots, props, 'title')
      const contentNode = getSlotPropsFnRun(slots, props, 'content')
      const children = filterEmpty(slots?.default?.() ?? [])
      const { hashId, prefixCls, placement } = rawProps
      const rootClassName = clsx(
        hashId,
        prefixCls,
        `${prefixCls}-pure`,
        `${prefixCls}-placement-${placement}`,
        (attrs as any).class,
      )
      return (
        <div class={rootClassName} style={(attrs as any).style}>
          <div class={`${prefixCls}-arrow`} />
          <Popup {...rawProps} className={hashId} prefixCls={prefixCls} classNames={mergedClassNames.value} styles={mergedStyles.value}>
            {children.length
              ? children
              : (
                  <Overlay
                    prefixCls={prefixCls}
                    title={titleNode}
                    content={contentNode}
                    classes={mergedClassNames.value}
                    styles={mergedStyles.value}
                  />
                )}
          </Popup>
        </div>
      )
    }
  },
  {
    name: 'PopoverRawPurePanel',
    inheritAttrs: false,
  },
)

const PurePanel = defineComponent<PurePanelProps>(
  (props, { attrs, slots }) => {
    const { prefixCls } = useComponentBaseConfig('popover', props)
    const [hashId, cssVarCls] = useStyle(prefixCls)

    return () => {
      const rawProps = toRaw(props)
      const title = getSlotPropsFnRun(slots, props, 'title')
      const content = getSlotPropsFnRun(slots, props, 'content')
      return (
        <RawPurePanel
          {...omit(attrs, ['class'])}
          {...rawProps}
          title={title}
          content={content}
          prefixCls={prefixCls.value}
          hashId={hashId.value}
          class={clsx((attrs as any).class, cssVarCls.value)}
        />
      )
    }
  },
  {
    name: 'PopoverPurePanel',
    inheritAttrs: false,
  },
)

export default PurePanel
