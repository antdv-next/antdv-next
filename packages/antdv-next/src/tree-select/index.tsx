import type { BaseSelectRef } from '@v-c/select'
import type { DataNode, TreeSelectProps as VcTreeSelectProps } from '@v-c/tree-select'
import type { App, CSSProperties, PublicProps, SlotsType, VNode, VNodeChild } from 'vue'
import type { SemanticClassNamesType, SemanticStylesType } from '../_util/hooks'
import type { SelectCommonPlacement } from '../_util/motion'
import type { InputStatus } from '../_util/statusUtils'
import type { EmitsMap, VueNode } from '../_util/type'
import type { Variant } from '../config-provider/context'
import type { SizeType } from '../config-provider/SizeContext'
import type { SelectSuffixRenderInfo } from '../select/useIcons'
import type { AntTreeNodeProps, TreeProps } from '../tree'
import type { SwitcherIcon } from '../tree/Tree'
import VcTreeSelect, { SHOW_ALL, SHOW_CHILD, SHOW_PARENT, TreeNode } from '@v-c/tree-select'
import { clsx } from '@v-c/util'
import { getTransitionName } from '@v-c/util/dist/utils/transition'
import { omit } from 'es-toolkit/compat'
import { computed, defineComponent, shallowRef, toRaw } from 'vue'
import { getAttrStyleAndClass, useMergeSemantic, useSemanticRootStyle, useToArr, useToProps, useZIndex } from '../_util/hooks'
import useAllowClear from '../_util/hooks/useAllowClear'
import genPurePanel from '../_util/PurePanel.tsx'
import { getMergedStatus, getStatusClassNames } from '../_util/statusUtils'
import { getSlotPropsFnRun, toPropsRefs } from '../_util/tools'
import { devUseWarning, isDev } from '../_util/warning'
import { useComponentBaseConfig, useConfig } from '../config-provider/context'
import { DefaultRenderEmpty } from '../config-provider/defaultRenderEmpty'
import { useDisabledContext } from '../config-provider/DisabledContext'
import useCSSVarCls from '../config-provider/hooks/useCSSVarCls'
import { useSize } from '../config-provider/hooks/useSize'
import { useFormItemInputContext } from '../form/context'
import useVariant from '../form/hooks/useVariant'
import { useLocaleGetter } from '../locale/useLocale'
import mergedBuiltinPlacements from '../select/mergedBuiltinPlacements.ts'
import useSelectStyle from '../select/style'
import useIcons, { getCustomSuffix } from '../select/useIcons'
import usePopupRender from '../select/usePopupRender'
import useShowArrow from '../select/useShowArrow'
import { useCompactItemContext } from '../space/Compact'
import { useToken } from '../theme/internal'
import SwitcherIconCom from '../tree/utils/iconUtil'
import useStyle from './style'

type RawValue = string | number

export interface LabeledValue {
  key?: string
  value: RawValue
  label: VueNode
}

export type SelectValue = RawValue | RawValue[] | LabeledValue | LabeledValue[]

export interface TreeSelectRef {
  focus: (options?: FocusOptions) => void
  blur: () => void
  scrollTo: BaseSelectRef['scrollTo']
}

export type TreeSelectSemanticName = keyof TreeSelectSemanticClassNames
  & keyof TreeSelectSemanticStyles

export interface TreeSelectSemanticClassNames {
  root?: string
  prefix?: string
  input?: string
  suffix?: string
  content?: string
  placeholder?: string
  item?: string
  itemContent?: string
  itemRemove?: string
}

export interface TreeSelectSemanticStyles {
  root?: CSSProperties
  prefix?: CSSProperties
  input?: CSSProperties
  suffix?: CSSProperties
  content?: CSSProperties
  placeholder?: CSSProperties
  item?: CSSProperties
  itemContent?: CSSProperties
  itemRemove?: CSSProperties
}

export type TreeSelectPopupSemanticName = keyof TreeSelectPopupSemanticClassNames
  & keyof TreeSelectPopupSemanticStyles

export interface TreeSelectPopupSemanticClassNames {
  root?: string
  item?: string
  itemTitle?: string
  itemSwitcher?: string
}

export interface TreeSelectPopupSemanticStyles {
  root?: CSSProperties
  item?: CSSProperties
  itemTitle?: CSSProperties
  itemSwitcher?: CSSProperties
}

export type TreeSelectClassNamesType = SemanticClassNamesType<
  TreeSelectProps,
  TreeSelectSemanticClassNames
> & {
  popup?: TreeSelectPopupSemanticClassNames
}

export type TreeSelectStylesType = SemanticStylesType<TreeSelectProps, TreeSelectSemanticStyles> & {
  popup?: TreeSelectPopupSemanticStyles
}
interface BaseTreeSelectProps<ValueType = any, OptionType extends DataNode = DataNode>
  extends Omit<
    VcTreeSelectProps<ValueType, OptionType>,
    | 'showTreeIcon'
    | 'treeMotion'
    | 'mode'
    | 'getInputElement'
    | 'backfill'
    | 'treeLine'
    | 'switcherIcon'
    | 'classNames'
    | 'styles'
    | 'style'
    | 'onSelect'
    | 'onTreeExpand'
    | 'onTreeLoad'
    | 'onChange'
    | 'onDeselect'
    | 'onPopupScroll'
    | 'onPopupVisibleChange'
    | 'onSearch'
    | 'popupRender'
    | 'onClear'
    | 'onBlur'
    | 'onFocus'
    | 'onKeyUp'
    | 'onKeyDown'
    | 'onMouseDown'
    | 'onInputKeyDown'
    | 'onMouseEnter'
    | 'onMouseLeave'
    | 'onClick'
  > {
  size?: SizeType
  disabled?: boolean
  status?: InputStatus
  variant?: Variant
}

export interface TreeSelectProps<ValueType = any, OptionType extends DataNode = DataNode>
  extends BaseTreeSelectProps<ValueType, OptionType>,
  /* @vue-ignore */
  TreeSelectEmitsProps<ValueType, OptionType> {
  styles?: TreeSelectStylesType
  classes?: TreeSelectClassNamesType
  /** @since 1.8.0 */
  suffix?: VueNode<[SelectSuffixRenderInfo]>
  /** @deprecated Please use `suffix` instead. */
  suffixIcon?: VueNode
  size?: SizeType
  disabled?: boolean
  placement?: SelectCommonPlacement

  /** @deprecated Please use `classes.popup.root` instead */
  popupClassName?: string
  /** @deprecated Please use `classes.popup.root` instead */
  dropdownClassName?: string
  /** @deprecated Please use `popupRender` instead */
  dropdownRender?: (menu: VNode) => VNodeChild
  popupRender?: (menu: VNode) => VNodeChild
  /** @deprecated Please use `styles.popup.root` instead */
  dropdownStyle?: CSSProperties
  // /** @deprecated Please use `onOpenChange` instead */
  // onDropdownVisibleChange?: (visible: boolean) => void;
  // onOpenChange?: (open: boolean) => void;

  /** @deprecated Use `variant` instead. */
  bordered?: boolean
  treeLine?: TreeProps['showLine']
  status?: InputStatus
  switcherIcon?: SwitcherIcon | VcTreeSelectProps<ValueType, OptionType>['switcherIcon']
  rootClass?: string
  /** @deprecated Please use `popupMatchSelectWidth` instead */
  dropdownMatchSelectWidth?: boolean | number
  popupMatchSelectWidth?: boolean | number
  /**
   * @deprecated `showArrow` is deprecated which will be removed in next major version. It will be a
   *   default behavior, you can hide it by setting `suffix` to null.
   */
  showArrow?: boolean
  /**
   * @default "outlined"
   */
  variant?: Variant
}

export type TreeSelectEmits<ValueType = any, OptionType extends DataNode = DataNode> = EmitsMap<{
  'focus': (e: FocusEvent) => void
  'blur': (e: FocusEvent) => void
  'keydown': NonNullable<VcTreeSelectProps['onKeyDown']>
  'keyup': NonNullable<VcTreeSelectProps['onKeyUp']>
  'click': NonNullable<VcTreeSelectProps['onClick']>
  'inputKeydown': NonNullable<VcTreeSelectProps['onInputKeyDown']>
  'mousedown': NonNullable<VcTreeSelectProps['onMouseDown']>
  'mouseenter': NonNullable<VcTreeSelectProps['onMouseEnter']>
  'mouseleave': NonNullable<VcTreeSelectProps['onMouseLeave']>
  'openChange': (open: boolean) => void
  'dropdownVisibleChange': (open: boolean) => void
  'clear': NonNullable<VcTreeSelectProps['onClear']>
  'select': NonNullable<VcTreeSelectProps<ValueType, OptionType>['onSelect']>
  'treeExpand': NonNullable<VcTreeSelectProps<ValueType, OptionType>['onTreeExpand']>
  'treeLoad': NonNullable<VcTreeSelectProps<ValueType, OptionType>['onTreeLoad']>
  'change': NonNullable<VcTreeSelectProps<ValueType, OptionType>['onChange']>
  'update:value': (value: any) => void
  'deselect': NonNullable<VcTreeSelectProps<ValueType, OptionType>['onDeselect']>
  'popupScroll': NonNullable<VcTreeSelectProps<ValueType, OptionType>['onPopupScroll']>
  'search': NonNullable<VcTreeSelectProps<ValueType, OptionType>['onSearch']>
}>
export interface TreeSelectEmitsProps<ValueType = any, OptionType extends DataNode = DataNode> {
  onFocus?: TreeSelectEmits['focus']
  onBlur?: TreeSelectEmits['blur']
  onKeydown?: TreeSelectEmits['keydown']
  onKeyup?: TreeSelectEmits['keyup']
  onClick?: TreeSelectEmits['click']
  onInputKeydown?: TreeSelectEmits['inputKeydown']
  onMousedown?: TreeSelectEmits['mousedown']
  onMouseenter?: TreeSelectEmits['mouseenter']
  onMouseleave?: TreeSelectEmits['mouseleave']
  onOpenChange?: TreeSelectEmits['openChange']
  onDropdownVisibleChange?: TreeSelectEmits['dropdownVisibleChange']
  onClear?: TreeSelectEmits['clear']
  onSelect?: TreeSelectEmits<ValueType, OptionType>['select']
  onTreeExpand?: TreeSelectEmits<ValueType, OptionType>['treeExpand']
  onTreeLoad?: TreeSelectEmits<ValueType, OptionType>['treeLoad']
  onChange?: TreeSelectEmits<ValueType, OptionType>['change']
  'onUpdate:value'?: TreeSelectEmits['update:value']
  onDeselect?: TreeSelectEmits<ValueType, OptionType>['deselect']
  onPopupScroll?: TreeSelectEmits<ValueType, OptionType>['popupScroll']
  onSearch?: TreeSelectEmits<ValueType, OptionType>['search']
}

export interface TreeSelectSlots<OptionType extends DataNode = DataNode> {
  /** `TreeSelect.TreeNode` children, used when `treeData` is not set */
  default?: () => any
  suffix?: (info: SelectSuffixRenderInfo) => any
  /** @deprecated Please use `suffix` slot instead. */
  suffixIcon?: () => any
  tagRender?: (props: any) => any
  notFoundContent?: () => any
  switcherIcon?: () => any
  treeTitleRender?: (nodeData: OptionType) => any
}
const defaults = {
  listHeight: 256,
  choiceTransitionName: '',
  treeIcon: false,
} as any

const omitKeys = [
  'prefixCls',
  'size',
  'disabled',
  'bordered',
  'style',
  'className',
  'rootClassName',
  'treeCheckable',
  'multiple',
  'listHeight',
  'listItemHeight',
  'placement',
  'notFoundContent',
  'switcherIcon',
  'treeLine',
  'getPopupContainer',
  'popupClassName',
  'dropdownClassName',
  'treeIcon',
  'transitionName',
  'choiceTransitionName',
  'status',
  'treeExpandAction',
  'builtinPlacements',
  'dropdownMatchSelectWidth',
  'popupMatchSelectWidth',
  'allowClear',
  'variant',
  'dropdownStyle',
  'dropdownRender',
  'popupRender',
  // 'onDropdownVisibleChange',
  // 'onOpenChange',
  'tagRender',
  'maxCount',
  'showCheckedStrategy',
  'treeCheckStrictly',
  'styles',
  'classes',
]

const InternalTreeSelect = defineComponent<
  TreeSelectProps,
  TreeSelectEmits,
  string,
  SlotsType<TreeSelectSlots>
>(
  (props = defaults, { slots, expose, emit, attrs }) => {
    const {
      prefixCls: treeSelectPrefixCls,
      getPopupContainer: getContextPopupContainer,
      direction,
      class: contextClassName,
      style: contextStyle,
      styles: contextStyles,
      classes: contextClassNames,
      switcherIcon,
      allowClear: contextAllowClear,
      virtual,
      getPrefixCls,
      rootPrefixCls,
      renderEmpty: contextRenderEmpty,
      popupMatchSelectWidth: contextPopupMatchSelectWidth,
      popupOverflow: contextPopupOverflow,
    } = useComponentBaseConfig('treeSelect', props, ['switcherIcon', 'allowClear'], 'tree-select')
    const getGlobalLocale = useLocaleGetter('global')
    const configCtx = useConfig()
    const {
      prefixCls: customizePrefixCls,
      variant: customVariant,
      size: customizeSize,
      disabled: customDisabled,
      status: customStatus,
      classes,
      styles,
    } = toPropsRefs(
      props,
      'prefixCls',
      'variant',
      'size',
      'disabled',
      'status',
      'classes',
      'styles',
    )
    const bordered = computed(() => props?.bordered ?? true)

    const [, token] = useToken()

    const listItemHeight = computed(() => props?.listItemHeight ?? token?.value?.controlHeightSM + token?.value?.paddingXXS)

    if (isDev) {
      const { treeCheckable, multiple } = props
      const warning = devUseWarning('TreeSelect')

      const deprecatedProps = {
        dropdownMatchSelectWidth: 'popupMatchSelectWidth',
        dropdownStyle: 'styles.popup.root',
        dropdownClassName: 'classes.popup.root',
        popupClassName: 'classes.popup.root',
        dropdownRender: 'popupRender',
        onDropdownVisibleChange: 'onOpenChange',
        bordered: 'variant',
        suffixIcon: 'suffix',
      }

      Object.entries(deprecatedProps).forEach(([oldProp, newProp]) => {
        warning.deprecated(!((props as any)[oldProp] !== undefined), oldProp, newProp)
      })
      warning.deprecated(!slots.suffixIcon, 'suffixIcon', 'suffix')

      warning(
        multiple !== false || !treeCheckable,
        'usage',
        '`multiple` will always be `true` when `treeCheckable` is true',
      )

      warning(
        !(props.showArrow !== undefined),
        'deprecated',
        '`showArrow` is deprecated which will be removed in next major version. It will be a default behavior, you can hide it by setting `suffix` to null.',
      )
    }

    const prefixCls = computed<string>(() => getPrefixCls('select', customizePrefixCls.value))
    const treePrefixCls = computed(() => `${prefixCls.value}-tree`)
    const { compactSize, compactItemClassnames } = useCompactItemContext(prefixCls, direction)
    const rootCls = useCSSVarCls(prefixCls)
    const treeSelectRootCls = useCSSVarCls(treeSelectPrefixCls)

    const [hashId, cssVarCls] = useSelectStyle(prefixCls, rootCls)
    useStyle(treeSelectPrefixCls, treePrefixCls, treeSelectRootCls)

    const [variant, enableVariantCls] = useVariant('treeSelect', customVariant, bordered)
    // ===================== Size =====================
    const mergedSize = useSize(ctx => customizeSize.value ?? compactSize.value ?? ctx)

    // ===================== Disabled =====================
    const disabled = useDisabledContext()
    const mergedDisabled = computed(() => customDisabled.value ?? disabled.value)

    // ===================== Form =====================
    const formItemInputContext = useFormItemInputContext()

    const mergedStatus = computed(() => getMergedStatus(formItemInputContext.value.status, customStatus.value))

    // =========== Merged Props for Semantic ===========

    const mergedProps = computed(() => ({
      ...props,
      size: mergedSize.value,
      disabled: mergedDisabled.value,
      status: mergedStatus.value,
      variant: variant.value,
    } as TreeSelectProps))

    const contextStyleRoot = useSemanticRootStyle(contextStyle)
    const [mergedClassNames, mergedStyles] = useMergeSemantic<
      TreeSelectClassNamesType,
      TreeSelectStylesType,
      TreeSelectProps
    >(
      useToArr(contextClassNames, classes),
      useToArr(contextStyles, contextStyleRoot as any, styles),
      useToProps(mergedProps),
      computed(() => {
        return {
          popup: {
            _default: 'root',
            root: {},
          },
        }
      }),
    )
    const mergedOnOpenChange = (open: boolean) => {
      emit('openChange', open)
      emit('dropdownVisibleChange', open)
    }

    const mergedMaxCount = computed(() => {
      const { maxCount, showCheckedStrategy, treeCheckStrictly } = props
      if (maxCount && ((showCheckedStrategy === 'SHOW_ALL' && !treeCheckStrictly) || showCheckedStrategy === 'SHOW_PARENT')) {
        return undefined
      }
      return maxCount
    })

    // ===================== Placement =====================
    const memoizedPlacement = computed(() => {
      const { placement } = props
      if (placement !== undefined) {
        return placement
      }
      return direction.value === 'rtl' ? 'bottomRight' : 'bottomLeft'
    })

    // ============================ zIndex ============================
    const [zIndex] = useZIndex('SelectLike', computed(() => mergedStyles.value?.popup?.root?.zIndex as number))
    const treeSelectRef = shallowRef<TreeSelectRef>()
    const exposed: TreeSelectRef = {
      focus: options => treeSelectRef.value?.focus(options),
      blur: () => treeSelectRef.value?.blur(),
      scrollTo: arg => treeSelectRef.value?.scrollTo?.(arg),
    }
    expose(exposed)
    return () => {
      const rawProps = toRaw(props)
      const {
        popupClassName,
        dropdownClassName,
        rootClass,
        popupRender,
        dropdownRender,
        popupMatchSelectWidth,
        dropdownMatchSelectWidth,
        treeCheckable,
        multiple,
        allowClear,
        treeLine,
        listHeight,
        builtinPlacements,
        switcherIcon: customSwitcherIcon,
        treeIcon,
        getPopupContainer,
        choiceTransitionName,
        transitionName,
        treeExpandAction,
        showCheckedStrategy,
        treeCheckStrictly,
      } = rawProps
      const restProps = omit(rawProps, omitKeys)
      const treeTitleRender = slots?.treeTitleRender ?? rawProps.treeTitleRender
      const mergedPopupClassName = clsx(
        popupClassName || dropdownClassName,
        `${treeSelectPrefixCls.value}-dropdown`,
        {
          [`${treeSelectPrefixCls.value}-dropdown-rtl`]: direction.value === 'rtl',
        },
        rootClass,
        mergedClassNames.value.popup?.root,
        cssVarCls.value,
        rootCls.value,
        treeSelectRootCls.value,
        hashId.value,
      )
      const { style, className, restAttrs } = getAttrStyleAndClass(attrs)
      const mergedPopupRender = usePopupRender(popupRender || dropdownRender)
      const customSuffix = getCustomSuffix(slots, props)
      const mergedCustomSuffix = customSuffix !== undefined
        ? customSuffix
        : getSlotPropsFnRun(slots, props, 'suffixIcon', false)
      const showSuffix = useShowArrow(mergedCustomSuffix, rawProps.showArrow)
      const mergedPopupMatchSelectWidth = popupMatchSelectWidth ?? dropdownMatchSelectWidth ?? contextPopupMatchSelectWidth.value
      const isMultiple = !!(treeCheckable || multiple)
      const {
        hasFeedback,
        feedbackIcon,
        isFormItemInput,
      } = formItemInputContext.value
      // ===================== Icons =====================
      const { suffix: mergedSuffix, removeIcon } = useIcons({
        ...restProps,
        suffix: mergedCustomSuffix,
        multiple: isMultiple,
        showSuffix,
        showArrow: rawProps.showArrow,
        hasFeedback,
        feedbackIcon,
        prefixCls: prefixCls.value,
        componentName: 'TreeSelect',
      } as any)

      const mergedAllowClear = useAllowClear({
        allowClear,
        contextAllowClear: contextAllowClear.value,
        clearIcon: (restProps as any).clearIcon,
        defaultLabel: getGlobalLocale().clear,
      })
      const notFoundContent = getSlotPropsFnRun(slots, props, 'notFoundContent', false)

      // ===================== Empty =====================
      let mergedNotFound: any
      if (notFoundContent !== undefined) {
        mergedNotFound = notFoundContent
      }
      else {
        // Read the whole config only to call the function as its method
        mergedNotFound = (contextRenderEmpty.value && configCtx.value.renderEmpty?.('TreeSelect')) || <DefaultRenderEmpty componentName="TreeSelect" />
      }

      // ==================== Render =====================
      const onAttrs: Partial<VcTreeSelectProps> = {
        onFocus(e) {
          emit('focus', e)
        },
        onBlur(e) {
          emit('blur', e)
        },
        onKeyDown(e) {
          emit('keydown', e)
        },
        onKeyUp(e) {
          emit('keyup', e)
        },
        onClick(e) {
          emit('click', e)
        },
        onInputKeyDown(e) {
          emit('inputKeydown', e)
        },
        onMouseDown(e) {
          emit('mousedown', e)
        },
        onSelect(value, option) {
          emit('select', value, option)
        },
        onClear() {
          emit('clear')
        },
        onChange(value, labelList, extra) {
          emit('update:value', value)
          emit('change', value, labelList, extra)
        },
        onDeselect(value, option) {
          emit('deselect', value, option)
        },
        onTreeExpand(expandedKeys) {
          emit('treeExpand', expandedKeys)
        },
        onTreeLoad(loadedKeys) {
          emit('treeLoad', loadedKeys)
        },
        onPopupScroll(e) {
          emit('popupScroll', e)
        },
        onSearch(value) {
          emit('search', value)
        },
      }

      // @v-c/select spreads onMouseEnter/onMouseLeave onto its root div as-is, and Vue
      // binds camelCase DOM listeners as `mouse-enter`. Forward DOM-cased listeners
      // instead so they fall through to the native events.
      const mouseListeners = {
        onMouseenter: (e: MouseEvent) => {
          emit('mouseenter', e)
        },
        onMouseleave: (e: MouseEvent) => {
          emit('mouseleave', e)
        },
      }

      const selectProps = omit(restProps, [
        'suffix',
        'suffixIcon',
        'removeIcon',
        'clearIcon',
        'itemIcon',
        'switcherIcon',
        'classes',
        'styles',
        // #209，事件重复传递
        ...Object.keys(onAttrs),
      ])

      const mergedClassName = clsx(
        !customizePrefixCls.value && treeSelectPrefixCls.value,
        {
          [`${prefixCls.value}-lg`]: mergedSize.value === 'large',
          [`${prefixCls.value}-sm`]: mergedSize.value === 'small',
          [`${prefixCls.value}-rtl`]: direction.value === 'rtl',
          [`${prefixCls.value}-${variant.value}`]: enableVariantCls.value,
          [`${prefixCls.value}-in-form-item`]: isFormItemInput,
        },
        getStatusClassNames(prefixCls.value, mergedStatus.value, hasFeedback),
        compactItemClassnames.value,
        contextClassName.value,
        className,
        rootClass,
        mergedClassNames?.value?.root,
        cssVarCls.value,
        rootCls.value,
        treeSelectRootCls.value,
        hashId.value,
      )

      const mergedSwitcherIcon = slots?.switcherIcon ?? customSwitcherIcon ?? switcherIcon.value

      const renderSwitcherIcon = (nodeProps: AntTreeNodeProps) => (
        <SwitcherIconCom
          prefixCls={treePrefixCls.value}
          switcherIcon={mergedSwitcherIcon as SwitcherIcon}
          treeNodeProps={nodeProps}
          showLine={treeLine}
        />
      )

      const tagRender = slots?.tagRender ?? rawProps?.tagRender

      return (
        <VcTreeSelect
          {...restAttrs}
          {...onAttrs}
          {...mouseListeners}
          ref={treeSelectRef}
          classNames={mergedClassNames.value}
          styles={mergedStyles.value}
          virtual={virtual.value}
          disabled={mergedDisabled.value}
          {...selectProps as any}
          popupMatchSelectWidth={mergedPopupMatchSelectWidth}
          builtinPlacements={mergedBuiltinPlacements(builtinPlacements, contextPopupOverflow.value)}
          prefixCls={prefixCls.value}
          className={mergedClassName}
          style={{
            ...mergedStyles.value?.root,
            ...style,
          }}
          listHeight={listHeight}
          listItemHeight={listItemHeight.value}
          treeCheckable={
            treeCheckable ? <span class={`${prefixCls.value}-tree-checkbox-inner`} /> : treeCheckable
          }
          treeLine={!!treeLine}
          suffix={mergedSuffix}
          multiple={isMultiple}
          placement={memoizedPlacement.value}
          removeIcon={removeIcon}
          allowClear={mergedAllowClear}
          switcherIcon={renderSwitcherIcon}
          showTreeIcon={treeIcon}
          notFoundContent={mergedNotFound}
          getPopupContainer={getPopupContainer || getContextPopupContainer}
          treeMotion={null}
          popupClassName={mergedPopupClassName}
          popupStyle={{ ...mergedStyles.value.popup?.root, zIndex: zIndex.value }}
          popupRender={mergedPopupRender}
          onPopupVisibleChange={mergedOnOpenChange}
          choiceTransitionName={getTransitionName(rootPrefixCls.value, '', choiceTransitionName)}
          transitionName={getTransitionName(rootPrefixCls.value, 'slide-up', transitionName)}
          treeExpandAction={treeExpandAction}
          tagRender={isMultiple ? tagRender : undefined}
          maxCount={mergedMaxCount.value}
          showCheckedStrategy={showCheckedStrategy}
          treeCheckStrictly={treeCheckStrictly}
          treeTitleRender={treeTitleRender}
          v-slots={slots.default ? { default: slots.default } : {}}
        />
      )
    }
  },
  {
    name: 'ATreeSelect',
    inheritAttrs: false,
  },
)

interface TreeSelectInstance<ValueType = any, OptionType extends DataNode = DataNode> {
  $props: TreeSelectProps<ValueType, OptionType> & PublicProps
  $emit: {
    (event: 'focus', ...args: Parameters<TreeSelectEmits['focus']>): void
    (event: 'blur', ...args: Parameters<TreeSelectEmits['blur']>): void
    (event: 'keydown', ...args: Parameters<TreeSelectEmits['keydown']>): void
    (event: 'keyup', ...args: Parameters<TreeSelectEmits['keyup']>): void
    (event: 'click', ...args: Parameters<TreeSelectEmits['click']>): void
    (event: 'inputKeydown', ...args: Parameters<TreeSelectEmits['inputKeydown']>): void
    (event: 'mousedown', ...args: Parameters<TreeSelectEmits['mousedown']>): void
    (event: 'mouseenter', ...args: Parameters<TreeSelectEmits['mouseenter']>): void
    (event: 'mouseleave', ...args: Parameters<TreeSelectEmits['mouseleave']>): void
    (event: 'openChange', ...args: Parameters<TreeSelectEmits['openChange']>): void
    (event: 'dropdownVisibleChange', ...args: Parameters<TreeSelectEmits['dropdownVisibleChange']>): void
    (event: 'clear', ...args: Parameters<TreeSelectEmits['clear']>): void
    (event: 'select', ...args: Parameters<TreeSelectEmits<ValueType, OptionType>['select']>): void
    (event: 'treeExpand', ...args: Parameters<TreeSelectEmits<ValueType, OptionType>['treeExpand']>): void
    (event: 'treeLoad', ...args: Parameters<TreeSelectEmits<ValueType, OptionType>['treeLoad']>): void
    (event: 'change', ...args: Parameters<TreeSelectEmits<ValueType, OptionType>['change']>): void
    (event: 'update:value', ...args: Parameters<TreeSelectEmits['update:value']>): void
    (event: 'deselect', ...args: Parameters<TreeSelectEmits<ValueType, OptionType>['deselect']>): void
    (event: 'popupScroll', ...args: Parameters<TreeSelectEmits<ValueType, OptionType>['popupScroll']>): void
    (event: 'search', ...args: Parameters<TreeSelectEmits<ValueType, OptionType>['search']>): void
  }
  $slots: TreeSelectSlots<OptionType>
  focus: (options?: FocusOptions) => void
  blur: () => void
  scrollTo: (arg: any) => void
}

export interface TreeSelectConstructor {
  new<ValueType = any, OptionType extends DataNode = DataNode>(
    props: TreeSelectProps<ValueType, OptionType>
  ): TreeSelectInstance<ValueType, OptionType>
  /**
   * Non-generic fallback signature. TypeScript infers from the last overload,
   * so this keeps render-function usage like `h(TreeSelect, props)` resolvable
   * against Vue's `Constructor<P>` overload of `h` (see #634), while the
   * generic signature above still drives template/Volar inference.
   */
  new (props: TreeSelectProps<any, any>): TreeSelectInstance<any, any>
  install: (app: App) => void
  TreeNode: typeof TreeNode
  SHOW_ALL: typeof SHOW_ALL
  SHOW_PARENT: typeof SHOW_PARENT
  SHOW_CHILD: typeof SHOW_CHILD
  _InternalPanelDoNotUseOrYouWillBeFired: any
}

const TreeSelect = InternalTreeSelect as unknown as TreeSelectConstructor

export const TreeSelectNode = TreeNode
TreeSelect.TreeNode = TreeNode
TreeSelect.SHOW_ALL = SHOW_ALL
TreeSelect.SHOW_PARENT = SHOW_PARENT
TreeSelect.SHOW_CHILD = SHOW_CHILD

TreeSelect.install = (app: App) => {
  app.component(InternalTreeSelect.name, TreeSelect)
  app.component('ATreeSelectOption', TreeSelectNode)
  return app
}

// We don't care debug panel
/* istanbul ignore next */
const PurePanel = genPurePanel(TreeSelect, 'popupAlign', (props: any) => omit(props, ['visible']))

TreeSelect._InternalPanelDoNotUseOrYouWillBeFired = PurePanel

export default TreeSelect
