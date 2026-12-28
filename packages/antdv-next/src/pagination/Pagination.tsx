import type { PaginationProps as VcPaginationProps } from '@v-c/pagination'
import type { App, SlotsType } from 'vue'
import type { VueNode } from '../_util/type'
import type {
  PaginationClassNamesType,
  PaginationEmits,
  PaginationProps,
  PaginationSlots,
  PaginationStylesType,
} from './interface'
import { DoubleLeftOutlined, DoubleRightOutlined, EllipsisOutlined, LeftOutlined, RightOutlined } from '@antdv-next/icons'
import VcPagination from '@v-c/pagination'
import enUS from '@v-c/pagination/locale/en_US'
import { clsx } from '@v-c/util'
import { omit } from 'es-toolkit'
import { computed, defineComponent, h, toRaw } from 'vue'
import { getAttrStyleAndClass, useMergeSemantic, useScopeIdAttrs, useSemanticRootStyle, useToArr, useToProps } from '../_util/hooks'
import { useSlotSources } from '../_util/hooks/useSlotSources'
import { getSlotPropsFnRun, toPropsRefs } from '../_util/tools'
import { reusableNode } from '../_util/vueNode'
import { devUseWarning, isDev } from '../_util/warning'
import { useComponentBaseConfig } from '../config-provider/context'
import { useSize } from '../config-provider/hooks/useSize'
import useVariant from '../form/hooks/useVariant'
import useBreakpoint from '../grid/hooks/useBreakpoint'
import useLocale from '../locale/useLocale'
import Select from '../select'
import { useToken } from '../theme/internal'
import useStyle from './style'
import BorderedStyle from './style/bordered'
import resolveShowSizeChanger from './useShowSizeChanger'

const omitKeys = [
  'size',
  'responsive',
  'rootClass',
  'classes',
  'styles',
  'showSizeChanger',
  'pageSizeOptions',
  'selectComponentClass',
  'components',
] as const

export interface InternalPaginationProps extends PaginationProps,
  /* @vue-ignore */
  PaginationEmitsProps {}

export interface PaginationEmitsProps {
  onChange?: PaginationEmits['change']
  onShowSizeChange?: PaginationEmits['showSizeChange']
  'onUpdate:current'?: PaginationEmits['update:current']
  'onUpdate:pageSize'?: PaginationEmits['update:pageSize']
}

const Pagination = defineComponent<
  InternalPaginationProps,
  PaginationEmits,
  string,
  SlotsType<PaginationSlots>
>(
  (props, { slots, attrs, emit }) => {
    const scopeIdAttrs = useScopeIdAttrs()
    const {
      getPrefixCls,
      prefixCls,
      direction,
      class: contextClassName,
      style: contextStyle,
      classes: contextClassNames,
      styles: contextStyles,
      showSizeChanger: contextShowSizeChangerConfig,
      totalBoundaryShowSizeChanger: contextTotalBoundaryShowSizeChanger,
    } = useComponentBaseConfig('pagination', props, ['showSizeChanger', 'totalBoundaryShowSizeChanger'])

    const {
      size,
      responsive,
      classes,
      styles,
      showSizeChanger,
    } = toPropsRefs(props, 'size', 'responsive', 'classes', 'styles', 'showSizeChanger')

    const [hashId, cssVarCls] = useStyle(prefixCls, prefixCls)
    const [, token] = useToken()

    // ============================== Size ==============================
    const contextSize = useSize(size)
    const screens = useBreakpoint(responsive as any)
    const mergedSize = computed(() => contextSize.value ?? (responsive.value && screens.value?.xs ? 'small' : undefined))
    const isSmall = computed(() => mergedSize.value === 'small')
    const [inputVariant, enableInputVariantCls] = useVariant('input')

    // =========== Merged Props for Semantic ==========
    const mergedProps = computed(() => {
      return {
        ...props,
        size: mergedSize.value,
      } as PaginationProps
    })

    // ========================= Style ==========================
    const contextStyleRoot = useSemanticRootStyle(contextStyle)
    const [mergedClassNames, mergedStyles] = useMergeSemantic<
      PaginationClassNamesType,
      PaginationStylesType,
      PaginationProps
    >(useToArr(contextClassNames, classes), useToArr(contextStyles, contextStyleRoot as any, styles), useToProps(mergedProps))

    // ============================= Locale =============================
    const [contextLocale] = useLocale('Pagination', enUS)
    const mergedLocale = computed(() => ({
      ...contextLocale?.value,
      ...(props.locale ?? {}),
    }))

    // ========================== Size Changer ==========================
    const propShowSizeChanger = computed(() => resolveShowSizeChanger(showSizeChanger.value))
    const contextShowSizeChanger = computed(() => resolveShowSizeChanger(contextShowSizeChangerConfig.value))
    const mergedShowSizeChanger = computed(() => propShowSizeChanger.value.show ?? contextShowSizeChanger.value.show)
    const mergedShowSizeChangerSelectProps = computed(() => propShowSizeChanger.value.selectProps ?? contextShowSizeChanger.value.selectProps)

    const SizeChanger = computed(() => props.selectComponentClass || Select)

    const mergedPageSizeOptions = computed(() => props.pageSizeOptions?.map(option => Number(option)))

    const sizeChangerRender: NonNullable<VcPaginationProps['sizeChangerRender']> = (info) => {
      const {
        disabled,
        size: pageSize,
        onSizeChange,
        'aria-label': ariaLabel,
        className: sizeChangerClassName,
        options,
      } = info

      const SizeChangerComponent = props.components?.sizeChanger
      if (SizeChangerComponent) {
        return h(SizeChangerComponent, {
          'value': pageSize,
          'disabled': !!disabled,
          'onChange': onSizeChange,
          'class': sizeChangerClassName,
        })
      }

      const selectProps = mergedShowSizeChangerSelectProps.value ?? {}
      const propSelectClass = (selectProps as any).class ?? (selectProps as any).className
      const propSelectOnChange = (selectProps as any).onChange

      const selectedValue = options.find(option => String(option.value) === String(pageSize))?.value
      const SizeChangerComp = SizeChanger.value
      return (
        <SizeChangerComp
          disabled={disabled}
          showSearch
          popupMatchSelectWidth={false}
          getPopupContainer={(triggerNode: HTMLElement) => triggerNode.parentNode as HTMLElement}
          aria-label={ariaLabel}
          options={options}
          {...selectProps}
          value={selectedValue}
          onChange={(nextSize: string | number, option: any) => {
            onSizeChange?.(nextSize)
            propSelectOnChange?.(nextSize, option)
          }}
          size={mergedSize.value}
          class={clsx(`${prefixCls.value}-options-size-changer-select`, sizeChangerClassName, propSelectClass)}
        />
      )
    }

    if (isDev) {
      const warning = devUseWarning('Pagination')
      warning(
        !props.selectComponentClass,
        'usage',
        '`selectComponentClass` is not official api which will be removed.',
      )
    }

    const selectPrefixCls = computed(() => getPrefixCls('select', props.selectPrefixCls))

    // ============================= Render =============================
    const defaultEllipsis = computed(() => (
      <span class={`${prefixCls.value}-item-ellipsis`}>
        {reusableNode(<EllipsisOutlined />)}
      </span>
    ))

    const defaultPrevIcon = computed(() => (
      <button class={`${prefixCls.value}-item-link`} type="button" tabindex={-1}>
        {reusableNode(direction.value === 'rtl' ? <RightOutlined /> : <LeftOutlined />)}
      </button>
    ))

    const defaultNextIcon = computed(() => (
      <button class={`${prefixCls.value}-item-link`} type="button" tabindex={-1}>
        {reusableNode(direction.value === 'rtl' ? <LeftOutlined /> : <RightOutlined />)}
      </button>
    ))

    const defaultJumpPrevIcon = computed(() => (
      <a class={`${prefixCls.value}-item-link`}>
        <div class={`${prefixCls.value}-item-container`}>
          {reusableNode(direction.value === 'rtl'
            ? <DoubleRightOutlined class={`${prefixCls.value}-item-link-icon`} />
            : <DoubleLeftOutlined class={`${prefixCls.value}-item-link-icon`} />)}
          {defaultEllipsis.value}
        </div>
      </a>
    ))

    const defaultJumpNextIcon = computed(() => (
      <a class={`${prefixCls.value}-item-link`}>
        <div class={`${prefixCls.value}-item-container`}>
          {reusableNode(direction.value === 'rtl'
            ? <DoubleLeftOutlined class={`${prefixCls.value}-item-link-icon`} />
            : <DoubleRightOutlined class={`${prefixCls.value}-item-link-icon`} />)}
          {defaultEllipsis.value}
        </div>
      </a>
    ))

    // `slots` is not reactive: whether a slot exists has to be decided in render, a
    // computed would keep the first answer. The render functions keep one identity, so
    // they read the slot source for `@v-c/pagination` to notice a replaced slot.
    const { sources: slotSources, renderNotifier } = useSlotSources(['itemRender', 'showTotal'])
    const slotItemRender: VcPaginationProps['itemRender'] = (page, type, element) => {
      void slotSources.itemRender.value
      return getSlotPropsFnRun(slots, {}, 'itemRender', true, { page, type, element })
    }

    const slotShowTotal: VcPaginationProps['showTotal'] = (total, range) => {
      void slotSources.showTotal.value
      return getSlotPropsFnRun(slots, {}, 'showTotal', true, { total, range })
    }

    const handleChange: NonNullable<VcPaginationProps['onChange']> = (page, pageSize, info) => {
      if (props.current !== page) {
        emit('update:current', page)
      }
      if (props.pageSize !== pageSize) {
        emit('update:pageSize', pageSize)
      }
      if (info) {
        emit('change', page, pageSize, info)
      }
      else {
        emit('change', page, pageSize)
      }
    }

    const handleShowSizeChange: NonNullable<VcPaginationProps['onShowSizeChange']> = (current, size) => {
      emit('showSizeChange', current, size)
    }

    return () => {
      const rawProps = toRaw(props)
      const { rootClass, align } = rawProps
      const { className, style, restAttrs } = getAttrStyleAndClass(attrs)

      const extendedClassName = clsx(
        {
          [`${prefixCls.value}-${align}`]: !!align,
          [`${prefixCls.value}-${mergedSize.value}`]: mergedSize.value,
          [`${prefixCls.value}-${inputVariant.value}`]: enableInputVariantCls.value && inputVariant.value !== 'outlined',
          /** @deprecated Should be removed in v2 */
          [`${prefixCls.value}-mini`]: isSmall.value,
          [`${prefixCls.value}-rtl`]: direction.value === 'rtl',
          [`${prefixCls.value}-bordered`]: token.value.wireframe,
        },
        contextClassName.value,
        className,
        rootClass,
        mergedClassNames.value.root,
        hashId.value,
        cssVarCls.value,
      )

      const mergedStyle = {
        ...mergedStyles.value?.root,
        ...style,
      }

      const restProps = omit(rawProps, omitKeys)

      const getIcon = (name: 'prevIcon' | 'nextIcon' | 'jumpPrevIcon' | 'jumpNextIcon', defaultIcon: VueNode) => {
        const icon = getSlotPropsFnRun(slots, rawProps, name, false) ?? defaultIcon
        // `@v-c/pagination` merges the control props onto an element, so keep that as it is
        return (typeof icon?.type === 'string' ? icon : reusableNode(icon)) as VueNode
      }

      return (
        <>
          {token.value.wireframe && <BorderedStyle prefixCls={prefixCls.value} />}
          <VcPagination
            {...scopeIdAttrs}
            {...restProps}
            {...restAttrs}
            prefixCls={prefixCls.value}
            selectPrefixCls={selectPrefixCls.value}
            class={extendedClassName}
            style={mergedStyle}
            classNames={mergedClassNames.value}
            styles={mergedStyles.value as any}
            locale={mergedLocale.value}
            pageSizeOptions={mergedPageSizeOptions.value}
            showSizeChanger={mergedShowSizeChanger.value}
            totalBoundaryShowSizeChanger={restProps.totalBoundaryShowSizeChanger ?? contextTotalBoundaryShowSizeChanger.value}
            sizeChangerRender={sizeChangerRender}
            prevIcon={getIcon('prevIcon', defaultPrevIcon.value)}
            nextIcon={getIcon('nextIcon', defaultNextIcon.value)}
            jumpPrevIcon={getIcon('jumpPrevIcon', defaultJumpPrevIcon.value)}
            jumpNextIcon={getIcon('jumpNextIcon', defaultJumpNextIcon.value)}
            itemRender={slots.itemRender ? slotItemRender : rawProps.itemRender}
            showTotal={slots.showTotal ? slotShowTotal : rawProps.showTotal}
            onChange={handleChange}
            onShowSizeChange={handleShowSizeChange}
          />
          {renderNotifier()}
        </>
      )
    }
  },
  {
    name: 'APagination',
    inheritAttrs: false,
  },
)

;(Pagination as any).install = (app: App) => {
  app.component(Pagination.name, Pagination)
}

export default Pagination
