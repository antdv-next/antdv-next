import type { App, CSSProperties } from 'vue'
import type { Orientation, SemanticClassNamesType, SemanticStylesType } from '../_util/hooks'
import type { ComponentBaseProps } from '../config-provider/context.ts'
import type { SizeType } from '../config-provider/SizeContext.tsx'
import { classNames } from '@v-c/util'
import { filterEmpty } from '@v-c/util/dist/props-util'
import { computed, defineComponent, shallowRef, toRaw, toRef } from 'vue'
import { pureAttrs, useMergeSemantic, useOrientation, useSemanticRootStyle, useToArr } from '../_util/hooks'
import { toPropsRefs } from '../_util/tools.ts'
import { useComponentBaseConfig } from '../config-provider/context.ts'
import { useSize } from '../config-provider/hooks/useSize.ts'
import useVariant from '../form/hooks/useVariant'
import useStyle from './style'

export type TitlePlacement
  = | 'left'
    | 'right'
    | 'center'
    | 'start'
    | 'end'

const titlePlacementList = ['left', 'right', 'center', 'start', 'end']

export type DividerSemanticName = keyof DividerSemanticClassNames & keyof DividerSemanticStyles

export interface DividerSemanticClassNames {
  root?: string
  rail?: string
  content?: string
}

export interface DividerSemanticStyles {
  root?: CSSProperties
  rail?: CSSProperties
  content?: CSSProperties
}

export type DividerClassNamesType = SemanticClassNamesType<DividerProps, DividerSemanticClassNames>

export type DividerStylesType = SemanticStylesType<DividerProps, DividerSemanticStyles>

export interface DividerProps extends ComponentBaseProps {
  /**  @deprecated please use `orientation` */
  type?: Orientation
  /**
   * @default center
   */
  orientation?: Orientation
  vertical?: boolean
  titlePlacement?: TitlePlacement
  /** @deprecated please use `styles.content.margin` */
  orientationMargin?: string | number
  dashed?: boolean
  /**
   * @default solid
   */
  variant?: 'dashed' | 'dotted' | 'solid'
  size?: SizeType
  plain?: boolean
  classes?: DividerClassNamesType
  styles?: DividerStylesType
}

export interface DividerRef {
  nativeElement: HTMLDivElement
}

const defaultProps = {
  orientation: 'center',
  type: 'horizontal',
  orientationMargin: undefined,
} as any
const Divider = defineComponent<DividerProps>(
  (props = defaultProps, { slots, attrs, expose }) => {
    const {
      class: contextClassName,
      style: contextStyle,
      classes: contextClassNames,
      styles: contextStyles,
      direction,
      prefixCls,
    } = useComponentBaseConfig('divider', props)
    const { type, vertical, orientation, classes, styles, size } = toPropsRefs(props, 'orientation', 'vertical', 'type', 'classes', 'styles', 'size')
    const [variant] = useVariant('divider', toRef(() => props.variant), {
      variants: ['dashed', 'dotted', 'solid'],
      defaultVariant: 'solid',
    })
    const [hashId, cssVarCls] = useStyle(prefixCls)
    const sizeFullName = useSize(size)
    const validTitlePlacement = computed(() => titlePlacementList.includes(orientation.value || ''))
    const mergedTitlePlacement = computed<'start' | 'end' | 'center'>(() => {
      const placement = props?.titlePlacement ?? (validTitlePlacement.value ? (orientation.value as TitlePlacement) : 'center')
      if (placement === 'left') {
        return direction.value === 'rtl' ? 'end' : 'start'
      }
      if (placement === 'right') {
        return direction.value === 'rtl' ? 'start' : 'end'
      }
      return placement
    })

    const hasMarginStart = computed(() => mergedTitlePlacement.value === 'start' && props.orientationMargin != null)
    const hasMarginEnd = computed(() => mergedTitlePlacement.value === 'end' && props.orientationMargin != null)
    const [mergedOrientation, mergedVertical] = useOrientation(orientation, vertical, type)

    // ========================= Semantic =========================
    const mergedProps = computed(() => {
      return {
        ...props,
        variant: variant.value,
        orientation: mergedOrientation.value,
        titlePlacement: mergedTitlePlacement.value,
        size: sizeFullName.value,
      }
    })

    const contextStyleRoot = useSemanticRootStyle(contextStyle)

    const [mergedClassNames, mergedStyles] = useMergeSemantic<DividerClassNamesType, DividerStylesType, DividerProps>(
      useToArr(contextClassNames, classes),
      useToArr(contextStyles, contextStyleRoot as any, styles),
      computed(() => {
        return {
          props: mergedProps.value,
        }
      }),
    )
    const memoizedOrientationMargin = computed(() => {
      const orientationMargin = props.orientationMargin
      if (typeof orientationMargin === 'number') {
        return `${orientationMargin}px`
      }
      if (/^\d+$/.test(orientationMargin!)) {
        return `${Number(orientationMargin)}px`
      }
      return orientationMargin!
    })

    const nativeElementRef = shallowRef<HTMLDivElement>()
    expose({
      nativeElement: nativeElementRef,
    })

    return () => {
      const rawProps = toRaw(props)
      const mergedVariant = variant.value
      const {
        dashed,
        plain,
        rootClass,
      } = rawProps
      const children = filterEmpty(slots?.default?.())
      const hasChildren = children.length > 0
      const railCls = `${prefixCls.value}-rail`
      const classString = classNames(
        prefixCls.value,
        contextClassName?.value,
        hashId.value,
        cssVarCls.value,
        `${prefixCls.value}-${mergedOrientation.value}`,
        {
          [`${prefixCls.value}-with-text`]: hasChildren,
          [`${prefixCls.value}-with-text-${mergedTitlePlacement.value}`]: hasChildren,
          [`${prefixCls.value}-dashed`]: !!dashed,
          [`${prefixCls.value}-${mergedVariant}`]: mergedVariant !== 'solid',
          [`${prefixCls.value}-plain`]: !!plain,
          [`${prefixCls.value}-rtl`]: direction.value === 'rtl',
          [`${prefixCls.value}-no-default-orientation-margin-start`]: hasMarginStart.value,
          [`${prefixCls.value}-no-default-orientation-margin-end`]: hasMarginEnd.value,
          [`${prefixCls.value}-md`]: sizeFullName.value === 'medium' || sizeFullName.value === 'middle',
          [`${prefixCls.value}-sm`]: sizeFullName.value === 'small',
          [railCls]: !hasChildren,
          [mergedClassNames.value.rail as string]: mergedClassNames.value.rail && !hasChildren,
        },
        rootClass,
        (attrs as any).class,
        mergedClassNames.value.root,
      )
      const innerStyle: CSSProperties = {
        marginInlineStart: hasMarginStart.value ? memoizedOrientationMargin.value : undefined,
        marginInlineEnd: hasMarginEnd.value ? memoizedOrientationMargin.value : undefined,
      }
      return (
        <div
          ref={nativeElementRef}
          class={classString}
          style={[
            mergedStyles.value.root,
            hasChildren ? {} : mergedStyles.value.rail,
            (attrs as any).style,
          ]}
          {...pureAttrs(attrs)}
          role="separator"
        >
          {hasChildren && !mergedVertical.value && (
            <>
              <div
                class={classNames(railCls, `${railCls}-start`, mergedClassNames.value.rail)}
                style={mergedStyles.value.rail}
              />
              <span
                class={classNames(
                  `${prefixCls.value}-inner-text`,
                  mergedClassNames.value.content,
                )}
                style={[innerStyle, mergedStyles.value.content]}
              >
                {children}
              </span>

              <div
                class={classNames(railCls, `${railCls}-end`, mergedClassNames.value.rail)}
                style={mergedStyles.value.rail}
              />
            </>
          )}
        </div>
      )
    }
  },
  {
    name: 'ADivider',
    inheritAttrs: false,
  },
)

  ; (Divider as any).install = (app: App) => {
  app.component(Divider.name, Divider)
}

export default Divider
