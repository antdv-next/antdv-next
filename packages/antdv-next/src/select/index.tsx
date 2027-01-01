import type { BaseSelectRef, SearchConfig, SelectProps as VcSelectProps } from '@v-c/select'
import type { App, CSSProperties, SlotsType, VNode, VNodeChild } from 'vue'
import type { SemanticClassNamesType, SemanticStylesType } from '../_util/hooks'
import type { SelectCommonPlacement } from '../_util/motion'
import type { InputStatus } from '../_util/statusUtils'
import type { EmitsMap, VueNode } from '../_util/type'
import type { ComponentBaseProps, Variant } from '../config-provider/context'
import type { SizeType } from '../config-provider/SizeContext'
import type { SelectSuffixRenderInfo } from './useIcons'
import VcSelect, { OptGroup, Option } from '@v-c/select'
import { clsx } from '@v-c/util'
import { getTransitionName } from '@v-c/util/dist/utils/transition'
import { computed, defineComponent, shallowRef, toRaw } from 'vue'
import {
  getAttrStyleAndClass,
  useMergeSemantic,
  useSemanticRootStyle,
  useToArr,
  useToProps,
  useZIndex,
} from '../_util/hooks'
import useAllowClear from '../_util/hooks/useAllowClear'
import { omitUndefined } from '../_util/omitUndefined'
import genPurePanel from '../_util/PurePanel.tsx'
import { getMergedStatus, getStatusClassNames } from '../_util/statusUtils'
import { getSlotPropsFnRun, toPropsRefs } from '../_util/tools'
import { devUseWarning, isDev } from '../_util/warning'
import { useComponentBaseConfig, useConfig } from '../config-provider/context'
import { DefaultRenderEmpty } from '../config-provider/defaultRenderEmpty'
import { useDisabledContext } from '../config-provider/DisabledContext'
import { useConfigField } from '../config-provider/hooks/useConfigField'
import useCSSVarCls from '../config-provider/hooks/useCSSVarCls'
import { useSize } from '../config-provider/hooks/useSize'
import { useFormItemInputContext } from '../form/context'
import { useVariants } from '../form/hooks/useVariant'
import { useLocaleGetter } from '../locale/useLocale'
import { useCompactItemContext } from '../space/Compact'
import { useToken } from '../theme/internal'
import mergedBuiltinPlacements from './mergedBuiltinPlacements'
import useStyle from './style'
import useIcons, { getCustomSuffix } from './useIcons'
import usePopupRender from './usePopupRender'
import useShowArrow from './useShowArrow'

type RawValue = string | number

export type { SelectSuffixRenderInfo } from './useIcons'
export type { SearchConfig } from '@v-c/select'

export interface LabeledValue {
  key?: string
  value: RawValue
  label: VueNode
}

export type SelectValue = RawValue | RawValue[] | LabeledValue | LabeledValue[] | undefined

export interface SelectRef {
  focus: (options?: FocusOptions) => void
  blur: () => void
  scrollTo: BaseSelectRef['scrollTo']
}

export interface InternalSelectProps
  extends ComponentBaseProps, Omit<VcSelectProps, 'mode' | 'classNames' | 'className' | 'style' | 'prefix' | 'styles' | 'onPopupVisibleChange' | 'popupRender'> {
  prefix?: VueNode
  /** @since 1.8.0 */
  suffix?: VueNode<[SelectSuffixRenderInfo]>
  /** @deprecated Please use `suffix` instead. */
  suffixIcon?: VueNode
  size?: SizeType
  showSearch?: boolean | (SearchConfig & { searchIcon?: VueNode })
  disabled?: boolean
  mode?: 'multiple' | 'tags' | 'SECRET_COMBOBOX_MODE_DO_NOT_USE' | 'combobox'
  /** @deprecated Use `variant` instead. */
  bordered?: boolean
  /**
   * @deprecated `showArrow` is deprecated which will be removed in next major version. It will be a
   *   default behavior, you can hide it by setting `suffix` to null.
   */
  showArrow?: boolean
  /**
   * @default "outlined"
   */
  variant?: Variant
  styles?: SelectStylesType
  classes?: SelectClassNamesType
  popupRender?: (menu: VNode) => VNodeChild
}

export interface SelectSemanticClassNames {
  root?: string
  prefix?: string
  suffix?: string
  input?: string
  placeholder?: string
  content?: string
  item?: string
  itemContent?: string
  itemRemove?: string
  clear?: string
}

export interface SelectSemanticStyles {
  root?: CSSProperties
  prefix?: CSSProperties
  suffix?: CSSProperties
  input?: CSSProperties
  placeholder?: CSSProperties
  content?: CSSProperties
  item?: CSSProperties
  itemContent?: CSSProperties
  itemRemove?: CSSProperties
  clear?: CSSProperties
}

export interface SelectPopupSemanticClassNames {
  root?: string
  listItem?: string
  list?: string
}

export interface SelectPopupSemanticStyles {
  root?: CSSProperties
  listItem?: CSSProperties
  list?: CSSProperties
}

export type SelectClassNamesType = SemanticClassNamesType<
  SelectProps,
  SelectSemanticClassNames,
  { popup?: SelectPopupSemanticClassNames }
>

export type SelectStylesType = SemanticStylesType<
  SelectProps,
  SelectSemanticStyles,
  { popup?: SelectPopupSemanticStyles }
>

type RcEventKeys
  = | 'onClear'
    | 'onKeyUp'
    | 'onKeyDown'
    | 'onBlur'
    | 'onClick'
    | 'onActive'
    | 'onChange'
    | 'onDeselect'
    | 'onInputKeyDown'
    | 'onMouseDown'
    | 'onMouseLeave'
    | 'onMouseEnter'
    | 'onFocus'
    | 'onPopupScroll'
    | 'onSelect'
    | 'onSearch'
    | 'optionRender'

export interface SelectProps
  extends Omit<InternalSelectProps, 'mode'
    | 'getInputElement'
    | 'getRawInputElement'
    | 'backfill'
    | 'placement'
    | 'dropdownClassName'
    | 'dropdownStyle'
    | 'classes'
    | 'styles'
    | RcEventKeys>,
  /* @vue-ignore */
  SelectEmitsProps {
  placement?: SelectCommonPlacement
  mode?: 'multiple' | 'tags'
  status?: InputStatus
  /** @deprecated Please use `classes.popup.root` instead */
  popupClassName?: string
  /** @deprecated Please use `classes.popup.root` instead */
  dropdownClassName?: string
  /** @deprecated Please use `styles.popup` instead */
  dropdownStyle?: CSSProperties
  /** @deprecated Please use `popupRender` instead */
  dropdownRender?: SelectProps['popupRender']
  // /** @deprecated Please use `onOpenChange` instead */
  // onDropdownVisibleChange?: SelectProps['onPopupVisibleChange']
  /** @deprecated Please use `popupMatchSelectWidth` instead */
  dropdownMatchSelectWidth?: boolean | number
  popupMatchSelectWidth?: boolean | number
  styles?: SelectStylesType
  classes?: SelectClassNamesType
  optionRender?: (params: { option: OptionParams[0], info: OptionParams[1] }) => any
}

const omitKeys = [
  'onClear',
  'onKeyUp',
  'onKeyDown',
  'onBlur',
  'onClick',
  'onActive',
  'onChange',
  'onDeselect',
  'onInputKeyDown',
  'onMouseDown',
  'onMouseLeave',
  'onMouseEnter',
  'onFocus',
  'onPopupScroll',
  'onPopupVisibleChange',
  'onSelect',
  'onSearch',
  'popupRender',
  'labelRender',
  'optionRender',
  'maxTagPlaceholder',
  'notFoundContent',
]

export type SelectEmits = EmitsMap<{
  'openChange': (open: boolean) => void
  'dropdownVisibleChange': (open: boolean) => void
  'clear': NonNullable<VcSelectProps['onClear']>
  'keydown': NonNullable<VcSelectProps['onKeyDown']>
  'keyup': NonNullable<VcSelectProps['onKeyUp']>
  'blur': NonNullable<VcSelectProps['onBlur']>
  'update:value': (value: SelectValue) => void
  'click': NonNullable<VcSelectProps['onClick']>
  'active': NonNullable<VcSelectProps['onActive']>
  'change': NonNullable<VcSelectProps['onChange']>
  'deselect': NonNullable<VcSelectProps['onDeselect']>
  'inputKeydown': NonNullable<VcSelectProps['onInputKeyDown']>
  'mousedown': NonNullable<VcSelectProps['onMouseDown']>
  'mouseleave': NonNullable<VcSelectProps['onMouseLeave']>
  'mouseenter': NonNullable<VcSelectProps['onMouseEnter']>
  'focus': NonNullable<VcSelectProps['onFocus']>
  'popupScroll': NonNullable<VcSelectProps['onPopupScroll']>
  'select': NonNullable<VcSelectProps['onSelect']>
  'search': NonNullable<VcSelectProps['onSearch']>
}>
export interface SelectEmitsProps {
  onOpenChange?: SelectEmits['openChange']
  onDropdownVisibleChange?: SelectEmits['dropdownVisibleChange']
  onClear?: SelectEmits['clear']
  onKeydown?: SelectEmits['keydown']
  onKeyup?: SelectEmits['keyup']
  onBlur?: SelectEmits['blur']
  'onUpdate:value'?: SelectEmits['update:value']
  onClick?: SelectEmits['click']
  onActive?: SelectEmits['active']
  onChange?: SelectEmits['change']
  onDeselect?: SelectEmits['deselect']
  onInputKeydown?: SelectEmits['inputKeydown']
  onMousedown?: SelectEmits['mousedown']
  onMouseleave?: SelectEmits['mouseleave']
  onMouseenter?: SelectEmits['mouseenter']
  onFocus?: SelectEmits['focus']
  onPopupScroll?: SelectEmits['popupScroll']
  onSelect?: SelectEmits['select']
  onSearch?: SelectEmits['search']
}

type OptionParams = Parameters<NonNullable<VcSelectProps['optionRender']>>

export interface SelectSlots {
  default?: () => any
  suffix?: (info: SelectSuffixRenderInfo) => any
  /** @deprecated Please use `suffix` slot instead. */
  suffixIcon?: () => any
  prefix?: () => any
  tagRender?: SelectProps['tagRender']
  labelRender?: SelectProps['labelRender']
  popupRender?: SelectProps['popupRender']
  optionRender?: (params: { option: OptionParams[0], info: OptionParams[1] }) => any
  maxTagPlaceholder?: (data: any[]) => any
  notFoundContent?: () => any
}

const SECRET_COMBOBOX_MODE_DO_NOT_USE = 'SECRET_COMBOBOX_MODE_DO_NOT_USE'

const defaults = {
  listHeight: 256,
} as any
const Select = defineComponent<
  SelectProps,
  SelectEmits,
  string,
  SlotsType<SelectSlots>
>(
  (props = defaults, { slots, emit, expose, attrs }) => {
    const selectRef = shallowRef<BaseSelectRef>()
    const {
      getPopupContainer: getContextPopupContainer,
      getPrefixCls,
      renderEmpty,
      direction: contextDirection,
      virtual,
      popupMatchSelectWidth: contextPopupMatchSelectWidth,
      popupOverflow,
      showSearch,
      style: contextStyle,
      styles: contextStyles,
      class: contextClassName,
      classes: contextClassNames,
      prefixCls,
      allowClear: contextAllowClear,
      autoComplete: contextAutoComplete,
      clearIcon: contextClearIcon,
      suffix: contextSuffix,
      suffixIcon: contextSuffixIcon,
    } = useComponentBaseConfig('select', props, ['showSearch', 'allowClear', 'autoComplete', 'clearIcon', 'suffix', 'suffixIcon'])
    const getGlobalLocale = useLocaleGetter('global')
    const autoCompleteConfig = useConfigField(useConfig(), 'autoComplete')
    const {
      listItemHeight: customListItemHeight,
      direction: propDirection,
      variant: customizeVariant,
      bordered,
      size: customizeSize,
      classes,
      styles,
    } = toPropsRefs(props, 'listItemHeight', 'direction', 'variant', 'bordered', 'size', 'classes', 'styles')
    const [,token] = useToken()

    const listItemHeight = computed(() => customListItemHeight.value ?? token?.value?.controlHeight)
    const rootPrefixCls = computed(() => getPrefixCls())
    const direction = computed(() => propDirection.value ?? contextDirection.value)

    const { compactSize, compactItemClassnames } = useCompactItemContext(prefixCls, direction)

    const [variant, enableVariantCls] = useVariants('select', customizeVariant, bordered)
    const rootCls = useCSSVarCls(prefixCls)
    const [hashId, cssVarCls] = useStyle(prefixCls, rootCls)

    const mode = computed(() => {
      const { mode: m } = props as InternalSelectProps
      if (m === 'combobox') {
        return undefined
      }
      if (m === SECRET_COMBOBOX_MODE_DO_NOT_USE) {
        return 'combobox'
      }
      return m
    })

    const isMultiple = computed(() => mode.value === 'multiple' || mode.value === 'tags')

    const mergedOnOpenChange = (open: boolean) => {
      emit('openChange', open)
      emit('dropdownVisibleChange', open)
    }

    // ===================== Form Status =====================
    const formItemInputContext = useFormItemInputContext()

    const mergedSize = useSize(ctx => customizeSize.value ?? compactSize.value ?? ctx)

    // ===================== Disabled =====================
    const disabled = useDisabledContext()

    const mergedDisabled = computed(() => props.disabled ?? disabled.value)

    // ========== Merged Props for Semantic ==================
    const mergedProps = computed(() => {
      return {
        ...props,
        variant: variant.value,
        disabled: mergedDisabled.value,
        size: mergedSize.value,
      } as SelectProps
    })

    const contextStyleRoot = useSemanticRootStyle(contextStyle)
    const [mergedClassNames, mergedStyles] = useMergeSemantic<
      SelectClassNamesType,
      SelectStylesType,
      SelectProps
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

    // ===================== Placement =====================
    const memoPlacement = computed(() => {
      const { placement } = props
      if (placement !== undefined) {
        return placement
      }
      return direction.value === 'rtl' ? 'bottomRight' : 'bottomLeft'
    })

    // ====================== Warning ======================
    if (isDev) {
      const maxCount = props.maxCount
      const warning = devUseWarning('Select')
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
        warning.deprecated(!((props as any)[oldProp]), oldProp, newProp)
      })
      warning.deprecated(!slots.suffixIcon, 'suffixIcon', 'suffix')

      warning(
        !(props.showArrow),
        'deprecated',
        '`showArrow` is deprecated which will be removed in next major version. It will be a default behavior, you can hide it by setting `suffix` to null.',
      )

      warning(
        !(typeof maxCount !== 'undefined' && !isMultiple.value),
        'usage',
        '`maxCount` only works with mode `multiple` or `tags`',
      )
    }

    const mergedPopupStyle = computed(() => {
      const { popupStyle, dropdownStyle } = props
      return {
        ...mergedStyles.value.popup?.root,
        ...(popupStyle ?? dropdownStyle),
      }
    })

    // ====================== zIndex =========================
    const [zIndex] = useZIndex('SelectLike', computed(() => (mergedStyles.value?.popup?.root?.zIndex as number) ?? (mergedPopupStyle.value?.zIndex as number)))

    const exposed: SelectRef = {
      focus: options => selectRef.value?.focus(options),
      blur: () => selectRef.value?.blur(),
      scrollTo: arg => selectRef.value?.scrollTo(arg),
    }
    expose(exposed)
    return () => {
      const rawProps = toRaw(props)
      const {
        popupMatchSelectWidth,
        dropdownMatchSelectWidth,
        showArrow,
        dropdownRender,
        status: customStatus,
        allowClear,
        popupClassName,
        dropdownClassName,
        rootClass,
        popupStyle,
        dropdownStyle,
        transitionName,
        builtinPlacements,
        listHeight,
        getPopupContainer,
        maxCount,
        ...rest
      } = rawProps
      const { className, style, restAttrs } = getAttrStyleAndClass(attrs)
      const customSuffix = getCustomSuffix(slots, props)
      const mergedCustomSuffix = customSuffix !== undefined
        ? customSuffix
        : getSlotPropsFnRun(slots, props, 'suffixIcon', false)
      const showSuffix = useShowArrow(mergedCustomSuffix, showArrow)
      const tagRender = slots?.tagRender ?? rawProps?.tagRender
      const mergedPopupMatchSelectWidth = popupMatchSelectWidth ?? dropdownMatchSelectWidth ?? contextPopupMatchSelectWidth.value
      const popupRender = slots?.popupRender ?? rawProps?.popupRender
      const mergedPopupRender = usePopupRender(popupRender || dropdownRender)
      const notFoundContent = getSlotPropsFnRun(slots, props, 'notFoundContent', false)
      const {
        status: contextStatus,
        hasFeedback,
        isFormItemInput,
        feedbackIcon,
      } = formItemInputContext.value || {}
      const mergedStatus = getMergedStatus(contextStatus, customStatus)
      // ===================== Empty =====================
      let mergedNotFound: any
      if (notFoundContent !== undefined) {
        mergedNotFound = notFoundContent
      }
      else if (mode.value === 'combobox') {
        mergedNotFound = null
      }
      else {
        mergedNotFound = renderEmpty?.value?.('Select') || <DefaultRenderEmpty componentName="Select" />
      }

      // ===================== Icons =====================
      const { suffix: mergedSuffix, itemIcon, removeIcon } = useIcons({
        ...rest,
        multiple: isMultiple.value,
        hasFeedback,
        feedbackIcon,
        showSuffix,
        showArrow,
        suffix: mergedCustomSuffix,
        searchIcon: rawProps.showSearch === false ? null : typeof rawProps.showSearch === 'object' ? rawProps.showSearch?.searchIcon : undefined,
        contextSearchIcon: showSearch.value === false ? null : typeof showSearch.value === 'object' ? showSearch.value?.searchIcon : undefined,
        contextSuffix: contextSuffix.value !== undefined ? contextSuffix.value : contextSuffixIcon.value,
        prefixCls: prefixCls.value,
        componentName: 'Select',
      } as any)

      const mergedAllowClear = useAllowClear({
        allowClear,
        clearIcon: (rest as any).clearIcon,
        // AutoComplete uses its own allowClear configuration instead of Select's.
        contextAllowClear: mode.value === 'combobox' ? autoCompleteConfig.value?.allowClear : contextAllowClear.value,
        contextClearIcon: contextClearIcon.value,
        defaultLabel: getGlobalLocale().clear,
      })

      // Forward only props that are set: every undefined key costs a normalisation
      // pass in @v-c/select and each layer below it.
      const selectProps: Record<string, any> = omitUndefined(rest as any, [
        'suffix',
        'suffixIcon',
        'classes',
        'styles',
        'itemIcon',
        'value',
        'showSearch',
        ...omitKeys,
      ])
      const mergedPopupClassName = clsx(
        mergedClassNames.value?.popup?.root,
        popupClassName,
        dropdownClassName,
        {
          [`${prefixCls.value}-dropdown-${direction.value}`]: direction.value === 'rtl',
        },
        rootClass,
        cssVarCls.value,
        rootCls.value,
        hashId.value,
      )

      const mergedClassName = clsx(
        {
          [`${prefixCls.value}-lg`]: mergedSize.value === 'large',
          [`${prefixCls.value}-sm`]: mergedSize.value === 'small',
          [`${prefixCls.value}-rtl`]: direction.value === 'rtl',
          [`${prefixCls.value}-${variant.value}`]: enableVariantCls.value,
          [`${prefixCls.value}-in-form-item`]: isFormItemInput,
        },
        getStatusClassNames(prefixCls.value, mergedStatus, hasFeedback),
        compactItemClassnames.value,
        contextClassName.value,
        className,
        mergedClassNames.value?.root,
        rootClass,
        cssVarCls.value,
        rootCls.value,
        hashId.value,
      )
      // ====================== Render =======================
      const prefix = getSlotPropsFnRun(slots, props, 'prefix')
      const onAttrs = {
        onSelect: (value: any, option: any) => {
          emit('select', value, option)
        },
        onClear: () => {
          emit('clear')
        },
        onKeyDown: (e: any) => {
          emit('keydown', e)
        },
        onKeyUp: (e: any) => {
          emit('keyup', e)
        },
        onBlur: (e: any) => {
          emit('blur', e)
        },
        onFocus: (e: any) => {
          emit('focus', e)
        },
        onClick: (e: any) => {
          emit('click', e)
        },
        onActive: (value: any) => {
          emit('active', value)
        },
        onChange: (value: any, option: any) => {
          emit('update:value', value)
          emit('change', value, option)
        },
        onDeselect: (value: any, option: any) => {
          emit('deselect', value, option)
        },
        onInputKeyDown: (e: any) => {
          emit('inputKeydown', e)
        },
        onMouseDown: (e: any) => {
          emit('mousedown', e)
        },
        // @v-c/select spreads onMouseEnter/onMouseLeave onto its root div as-is, and Vue
        // binds camelCase DOM listeners as `mouse-enter`. Forward DOM-cased listeners
        // instead so they fall through to the native events.
        onMouseleave: (e: any) => {
          emit('mouseleave', e)
        },
        onMouseenter: (e: any) => {
          emit('mouseenter', e)
        },
        onPopupScroll: (e: any) => {
          emit('popupScroll', e)
        },
        onSearch: (value: string) => {
          emit('search', value)
        },
      }
      const labelRender = slots?.labelRender ?? rawProps?.labelRender
      const optionRender = slots?.optionRender ?? rawProps?.optionRender
      if (optionRender) {
        selectProps.optionRender = (option: OptionParams[0], info: OptionParams[1]) => {
          return optionRender({ option, info })
        }
      }
      if (mergedNotFound !== undefined) {
        selectProps.notFoundContent = mergedNotFound
      }
      return (
        <VcSelect
          {...restAttrs as any}
          {...onAttrs}
          ref={selectRef}
          virtual={virtual.value}
          classNames={mergedClassNames.value}
          styles={mergedStyles.value as any}
          showSearch={rawProps?.showSearch ?? showSearch.value}
          {...selectProps}
          maxTagPlaceholder={slots.maxTagPlaceholder}
          labelRender={labelRender}
          style={{ ...mergedStyles.value.root, ...style }}
          popupMatchSelectWidth={mergedPopupMatchSelectWidth}
          transitionName={getTransitionName(rootPrefixCls.value, 'slide-up', transitionName)}
          builtinPlacements={mergedBuiltinPlacements(builtinPlacements, popupOverflow.value)}
          listHeight={listHeight!}
          listItemHeight={listItemHeight.value}
          mode={mode.value}
          prefixCls={prefixCls.value}
          placement={memoPlacement.value}
          direction={direction.value}
          prefix={prefix}
          value={rawProps.value}
          suffix={mergedSuffix}
          menuItemSelectedIcon={itemIcon}
          removeIcon={removeIcon}
          allowClear={mergedAllowClear}
          autoComplete={rawProps.autoComplete ?? contextAutoComplete.value}
          notFoundContent={mergedNotFound}
          className={mergedClassName}
          getPopupContainer={getPopupContainer || getContextPopupContainer}
          popupClassName={mergedPopupClassName}
          disabled={mergedDisabled.value}
          popupStyle={{ ...mergedStyles.value?.popup?.root, ...mergedPopupStyle.value, zIndex: zIndex.value }}
          maxCount={isMultiple.value ? maxCount : undefined}
          tagRender={isMultiple.value ? tagRender : undefined}
          popupRender={mergedPopupRender}
          onPopupVisibleChange={mergedOnOpenChange}
          v-slots={{
            default: slots?.default,
          }}
        />
      )
    }
  },
  {
    name: 'ASelect',
    inheritAttrs: false,
  },
)

;(Select as any).install = (app: App) => {
  app.component(Select.name, Select)
  app.component('ASelectOption', Option as any)
  app.component('ASelectOptGroup', OptGroup as any)
}

;(Select as any).SECRET_COMBOBOX_MODE_DO_NOT_USE = SECRET_COMBOBOX_MODE_DO_NOT_USE
;(Select as any).Option = Option
;(Select as any).OptGroup = OptGroup
export default Select

// We don't care debug panel
/* istanbul ignore next */
const PurePanel = genPurePanel(Select, 'popupAlign')
;(Select as any)._InternalPanelDoNotUseOrYouWillBeFired = PurePanel

export const SelectOption = Option
export const SelectOptGroup = OptGroup
