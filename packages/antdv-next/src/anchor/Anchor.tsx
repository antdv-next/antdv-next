import type { Key } from '@v-c/util/dist/type'
import type { App, CSSProperties, SlotsType, VNodeChild } from 'vue'
import type { SemanticClassNamesType, SemanticStylesType } from '../_util/hooks'
import type { EmitsMap, SlotsDefineType } from '../_util/type.ts'
import type { AffixProps } from '../affix'
import type { ComponentBaseProps } from '../config-provider/context'
import type { AnchorLinkBaseProps } from './AnchorLink'
import { classNames } from '@v-c/util'
import canUseDom from '@v-c/util/dist/Dom/canUseDom'
import { filterEmpty } from '@v-c/util/dist/props-util'
import scrollIntoView from 'scroll-into-view-if-needed'
import { computed, defineComponent, nextTick, ref, shallowRef, toRaw, watch, watchEffect } from 'vue'
import getScroll from '../_util/getScroll'
import {
  useMergeSemantic,
  useScopeIdAttrs,
  useSemanticRootStyle,
  useToArr,
  useToProps,
} from '../_util/hooks'
import scrollTo from '../_util/scrollTo'
import { clsx, toPropsRefs } from '../_util/tools.ts'
import { Affix } from '../affix'
import { useComponentBaseConfig } from '../config-provider/context'
import useCSSVarCls from '../config-provider/hooks/useCSSVarCls'
import AnchorLink from './AnchorLink'
import { useAnchorProvider } from './context.ts'
import useStyle from './style'

export type AnchorContainer = HTMLElement | Window

export interface AnchorLinkItemProps extends AnchorLinkBaseProps {
  key: Key
  children?: AnchorLinkItemProps[]
}

const sharpMatcherRegex = /#([^\t\r\n\f\v]+)$/

interface Section {
  link: string
  top: number
}

export type AnchorDirection = 'vertical' | 'horizontal'

export interface AnchorSemanticClassNames {
  root?: string
  item?: string
  itemTitle?: string
  indicator?: string
}

export interface AnchorSemanticStyles {
  root?: CSSProperties
  item?: CSSProperties
  itemTitle?: CSSProperties
  indicator?: CSSProperties
}

export type AnchorClassNamesType = SemanticClassNamesType<AnchorProps, AnchorSemanticClassNames>

export type AnchorStylesType = SemanticStylesType<AnchorProps, AnchorSemanticStyles>

export interface AnchorProps extends ComponentBaseProps,
  /* @vue-ignore */
  AnchorEmitsProps {
  classes?: AnchorClassNamesType
  styles?: AnchorStylesType
  offsetTop?: number
  bounds?: number
  affix?: boolean | Omit<AffixProps, 'offsetTop' | 'target'>
  showInkInFixed?: boolean
  getContainer?: () => AnchorContainer
  /** Return customize highlight anchor */
  getCurrentAnchor?: (activeLink: string) => string
  /** Scroll to target offset value, if none, it's offsetTop prop value or 0. */
  targetOffset?: number
  items?: AnchorLinkItemProps[]
  direction?: AnchorDirection
  replace?: boolean
}

export type AnchorEmits = EmitsMap<{
  click: (e: MouseEvent, link: { title: VNodeChild, href: string }) => any
  change: (currentActiveLink: string) => any
}>

export interface AnchorEmitsProps {
  onClick?: AnchorEmits['click']
  onChange?: AnchorEmits['change']
}

export type AnchorSlots = SlotsDefineType<{
  item: (item: AnchorLinkItemProps) => any
}>

export interface AntAnchor {
  registerLink: (link: string, targetOffset?: number) => void
  unregisterLink: (link: string) => void
  activeLink: string | null
  scrollTo: (link: string, linkTargetOffset?: number) => void
  onClick: (e: MouseEvent, link: { title: VNodeChild, href: string }) => void
  direction: AnchorDirection
}

const defaultProps = {
  affix: true,
  direction: 'vertical',
} as any

function getDefaultContainer() {
  return window
}

function getOffsetTop(element: HTMLElement, container: AnchorContainer): number {
  if (!element.getClientRects().length) {
    return 0
  }

  const rect = element.getBoundingClientRect()

  if (rect.width || rect.height) {
    if (container === window) {
      return rect.top - element.ownerDocument!.documentElement!.clientTop
    }
    return rect.top - (container as HTMLElement).getBoundingClientRect().top
  }

  return rect.top
}
const Anchor = defineComponent<
  AnchorProps,
  AnchorEmits,
  string,
  SlotsType<AnchorSlots>
>(
  (props = defaultProps, { slots, emit, attrs }) => {
    const links = ref<string[]>([])
    // Register / unregister only read these plain copies: AnchorLink unregisters
    // from a watcher cleanup, which on unmount runs inside the parent's render
    // effect, where reading `links` before writing it would re-render the parent.
    let linkList: string[] = []
    const linkTargetOffsets: Record<string, number> = {}
    const activeLink = shallowRef()
    const _activeLink = shallowRef(activeLink.value)
    const activeLinkRef = computed({
      get: () => _activeLink.value,
      set: (val) => {
        _activeLink.value = val
      },
    })
    // Keeps the render from depending on which link is active
    const hasActiveLink = computed(() => !!activeLink.value)
    const rawActiveLink = shallowRef(activeLink.value)

    const wrapperRef = shallowRef<HTMLElement>()
    const scopeIdAttrs = useScopeIdAttrs()
    const spanLinkNode = shallowRef<HTMLSpanElement>()

    const animatingRef = shallowRef(false)
    const scrollRequestIdRef = shallowRef<(() => void) | null>(null)

    const {
      prefixCls,
      direction,
      class: contextClassName,
      style: contextStyle,
      classes: contextClassNames,
      styles: contextStyles,
      getTargetContainer,
    } = useComponentBaseConfig('anchor', props)
    const { direction: anchorDirection, classes, styles } = toPropsRefs(props, 'direction', 'classes', 'styles')
    const rootCls = useCSSVarCls(prefixCls)
    const [hashId, cssVarCls] = useStyle(prefixCls, rootCls)

    const getCurrentContainer = () => props?.getContainer?.() ?? getTargetContainer?.() ?? getDefaultContainer?.()

    const dependencyListItem = computed(() => JSON.stringify(links.value))

    const registerLink: AntAnchor['registerLink'] = (link, targetOffset) => {
      if (!linkList.includes(link)) {
        linkList = [...linkList, link]
        links.value = linkList
      }
      if (targetOffset !== undefined) {
        linkTargetOffsets[link] = targetOffset
      }
    }

    const unregisterLink: AntAnchor['unregisterLink'] = (link) => {
      linkList = linkList.filter(item => item !== link)
      links.value = linkList
      delete linkTargetOffsets[link]
    }

    const updateInk = () => {
      const linkNode = wrapperRef.value?.querySelector<HTMLElement>(`.${prefixCls.value}-link-title-active`)
      if (linkNode && spanLinkNode.value) {
        const { style: inkStyle } = spanLinkNode.value
        const horizontalAnchor = props.direction === 'horizontal'
        inkStyle.top = horizontalAnchor ? '' : `${linkNode.offsetTop + linkNode.clientHeight / 2}px`
        inkStyle.height = horizontalAnchor ? '' : `${linkNode.clientHeight}px`
        inkStyle.left = horizontalAnchor ? `${linkNode.offsetLeft}px` : ''
        inkStyle.width = horizontalAnchor ? `${linkNode.clientWidth}px` : ''
        if (horizontalAnchor) {
          scrollIntoView(linkNode, {
            scrollMode: 'if-needed',
            block: 'nearest',
          })
        }
      }
    }

    const getInternalCurrentAnchor = (_links: string[], _offsetTop = 0, _bounds = 5): string => {
      const linkSections: Section[] = []
      const container = getCurrentContainer()
      _links.forEach((link) => {
        const sharpLinkMatch = sharpMatcherRegex.exec(link?.toString())
        if (!sharpLinkMatch) {
          return
        }
        const target = document.getElementById(sharpLinkMatch[1]!)
        if (target) {
          const top = getOffsetTop(target, container)
          const linkOffsetTop = linkTargetOffsets[link] ?? _offsetTop
          if (top <= linkOffsetTop + _bounds) {
            linkSections.push({ link, top })
          }
        }
      })

      if (linkSections.length) {
        const maxSection = linkSections.reduce((prev, curr) => (curr.top > prev.top ? curr : prev))
        return maxSection.link
      }
      return ''
    }

    const setCurrentActiveLink = (link: string, forceTriggerChange = false) => {
      rawActiveLink.value = link

      // https://github.com/ant-design/ant-design/issues/30584
      const getCurrentAnchor = props.getCurrentAnchor
      const newLink = typeof getCurrentAnchor === 'function' ? getCurrentAnchor(link) : link
      const isSameLink = activeLinkRef.value === newLink

      if (isSameLink && !forceTriggerChange) {
        return
      }

      if (!isSameLink) {
        activeLink.value = newLink
        activeLinkRef.value = newLink
      }

      // onChange should respect the original link (which may caused by
      // window scroll or user click), not the new link
      emit('change', link)
    }

    const handleScroll = () => {
      if (animatingRef.value) {
        return
      }
      const currentActiveLink = getInternalCurrentAnchor(
        links.value,
        props.targetOffset !== undefined ? props.targetOffset : props.offsetTop || 0,
        props.bounds,
      )
      setCurrentActiveLink(currentActiveLink)
    }
    const handleScrollTo = (link: string, linkTargetOffset?: number) => {
      const { offsetTop, targetOffset } = props
      const previousRawActiveLink = rawActiveLink.value
      setCurrentActiveLink(link, previousRawActiveLink !== link)
      const sharpLinkMatch = sharpMatcherRegex.exec(link)
      if (!sharpLinkMatch) {
        return
      }
      const targetElement = document.getElementById(sharpLinkMatch[1]!)
      if (!targetElement) {
        return
      }

      if (animatingRef.value) {
        if (previousRawActiveLink === link) {
          return
        }
        scrollRequestIdRef.value?.()
      }

      const container = getCurrentContainer()
      const scrollTop = getScroll(container)
      const eleOffsetTop = getOffsetTop(targetElement, container)
      let y = scrollTop + eleOffsetTop
      const resolvedOffset = linkTargetOffset
        ?? (targetOffset !== undefined ? targetOffset : offsetTop || 0)
      y -= resolvedOffset

      const prefersReducedMotion = window.matchMedia?.('(prefers-reduced-motion: reduce)')
      animatingRef.value = true
      scrollRequestIdRef.value = scrollTo(y, {
        getContainer: getCurrentContainer,
        duration: prefersReducedMotion?.matches ? 0 : undefined,
        callback() {
          animatingRef.value = false
          scrollRequestIdRef.value = null
        },
      })
    }

    // =========== Merged Props for Semantic ==========
    const mergedProps = computed(() => {
      return {
        ...props,
        direction: anchorDirection.value,
      }
    })
    const contextStyleRoot = useSemanticRootStyle(contextStyle)
    const [mergedClassNames, mergedStyles] = useMergeSemantic<
      AnchorClassNamesType,
      AnchorStylesType,
      AnchorProps
    >(
      useToArr(contextClassNames, classes),
      useToArr(contextStyles, contextStyleRoot as any, styles),
      useToProps(mergedProps),
    )

    useAnchorProvider({
      unregisterLink,
      registerLink,
      scrollTo: handleScrollTo,
      onClick: (e, link) => {
        emit('click', e, link)
      },
      activeLink,
      classes: mergedClassNames,
      styles: mergedStyles,
      direction: anchorDirection,
    })

    watch(
      dependencyListItem,
      async (_n, _o, onCleanup) => {
        if (!canUseDom()) {
          return
        }
        await nextTick()
        const scrollContainer = getCurrentContainer()
        handleScroll()
        scrollContainer?.addEventListener('scroll', handleScroll)
        onCleanup(() => {
          scrollContainer?.removeEventListener('scroll', handleScroll)
        })
      },
      {
        immediate: true,
      },
    )

    // Keep watchEffect so reactive values read inside a stable `getCurrentAnchor`
    // callback stay tracked; pass the raw link to avoid remapping mapped results.
    watchEffect(() => {
      if (typeof props.getCurrentAnchor === 'function') {
        setCurrentActiveLink(rawActiveLink.value || '')
      }
    })
    watch(
      [() => props.direction, () => props.getCurrentAnchor, dependencyListItem, activeLink],
      async () => {
        await nextTick()
        updateInk()
      },
      {
        immediate: true,
      },
    )

    return () => {
      const rawProps = toRaw(props)
      const { rootClass, affix, showInkInFixed, offsetTop } = rawProps
      const wrapperClass = clsx(
        hashId.value,
        cssVarCls.value,
        rootCls.value,
        rootClass,
        `${prefixCls.value}-wrapper`,
        {
          [`${prefixCls.value}-wrapper-horizontal`]: anchorDirection.value === 'horizontal',
          [`${prefixCls.value}-rtl`]: direction.value === 'rtl',
        },
        (attrs as any).class,
        contextClassName.value,
        mergedClassNames.value?.root,
      )

      const anchorClass = classNames(prefixCls.value, {
        [`${prefixCls.value}-fixed`]: !affix && !showInkInFixed,
      })
      const inkClass = classNames(
        `${prefixCls.value}-ink`,
        mergedClassNames.value?.indicator,
        {
          [`${prefixCls.value}-ink-visible`]: hasActiveLink.value,
        },
      )

      const wrapperStyle = [
        {
          maxHeight: offsetTop ? `calc(100vh - ${offsetTop}px)` : '100vh',
        },
        mergedStyles.value.root,
        (attrs as any).style,
      ]

      const createNestedLink = (options?: AnchorLinkItemProps[]) => {
        return Array.isArray(options)
          ? options.map((item) => {
              const _item = filterEmpty(slots?.item?.(item)) || []
              return (
                <AnchorLink
                  replace={props.replace}
                  {...item}
                  title={_item.length ? _item as any : item.title}
                  key={item.key}
                >
                  {anchorDirection.value === 'vertical' && createNestedLink(item.children)}
                </AnchorLink>
              )
            })
          : null
      }

      const anchorContent = (
        <div {...scopeIdAttrs} ref={wrapperRef} class={wrapperClass} style={wrapperStyle}>
          <div class={anchorClass}>
            <span class={inkClass} ref={spanLinkNode} style={mergedStyles.value.indicator} />
            {createNestedLink(rawProps.items)}
          </div>
        </div>
      )
      const affixProps = affix && typeof affix === 'object' ? affix : undefined

      return (
        <>
          {affix
            ? (
                <Affix offsetTop={rawProps.offsetTop} target={getCurrentContainer} {...affixProps}>
                  {anchorContent}
                </Affix>
              )
            : anchorContent}
        </>
      )
    }
  },
  {
    name: 'AAnchor',
    inheritAttrs: false,
  },
)

;(Anchor as any).install = (app: App) => {
  app.component(Anchor.name!, Anchor)
}

export default Anchor
