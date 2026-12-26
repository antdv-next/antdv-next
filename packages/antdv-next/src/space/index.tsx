import type { App, CSSProperties, SlotsType } from 'vue'
import type { Orientation, SemanticClassNamesType, SemanticStylesType } from '../_util/hooks'
import type { EmptyEmit, VueNode } from '../_util/type.ts'
import type { ComponentBaseProps } from '../config-provider/context.ts'
import type { SizeType } from '../config-provider/SizeContext'
import { classNames } from '@v-c/util'
import { filterEmpty } from '@v-c/util/dist/props-util'
import { computed, defineComponent, Fragment, toRaw } from 'vue'
import { isPresetSize, isValidGapNumber } from '../_util/gapSize.ts'
import { pureAttrs, useMergeSemantic, useOrientation, useSemanticRootStyle, useToArr, useToProps } from '../_util/hooks'
import { getSlotPropFn, toPropsRefs } from '../_util/tools.ts'
import { cloneIfVNode } from '../_util/vueNode.ts'
import { useComponentBaseConfig } from '../config-provider/context.ts'
import Addon from './Addon.tsx'
import Compact from './Compact.tsx'
import useStyle from './style'

export type SpaceSize = SizeType | number

export type SpaceSemanticName = keyof SpaceSemanticClassNames & keyof SpaceSemanticStyles

export interface SpaceSemanticClassNames {
  root?: string
  item?: string
  separator?: string
}

export interface SpaceSemanticStyles {
  root?: CSSProperties
  item?: CSSProperties
  separator?: CSSProperties
}

export type SpaceClassNamesType = SemanticClassNamesType<SpaceProps, SpaceSemanticClassNames>

export type SpaceStylesType = SemanticStylesType<SpaceProps, SpaceSemanticStyles>

export interface SpaceProps extends ComponentBaseProps {
  size?: SpaceSize | [SpaceSize, SpaceSize]
  /** @deprecated please use `orientation` instead */
  direction?: Orientation
  orientation?: Orientation
  vertical?: boolean
  align?: 'start' | 'end' | 'center' | 'baseline' | 'stretch'
  separator?: VueNode
  wrap?: boolean
  classes?: SpaceClassNamesType
  styles?: SpaceStylesType
}

const defaultSizeProps = {
  size: undefined,
  direction: 'horizontal',
} as any

export interface SpaceSlots {
  default?: () => any
  separator?: () => any
}

/** What Vue renders as a comment or as blank text, for values that did not pass through a slot */
function isRenderedNode(node: any) {
  return node !== null && node !== undefined && typeof node !== 'boolean' && (typeof node !== 'string' || !!node.trim())
}

const InternalSpace = defineComponent<
  SpaceProps,
  EmptyEmit,
  string,
  SlotsType<SpaceSlots>
>(
  (props = defaultSizeProps, { slots, attrs }) => {
    const {
      prefixCls,
      direction: directionConfig,
      size: contextSize,
      class: contextClassName,
      style: contextStyle,
      classes: contextClassNames,
      styles: contextStyles,
    } = useComponentBaseConfig('space', props, ['size'])
    const {
      orientation,
      vertical,
      direction,
      size,
      align,
      classes,
      styles,
    } = toPropsRefs(props, 'orientation', 'vertical', 'direction', 'size', 'align', 'classes', 'styles')
    const [mergedOrientation, mergedVertical] = useOrientation(orientation, vertical, direction)

    const sizes = computed(() => {
      const _size = size.value ?? contextSize.value ?? 'small'
      return Array.isArray(_size) ? _size : ([_size, _size] as const)
    })
    const isPresetVerticalSize = computed(() => isPresetSize(sizes.value?.[1]))
    const isPresetHorizontalSize = computed(() => isPresetSize(sizes.value?.[0]))
    const isValidVerticalSize = computed(() => isValidGapNumber(sizes.value?.[1]))
    const isValidHorizontalSize = computed(() => isValidGapNumber(sizes.value?.[0]))
    const mergedAlign = computed(() => align.value === undefined && !mergedVertical.value ? 'center' : align.value)
    const [hashId, cssVarCls] = useStyle(prefixCls)

    // =========== Merged Props for Semantic ==========
    const mergedProps = computed(() => {
      return {
        ...props,
        orientation: mergedOrientation.value,
        align: mergedAlign.value,
      }
    })

    const contextStyleRoot = useSemanticRootStyle(contextStyle)

    const [mergedClassNames, mergedStyles] = useMergeSemantic<
      SpaceClassNamesType,
      SpaceStylesType,
      SpaceProps
    >(
      useToArr(contextClassNames, classes),
      useToArr(contextStyles, contextStyleRoot as any, styles),
      useToProps(mergedProps),
    )

    return () => {
      const rawProps = toRaw(props)
      const verticalSize = sizes.value?.[1]
      const horizontalSize = sizes.value?.[0]
      const cls = classNames(
        prefixCls.value,
        contextClassName.value,
        hashId.value,
        `${prefixCls.value}-${mergedOrientation.value}`,
        {
          [`${prefixCls.value}-rtl`]: directionConfig.value === 'rtl',
          [`${prefixCls.value}-align-${mergedAlign.value}`]: mergedAlign.value,
          [`${prefixCls.value}-gap-row-${verticalSize}`]: isPresetVerticalSize.value,
          [`${prefixCls.value}-gap-col-${horizontalSize}`]: isPresetHorizontalSize.value,
        },
        (attrs as any).class,
        rawProps.rootClass,
        cssVarCls.value,
        mergedClassNames.value.root,
      )
      const childNodes = filterEmpty(slots?.default?.())
      const itemClassName = classNames(
        `${prefixCls.value}-item`,
        mergedClassNames.value.item,
      )
      const renderSeparator = getSlotPropFn(slots, props, 'separator')
      // Plain nodes instead of a component per item: its content comes from a slot, so it would
      // render again with every render of Space anyway.
      const nodes = childNodes.map((child, i) => {
        const children = filterEmpty(child)
        if (children.length === 0) {
          return null
        }
        const separator = i < childNodes.length - 1 ? filterEmpty(renderSeparator()).filter(isRenderedNode) : []
        return (
          <Fragment key={child?.key || `${prefixCls.value}-item-${i}`}>
            <div class={itemClassName} style={mergedStyles.value.item}>
              {children}
            </div>
            {!!separator.length && (
              <span
                class={[`${prefixCls.value}-item-separator`, mergedClassNames.value.separator]}
                style={mergedStyles.value.separator}
              >
                {/* Passed as a prop it is the same vnode for every item */}
                {cloneIfVNode(separator)}
              </span>
            )}
          </Fragment>
        )
      })

      // =========================== Render ===========================
      if (childNodes.length === 0) {
        return null
      }
      const gapStyle: CSSProperties = {}
      if (rawProps.wrap) {
        gapStyle.flexWrap = 'wrap'
      }
      if (!isPresetHorizontalSize.value && isValidHorizontalSize.value) {
        gapStyle.columnGap = typeof horizontalSize === 'number' ? `${horizontalSize}px` : horizontalSize
      }
      if (!isPresetVerticalSize.value && isValidVerticalSize.value) {
        gapStyle.rowGap = typeof verticalSize === 'number' ? `${verticalSize}px` : verticalSize
      }
      return (
        <div
          class={cls}
          style={[gapStyle, mergedStyles.value.root, (attrs as any).style]}
          {...pureAttrs(attrs)}
        >
          {nodes}
        </div>
      )
    }
  },
  {
    name: 'ASpace',
    inheritAttrs: false,
  },
)

const Space = InternalSpace

;(Space as any).install = (app: App) => {
  app.component(InternalSpace.name, Space)
  app.component(Compact.name, Compact)
  app.component(Addon.name, Addon)
}

export default Space
export const SpaceCompact = Compact
export const SpaceAddon = Addon

export type { SpaceCompactProps, SpaceCompactRef } from './Compact.tsx'
