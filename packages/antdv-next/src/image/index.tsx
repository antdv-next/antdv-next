import type { ImageProps as VcImageProps } from '@v-c/image'
import type { App, CSSProperties, SlotsType } from 'vue'
import type { MaskType, SemanticClassNamesType, SemanticStylesType } from '../_util/hooks'
import type { EmitsMap, VueNode } from '../_util/type'
import type { PreviewGroupProps } from './PreviewGroup'
import VcImage from '@v-c/image'
import { clsx } from '@v-c/util'
import pickAttrs from '@v-c/util/dist/pickAttrs'
import { getStylePxValue } from '@v-c/util/dist/props-util'
import { omit } from 'es-toolkit'
import { computed, defineComponent, ref, toRaw } from 'vue'
import { getAttrStyleAndClass, useMergeSemantic, useSemanticRootStyle, useToArr, useToProps } from '../_util/hooks'
import { isRenderable } from '../_util/is'
import { getSlotPropsFnRun, toPropsRefs } from '../_util/tools'
import { devUseWarning, isDev } from '../_util/warning'
import { useComponentBaseConfig } from '../config-provider/context'
import useCSSVarCls from '../config-provider/hooks/useCSSVarCls'
import useMergedPreviewConfig from './hooks/useMergedPreviewConfig'
import usePreviewConfig from './hooks/usePreviewConfig'
import PreviewGroup, { getPreviewIcons } from './PreviewGroup'

import useStyle from './style'

type OriginPreviewConfig = NonNullable<Exclude<VcImageProps['preview'], boolean>>

export interface DeprecatedPreviewConfig {
  /** @deprecated Use `open` instead */
  visible?: boolean
  /** @deprecated Use `classNames.root` instead */
  rootClass?: string
  /**
   * @deprecated This has been removed.
   * Preview will always be rendered after show.
   */
  forceRender?: boolean
  /**
   * @deprecated This has been removed.
   * Preview will always be rendered after show.
   */
  destroyOnClose?: boolean
  /** @deprecated Use `actionsRender` instead */
  toolbarRender?: OriginPreviewConfig['actionsRender']
}

export type ImageSemanticName = keyof ImageSemanticClassNames & keyof ImageSemanticStyles

export interface ImageSemanticClassNames {
  root?: string
  image?: string
  cover?: string
}

export interface ImageSemanticStyles {
  root?: CSSProperties
  image?: CSSProperties
  cover?: CSSProperties
}

export type ImagePopupSemanticName = keyof ImagePopupSemanticClassNames
  & keyof ImagePopupSemanticStyles

export interface ImagePopupSemanticClassNames {
  root?: string
  mask?: string
  body?: string
  footer?: string
  actions?: string
  /**
   * ant-design 6.4.0 #57263: close-button class names.
   * Matches `@v-c/image` Preview's `classNames.close`, which is what the
   * VcPreviewGroup forwards through.
   */
  close?: string
}

export interface ImagePopupSemanticStyles {
  root?: CSSProperties
  mask?: CSSProperties
  body?: CSSProperties
  footer?: CSSProperties
  actions?: CSSProperties
  close?: CSSProperties
}

export type ImageClassNamesType = SemanticClassNamesType<
  ImageProps,
  ImageSemanticClassNames,
  { popup?: ImagePopupSemanticClassNames }
>

export type ImageStylesType = SemanticStylesType<
  ImageProps,
  ImageSemanticStyles,
  { popup?: ImagePopupSemanticStyles }
>
export type PreviewConfig = OriginPreviewConfig
  & DeprecatedPreviewConfig & {
    /** @deprecated Use `onOpenChange` instead */
    onVisibleChange?: (visible: boolean, prevVisible: boolean) => void
    /** @deprecated Use `classNames.cover` instead */
    maskClassName?: string
    mask?: MaskType | VueNode
  }
export interface ImageProps extends Omit<
  VcImageProps,
'preview' | 'classNames' | 'styles' | 'rootClassName' | 'onError' | 'onClick'
>,
  /* @vue-ignore */
  ImageEmitsProps {
  preview?: boolean | PreviewConfig
  /** @deprecated Use `styles.root` instead */
  wrapperStyle?: CSSProperties
  classes?: ImageClassNamesType
  styles?: ImageStylesType
  rootClass?: string
}

export type ImageEmits = EmitsMap<{
  error: NonNullable<VcImageProps['onError']>
  click: NonNullable<VcImageProps['onClick']>
}>
export interface ImageEmitsProps {
  onError?: ImageEmits['error']
  onClick?: ImageEmits['click']
}

export interface ImageSlots {
  placeholder?: () => any
  imageRender?: (...args: Parameters<NonNullable<OriginPreviewConfig['imageRender']>>) => any
  cover?: () => any
  actionsRender?: (...args: Parameters<NonNullable<OriginPreviewConfig['actionsRender']>>) => any
}
const Image = defineComponent<
  ImageProps,
  ImageEmits,
  string,
  SlotsType<ImageSlots>
>(
  (props, { slots, emit, attrs }) => {
    const { preview, classes, styles } = toPropsRefs(props, 'preview', 'classes', 'styles')
    // =============================== MISC ===============================
    // Context
    const {
      getPopupContainer: getContextPopupContainer,
      class: contextClassName,
      style: contextStyle,
      preview: contextPreview,
      styles: contextStyles,
      classes: contextClassNames,
      fallback: contextFallback,
      prefixCls,
    } = useComponentBaseConfig(
      'image',
      props,
      ['preview', 'fallback'],
    )

    // ============================= Warning ==============================
    if (isDev) {
      const warning = devUseWarning('Image')
      warning.deprecated(!props.wrapperStyle, 'wrapperStyle', 'styles.root')
    }

    // ============================== Styles ==============================
    const rootCls = useCSSVarCls(prefixCls)
    const [hashId, cssVarCls] = useStyle(prefixCls, rootCls)

    const mergedRootClassName = computed(() => clsx(props.rootClass, hashId.value, cssVarCls.value, rootCls.value))

    // ============================= Preview ==============================
    const usePreviewConfig_ = usePreviewConfig(preview)
    const useContextPreviewConfig_ = usePreviewConfig(contextPreview)
    const previewConfig = computed(() => usePreviewConfig_.value[0])
    const previewMaskClassName = computed(() => usePreviewConfig_.value[2])
    const previewRootClassName = computed(() => usePreviewConfig_.value[1])
    const contextPreviewConfig = computed(() => useContextPreviewConfig_.value[0])
    const contextPreviewMaskClassName = computed(() => useContextPreviewConfig_.value[2])
    const contextPreviewRootClassName = computed(() => useContextPreviewConfig_.value[1])

    const mergedPreviewConfig = useMergedPreviewConfig(
      // Preview config
      previewConfig as any,
      contextPreviewConfig as any,

      // MISC
      prefixCls,
      mergedRootClassName,
      getContextPopupContainer,
      computed(() => getPreviewIcons()),

      ref(true),
    )

    // =========== Merged Props for Semantic ===========
    const mergedProps = computed(() => {
      return {
        ...props,
        preview: mergedPreviewConfig.value,
      } as ImageProps
    })
    // ============================= Semantic =============================
    const mergedLegacyClassNames = computed(() => {
      return {
        cover: clsx(contextPreviewMaskClassName.value, previewMaskClassName.value),
        popup: { root: clsx(contextPreviewRootClassName.value, previewRootClassName.value) },
      }
    })

    const mergedMask = computed(() => mergedPreviewConfig?.value?.mask)
    const blurClassName = computed(() => mergedPreviewConfig?.value?.blurClassName)
    const mergedPopupClassNames = computed(() => {
      return {
        mask: clsx(
          {
            [`${prefixCls.value}-preview-mask-hidden`]: !mergedMask.value,
          },
          blurClassName.value,
        ),
      }
    })

    // The legacy inline `style` of Image targets the `img` node, not the root wrapper.
    const contextImageStyle = useSemanticRootStyle(contextStyle, 'image')
    const imageStyle = useSemanticRootStyle(
      computed(() => (attrs as any).style as CSSProperties | undefined),
      'image',
    )

    const [mergedClassNames, mergedStyles] = useMergeSemantic<
      ImageClassNamesType,
      ImageStylesType,
      ImageProps
    >(
      useToArr(contextClassNames, classes, mergedLegacyClassNames, computed(() => ({ popup: mergedPopupClassNames.value }))),
      useToArr(contextStyles, computed(() => ({ root: props.wrapperStyle })), contextImageStyle as any, styles, imageStyle as any),
      useToProps(mergedProps),
      computed(() => {
        return {
          popup: { _default: 'root' },
        }
      }),
    )
    return () => {
      const mergedFallback = props.fallback ?? contextFallback.value
      const placeholder = getSlotPropsFnRun(slots, props, 'placeholder', false)
      const { className, restAttrs } = getAttrStyleAndClass(attrs)
      const mergedClassName = clsx(className, hashId.value, contextClassName.value)

      const { image: mergedImageStyle, ...restMergedStyles } = mergedStyles.value

      // Without `src` VcImage goes straight to the error status and drops the placeholder,
      // so render it here. `true` stands for the default placeholder of VcImage.
      if (!props.src && placeholder !== true && isRenderable(placeholder)) {
        return (
          <div
            {...pickAttrs(restAttrs, { aria: true, data: true })}
            class={clsx(prefixCls.value, mergedRootClassName.value, mergedClassNames.value.root, mergedClassName)}
            style={{
              width: getStylePxValue(props.width),
              height: getStylePxValue(props.height),
              ...restMergedStyles.root,
            }}
            aria-busy="true"
          >
            <div class={`${prefixCls.value}-placeholder`}>{placeholder}</div>
          </div>
        )
      }

      const otherProps = omit(toRaw(props), [
        'prefixCls',
        'preview',
        'styles',
        'classes',
        'rootClass',
        'wrapperStyle',
        'fallback',
      ])

      const onEvents = {
        onError: (e: Event) => {
          emit('error', e)
        },
        onClick: (e: Event) => {
          emit('click', e as MouseEvent)
        },
      } as Pick<VcImageProps, 'onError' | 'onClick'>
      // Merge slots into a copy instead of mutating the computed value, which is
      // `null` when preview is disabled.
      const mergedPreviewConfigValue = mergedPreviewConfig.value
      const mergedPreviewConfigWithSlots = mergedPreviewConfigValue
        ? {
            ...mergedPreviewConfigValue,
            ...(slots?.imageRender ? { imageRender: slots.imageRender } : {}),
            ...(slots?.actionsRender ? { actionsRender: slots.actionsRender } : {}),
            ...(slots?.cover && (mergedPreviewConfigValue.mask || typeof mergedPreviewConfigValue.mask === 'boolean')
              ? { cover: slots.cover() }
              : {}),
          }
        : mergedPreviewConfigValue
      // ============================== Render ==============================
      return (
        <VcImage
          {...restAttrs}
          prefixCls={prefixCls.value}
          preview={(mergedPreviewConfigWithSlots || false) as any}
          rootClassName={mergedRootClassName.value}
          class={mergedClassName}
          style={mergedImageStyle}
          fallback={mergedFallback}
          {...omit(otherProps, ['placeholder'])}
          {...onEvents}
          placeholder={placeholder}
          classNames={mergedClassNames.value}
          styles={restMergedStyles}
        />
      )
    }
  },
  {
    name: 'AImage',
    inheritAttrs: false,
  },
)

;(Image as any).install = (app: App) => {
  app.component(Image.name, Image)
  app.component(PreviewGroup.name, PreviewGroup)
}

;(Image as any).PreviewGroup = PreviewGroup

export default Image as typeof Image & {
  PreviewGroup: typeof PreviewGroup
}

export const ImagePreviewGroup = PreviewGroup

export type ImagePreviewGroupProps = PreviewGroupProps
