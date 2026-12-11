import type { SlickProps as Settings } from '@v-c/slick'
import type { App, ButtonHTMLAttributes, CSSProperties, SlotsType } from 'vue'
import type { EmitsMap, VueNode } from '../_util/type.ts'
import type { ComponentBaseProps } from '../config-provider/context.ts'
import SlickCarousel from '@v-c/slick'
import { clsx } from '@v-c/util'
import { filterEmpty } from '@v-c/util/dist/props-util'
import { omit } from 'es-toolkit'
import { computed, defineComponent, onMounted, shallowRef, toRaw, watch } from 'vue'
import { getAttrStyleAndClass } from '../_util/hooks'
import { getSlotPropsFnRun } from '../_util/tools.ts'
import { devUseWarning, isDev } from '../_util/warning.ts'
import { useComponentBaseConfig } from '../config-provider/context.ts'
import defaultLocale from '../locale/en_US'
import useLocale from '../locale/useLocale'
import useStyle, { DotDuration } from './style'

export type CarouselEffect = 'scrollx' | 'fade'
export type DotPlacement = 'top' | 'bottom' | 'start' | 'end'
export interface CarouselProps extends
  Omit<Settings, 'prevArrow' | 'nextArrow' | 'dots' | 'className' | 'style' | 'dotsClass' | 'autoplay' | 'verticalSwiping' | 'onInit' | 'onReInit' | 'onEdge' | 'onSwipe' | 'onLazyLoad' | 'onLazyLoadError'>, ComponentBaseProps,
  /* @vue-ignore */
  CarouselEmitsProps {
  effect?: CarouselEffect
  id?: string
  slickGoTo?: number
  /** @deprecated Please use `dotPlacement` instead  */
  dotPosition?: DotPlacement | 'left' | 'right'
  dotPlacement?: DotPlacement
  dots?: boolean | { class?: string }
  waitForAnimate?: boolean
  autoplay?: boolean | { dotDuration?: boolean }
  prevArrow?: VueNode
  nextArrow?: VueNode
}

export interface CarouselSlots {
  default: () => any
  prevArrow: () => any
  nextArrow: () => any
}

export type CarouselEmits = EmitsMap<{
  init: NonNullable<Settings['onInit']>
  reInit: NonNullable<Settings['onReInit']>
  edge: NonNullable<Settings['onEdge']>
  swipe: NonNullable<Settings['onSwipe']>
  lazyLoad: NonNullable<Settings['onLazyLoad']>
  lazyLoadError: NonNullable<Settings['onLazyLoadError']>
}>
export interface CarouselEmitsProps {
  onInit?: CarouselEmits['init']
  onReInit?: CarouselEmits['reInit']
  onEdge?: CarouselEmits['edge']
  onSwipe?: CarouselEmits['swipe']
  onLazyLoad?: CarouselEmits['lazyLoad']
  onLazyLoadError?: CarouselEmits['lazyLoadError']
}

export interface CarouselRef {
  nativeElement: HTMLDivElement
  goTo: (slide: number, dontAnimate?: boolean) => void
  next: () => void
  prev: () => void
  autoPlay: (playType?: 'update' | 'leave' | 'blur') => void
  innerSlider: any
}

const omitKeys = [
  'dots',
  'arrows',
  'prevArrow',
  'nextArrow',
  'draggable',
  'waitForAnimate',
  'dotPosition',
  'dotPlacement',
  'vertical',
  'rootClass',
  'id',
  'autoplay',
  'autoplaySpeed',
  'rtl',
] as const satisfies readonly (keyof CarouselProps)[]

// `verticalSwiping` is always derived from `vertical`, so it is not a prop. Strip
// it from attrs to keep it from falling through to the root element.
const ignoredAttrKeys = ['verticalSwiping', 'vertical-swiping']

const dotsClass = 'slick-dots'

interface ArrowType extends
  /** @vue-ignore */ ButtonHTMLAttributes {
  currentSlide?: number
  slideCount?: number
}

const ArrowButton = defineComponent<ArrowType>(
  (_, { slots, attrs }) => {
    return () => {
      return (
        <button type="button" {...attrs}>
          {slots?.default?.()}
        </button>
      )
    }
  },
  {
    name: 'ArrowButton',
    inheritAttrs: false,
  },
)

const defaults = {
  dots: true,
  arrows: false,
  draggable: false,
  waitForAnimate: false,
  autoplay: false,
  autoplaySpeed: 3000,
  initialSlide: 0,
} as any

const Carousel = defineComponent<
  CarouselProps,
  CarouselEmits,
  string,
  SlotsType<CarouselSlots>
>(
  (props = defaults, { slots, emit, expose, attrs }) => {
    const mergedDotPlacement = computed(() => {
      const { dotPlacement, dotPosition } = props
      const placement: DotPlacement | 'left' | 'right' = dotPlacement ?? dotPosition ?? 'bottom'
      switch (placement) {
        case 'left':
          return 'start'
        case 'right':
          return 'end'
        default:
          return placement
      }
    })
    const mergedVertical = computed(() => props?.vertical ?? (mergedDotPlacement.value === 'start' || mergedDotPlacement.value === 'end'))
    const {
      prefixCls,
      direction,
      class: contextClassName,
      style: contextStyle,
    } = useComponentBaseConfig('carousel', props)
    const [contextLocale] = useLocale('Carousel', defaultLocale.Carousel)
    const slickRef = shallowRef()
    const nativeElementRef = shallowRef<HTMLDivElement>()

    const goTo = (slide: number, dontAnimate = false) => {
      slickRef.value?.slickGoTo?.(slide, dontAnimate)
    }
    expose({
      nativeElement: nativeElementRef,
      goTo,
      autoPlay: (playType: Parameters<CarouselRef['autoPlay']>[0]) => slickRef?.value?.innerSlider?.autoPlay?.(playType),
      next: () => slickRef?.value?.innerSlider?.slickNext?.(),
      prev: () => slickRef?.value?.innerSlider?.slickPrev?.(),
      innerSlider: computed(() => slickRef.value?.innerSlider),
    })

    const count = shallowRef(0)
    const isRTL = computed(() => (props?.rtl ?? direction.value === 'rtl') && !mergedVertical.value)

    // Only sync back to `initialSlide` when `initialSlide` / RTL changes, never when the
    // children count changes. Otherwise adding or removing a slide resets the carousel
    // back to the initial slide.
    // https://github.com/ant-design/ant-design/pull/58845
    const syncInitialSlide = () => {
      const { initialSlide = 0 } = props
      if (count.value > 0) {
        const newIndex = isRTL.value ? count.value - initialSlide - 1 : initialSlide
        goTo(newIndex, false)
      }
    }

    // `count` is only known after the first render, so the initial sync happens on mounted
    // to mirror React's effect running with the rendered children count already available.
    onMounted(syncInitialSlide)

    watch([() => props?.initialSlide, isRTL], syncInitialSlide)

    // ========================== Warn ==========================
    if (isDev) {
      const warning = devUseWarning('Carousel')

      warning.deprecated(!props?.dotPosition, 'dotPosition', 'dotPlacement')
    }
    const [hashId, cssVarCls] = useStyle(prefixCls)

    const onAttrs: Partial<Settings> = {
      onSwipe(...args) {
        emit('swipe', ...args)
      },
      onInit() {
        emit('init')
      },
      onEdge(...args) {
        emit('edge', ...args)
      },
      onReInit() {
        emit('reInit')
      },
      onLazyLoad(...args) {
        emit('lazyLoad', ...args)
      },
      onLazyLoadError() {
        emit('lazyLoadError')
      },
    }
    return () => {
      const rawProps = toRaw(props)
      const {
        dots,
        rootClass,
        autoplay,
        autoplaySpeed,
        id,
        arrows,
        draggable,
        waitForAnimate,
      } = rawProps
      const otherProps = omit(rawProps, omitKeys)
      const enableDots = !!dots
      const dsClass = clsx(
        dotsClass,
        `${dotsClass}-${mergedDotPlacement.value}`,
        typeof dots === 'boolean' ? false : dots?.class,
      )
      const { className: customClassName, style, restAttrs } = getAttrStyleAndClass(attrs)
      const newProps: Record<string, any> = {
        vertical: mergedVertical.value,
        className: clsx(customClassName, contextClassName.value),
        style: { ...contextStyle.value, ...style },
        autoplay: !!autoplay,
        ...otherProps,
      }

      if (newProps.effect === 'fade') {
        newProps.fade = true
      }
      // react-slick silently ignores unknown settings, but @v-c/slick leaks them
      // to the DOM through attrs fallthrough, so strip keys it does not declare.
      delete newProps.effect
      delete newProps.prefixCls
      delete newProps.slickGoTo
      const className = clsx(
        prefixCls.value,
        {
          [`${prefixCls.value}-rtl`]: isRTL.value,
          [`${prefixCls.value}-vertical`]: newProps.vertical,
        },
        hashId.value,
        cssVarCls.value,
        rootClass,
      )

      const mergedShowDuration
        = autoplay && (typeof autoplay === 'object' ? autoplay.dotDuration : false)

      const dotDurationStyle: CSSProperties = mergedShowDuration
        ? { [DotDuration]: `${autoplaySpeed}ms` }
        : {}
      const children = slots?.default?.()
      const childNodes = filterEmpty(children || []).filter(Boolean)
      if (count.value !== childNodes.length) {
        count.value = childNodes.length
      }

      const prevArrow = getSlotPropsFnRun(slots, rawProps, 'prevArrow')
      const nextArrow = getSlotPropsFnRun(slots, rawProps, 'nextArrow')
      return (
        <div ref={nativeElementRef} {...omit(restAttrs, ignoredAttrKeys)} class={className} id={id} style={dotDurationStyle}>
          <SlickCarousel
            ref={slickRef}
            {...onAttrs}
            {...newProps as any}
            dots={enableDots}
            dotsClass={dsClass}
            arrows={arrows}
            prevArrow={prevArrow ?? <ArrowButton aria-label={isRTL.value ? contextLocale.value.nextSlide : contextLocale.value.prevSlide} />}
            nextArrow={nextArrow ?? <ArrowButton aria-label={isRTL.value ? contextLocale.value.prevSlide : contextLocale.value.nextSlide} />}
            draggable={draggable}
            verticalSwiping={mergedVertical.value}
            autoplaySpeed={autoplaySpeed}
            waitForAnimate={waitForAnimate}
            rtl={isRTL.value}
          >
            {children}
          </SlickCarousel>
        </div>
      )
    }
  },
  {
    name: 'ACarousel',
    inheritAttrs: false,
  },
)
;(Carousel as any).install = (app: App) => {
  app.component(Carousel.name, Carousel)
}

export default Carousel
