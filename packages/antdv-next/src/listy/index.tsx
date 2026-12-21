import type { App, SlotsType } from 'vue'
import type { EmitsMap } from '../_util/type'
import type { ListyClassNames, ListyProps, ListyRef, ListyScrollToConfig, ListyStyles } from './interface'
import VcListy from '@v-c/listy'
import { clsx } from '@v-c/util'
import { computed, defineComponent, shallowRef, toRaw, useAttrs } from 'vue'
import { getAttrStyleAndClass, useMergeSemantic, useSemanticRootStyle, useToArr, useToProps } from '../_util/hooks/useMergeSemantic'
import { useComponentBaseConfig } from '../config-provider/context'
import useCSSVarCls from '../config-provider/hooks/useCSSVarCls'
import { useToken } from '../theme/internal'
import useStyle from './style'

export type {
  ListyClassNames,
  ListyProps,
  ListyRef,
  ListyScrollToConfig,
  ListyStyles,
  ScrollAlign,
} from './interface'

type ListyEmits = EmitsMap<{
  scroll: (event: Event) => void
}>
interface ListySlots {
  itemRender?: (item: any) => any
}

const Listy = defineComponent<ListyProps, ListyEmits, string, SlotsType<ListySlots>>((props, { expose, slots, emit }) => {
  const listyRef = shallowRef<InstanceType<typeof VcListy> & ListyRef>()
  const attrs = useAttrs()
  const {
    getPrefixCls,
    direction,
    class: contextClassName,
    style: contextStyle,
    classes: contextClassNames,
    styles: contextStyles,
    virtual: contextVirtual,
  } = useComponentBaseConfig('listy')
  const prefixCls = computed(() => getPrefixCls('listy', props.prefixCls))
  const rootCls = useCSSVarCls(prefixCls)
  const [hashId, cssVarCls] = useStyle(prefixCls, rootCls)
  const [, token] = useToken()

  const contextStyleRoot = useSemanticRootStyle(contextStyle)
  // `class` / `style` are declared props of Listy, so read them from props
  // (falling back to attrs) and merge the inline style last: it must win over
  // `styles.root`, which @v-c/listy applies after its own `style`.
  const styleRoot = useSemanticRootStyle(computed(() => getAttrStyleAndClass(attrs, undefined, props).style))

  const [mergedClassNames, mergedStyles] = useMergeSemantic<
    ListyClassNames,
    ListyStyles,
    ListyProps
  >(
    useToArr(contextClassNames, computed(() => props.classes)),
    useToArr(contextStyles, contextStyleRoot, computed(() => props.styles), styleRoot),
    useToProps(computed(() => props)),
  )
  expose({
    scrollTo: (config?: ListyScrollToConfig) => {
      listyRef.value?.scrollTo(config)
    },
  })
  // `@v-c/listy` also passes the index, which a slot compiled for SSR takes for its `push` function
  const slotItemRender = (item: any) => slots.itemRender?.(item)
  const defaultItemRender = (item: any) => item

  return () => {
    const rawProps = toRaw(props)
    const {
      classes,
      styles,
      rootClass,
      virtual,
      rowHoverable = true,
      itemRender,
      class: _class,
      style: _style,
      ...restProps
    } = rawProps
    const mergedItemRender = slots.itemRender ? slotItemRender : itemRender ?? defaultItemRender
    const { className, restAttrs } = getAttrStyleAndClass(attrs, undefined, props)

    const rootClassNames = clsx(
      contextClassName.value,
      mergedClassNames.value.root,
      rootClass,
      className,
      {
        [`${prefixCls.value}-hoverable`]: rowHoverable,
      },
      hashId.value,
      cssVarCls.value,
      rootCls.value,
    )

    const listyToken = { ...token.value, ...token.value.Listy }
    const itemHeight = listyToken.fontHeight + (listyToken.itemPaddingBlock ?? listyToken.paddingSM) * 2
    const mergedVirtual = virtual ?? contextVirtual.value ?? false
    return (
      <VcListy
        ref={listyRef}
        {...restProps}
        {...restAttrs}
        prefixCls={prefixCls.value}
        direction={direction.value}
        virtual={mergedVirtual}
        itemHeight={itemHeight}
        itemRender={mergedItemRender}
        onScroll={(e: Event) => emit('scroll', e)}
        classNames={{ ...mergedClassNames.value, root: rootClassNames }}
        styles={mergedStyles.value}
      />
    )
  }
}, {
  name: 'AListy',
  inheritAttrs: false,
})

;(Listy as any).install = (app: App) => {
  app.component(Listy.name, Listy)
  return app
}

export default Listy
