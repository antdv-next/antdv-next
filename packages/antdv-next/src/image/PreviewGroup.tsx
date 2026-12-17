import type { PreviewGroupProps as VcPreviewGroupProps } from '@v-c/image'
import type { SlotsType } from 'vue'
import type { MaskType } from '../_util/hooks'
import type { EmptyEmit } from '../_util/type'
import type { DeprecatedPreviewConfig, ImageClassNamesType, ImageStylesType } from './index'
import {
  CloseOutlined,
  LeftOutlined,
  RightOutlined,
  RotateLeftOutlined,
  RotateRightOutlined,
  SwapOutlined,
  ZoomInOutlined,
  ZoomOutOutlined,
} from '@antdv-next/icons'
import { PreviewGroup as VcPreviewGroup } from '@v-c/image'
import { clsx } from '@v-c/util'
import { omit } from 'es-toolkit'
import { computed, defineComponent, toRaw } from 'vue'
import { getAttrStyleAndClass, useMergeSemantic, useToArr, useToProps } from '../_util/hooks'
import { toPropsRefs } from '../_util/tools'
import { reusableNode } from '../_util/vueNode'
import { useComponentBaseConfig } from '../config-provider/context'
import useCSSVarCls from '../config-provider/hooks/useCSSVarCls'
import useMergedPreviewConfig from './hooks/useMergedPreviewConfig'
import usePreviewConfig from './hooks/usePreviewConfig'
import useStyle from './style'

/** The toolbar is mounted again each time the preview opens, so its icons have to be reusable. */
export function getPreviewIcons(rtl = false) {
  return {
    rotateLeft: reusableNode(<RotateLeftOutlined />),
    rotateRight: reusableNode(<RotateRightOutlined />),
    zoomIn: reusableNode(<ZoomInOutlined />),
    zoomOut: reusableNode(<ZoomOutOutlined />),
    close: reusableNode(<CloseOutlined />),
    left: reusableNode(rtl ? <RightOutlined /> : <LeftOutlined />),
    right: reusableNode(rtl ? <LeftOutlined /> : <RightOutlined />),
    flipX: reusableNode(<SwapOutlined />),
    flipY: reusableNode(<SwapOutlined rotate={90} />),
  }
}

type OriginPreviewConfig = NonNullable<Exclude<VcPreviewGroupProps['preview'], boolean>>

export type GroupPreviewConfig = OriginPreviewConfig
  & DeprecatedPreviewConfig & {
    /** @deprecated Use `onOpenChange` instead */
    onVisibleChange?: (visible: boolean, prevVisible: boolean, current: number) => void
    mask?: MaskType
  }

export interface PreviewGroupProps extends
  Omit<VcPreviewGroupProps, 'preview' | 'styles'> {
  preview?: boolean | GroupPreviewConfig
  classes?: ImageClassNamesType
  styles?: ImageStylesType
}

export interface PreviewGroupSlots {
  default?: () => any
  countRender?: (...args: Parameters<NonNullable<OriginPreviewConfig['countRender']>>) => any
  actionsRender?: (...args: Parameters<NonNullable<OriginPreviewConfig['actionsRender']>>) => any
}

const InternalPreviewGroup = defineComponent<
  PreviewGroupProps,
  EmptyEmit,
  string,
  SlotsType<PreviewGroupSlots>
>(
  (props, { attrs, slots }) => {
    // =============================== MISC ===============================
    const {
      getPrefixCls,
      getPopupContainer: getContextPopupContainer,
      direction,
      preview: contextPreview,
      classes: contextClassNames,
      styles: contextStyles,
    } = useComponentBaseConfig('image', undefined, ['preview'])
    const { preview, classes, styles } = toPropsRefs(props, 'preview', 'classes', 'styles')

    const prefixCls = computed(() => getPrefixCls('image', props.previewPrefixCls))
    const previewPrefixCls = computed(() => `${prefixCls.value}-preview`)

    // ============================== Style ===============================
    const rootCls = useCSSVarCls(prefixCls)
    const [hashId, cssVarCls] = useStyle(prefixCls, rootCls)

    const mergedRootClassName = computed(() => clsx(hashId.value, cssVarCls.value, rootCls.value))

    // ============================= Preview ==============================
    const previewConfigCtx = usePreviewConfig(preview)
    const previewConfig = computed(() => previewConfigCtx.value?.[0])
    const previewRootClassName = computed(() => previewConfigCtx.value?.[1])
    const previewMaskClassName = computed(() => previewConfigCtx.value?.[2])
    const contextPreviewConfigCtx = usePreviewConfig(contextPreview)
    const contextPreviewConfig = computed(() => contextPreviewConfigCtx.value?.[0])
    const contextPreviewRootClassName = computed(() => contextPreviewConfigCtx.value?.[1])
    const contextPreviewMaskClassName = computed(() => contextPreviewConfigCtx.value?.[2])

    // ============================ Semantics =============================
    const memoizedIcons = computed(() => getPreviewIcons(direction.value === 'rtl'))

    const mergedPreview = useMergedPreviewConfig(
      // Preview config
      previewConfig as any,
      contextPreviewConfig as any,

      // MISC
      prefixCls,
      mergedRootClassName,
      getContextPopupContainer,
      memoizedIcons,
    )

    const mergedMask = computed(() => mergedPreview.value?.mask)
    const blurClassName = computed(() => mergedPreview.value?.blurClassName)

    // =========== Merged Props for Semantic ===========
    const mergedProps = computed(() => {
      return {
        ...props,
      } as PreviewGroupProps
    })

    const [mergedClassNames, mergedStyles] = useMergeSemantic<
      ImageClassNamesType,
      ImageStylesType,
      PreviewGroupProps
    >(
      useToArr(
        contextClassNames,
        classes,
        computed(() => {
          return {
            cover: clsx(contextPreviewMaskClassName.value, previewMaskClassName.value),
            popup: {
              root: clsx(contextPreviewRootClassName.value, previewRootClassName.value),
              mask: clsx(
                {
                  [`${prefixCls.value}-preview-mask-hidden`]: !mergedMask.value,
                },
                blurClassName.value,
              ),
            },
          }
        }),
      ),
      useToArr(
        contextStyles,
        styles,
      ),
      useToProps(mergedProps),
      computed(() => {
        return {
          popup: {
            _default: 'root',
          },
        }
      }),
    )
    return () => {
      const otherProps = omit(toRaw(props), ['previewPrefixCls', 'preview', 'classNames', 'classes', 'styles'])
      const { className, style, restAttrs } = getAttrStyleAndClass(attrs)
      return (
        <VcPreviewGroup
          {...restAttrs}
          class={className}
          style={style}
          preview={mergedPreview.value}
          previewPrefixCls={previewPrefixCls.value}
          icons={memoizedIcons.value}
          {...otherProps}
          classNames={mergedClassNames.value}
          styles={mergedStyles.value as any}
          v-slots={slots}
        />
      )
    }
  },
  {
    name: 'AImagePreviewGroup',
    inheritAttrs: false,
  },
)

export default InternalPreviewGroup
