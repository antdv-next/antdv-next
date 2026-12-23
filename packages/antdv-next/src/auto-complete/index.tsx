import type { BaseSelectRef, SelectProps as VcSelectProps } from '@v-c/select'
import type { App, CSSProperties, SlotsType, VNode, VNodeChild } from 'vue'
import type { SemanticClassNamesType, SemanticStylesType } from '../_util/hooks'
import type { InputStatus } from '../_util/statusUtils'
import type { EmitsMap, VueNode } from '../_util/type'
import type {
  InternalSelectProps,
  SearchConfig,
  SelectPopupSemanticClassNames,
  SelectPopupSemanticStyles,
  SelectProps,
  SelectRef,
  SelectSlots,
} from '../select'
import { Option } from '@v-c/select'
import { clsx } from '@v-c/util'
import { filterEmpty } from '@v-c/util/dist/props-util'
import { omit } from 'es-toolkit'
import { toArray } from 'es-toolkit/compat'
import { computed, defineComponent, getCurrentInstance, isVNode, shallowRef, Text, toRaw } from 'vue'
import { getAttrStyleAndClass, useMergeSemantic, useToArr, useToProps } from '../_util/hooks'
import genPurePanel from '../_util/PurePanel.tsx'
import { getMergedStatus } from '../_util/statusUtils'
import { getSlotPropsFnRun, toPropsRefs } from '../_util/tools'
import { devUseWarning, isDev } from '../_util/warning'
import { useComponentBaseConfig } from '../config-provider/context'
import { useDisabledContext } from '../config-provider/DisabledContext'
import { useSize } from '../config-provider/hooks/useSize'
import { useFormItemInputContext } from '../form/context'
import { useVariants } from '../form/hooks/useVariant'
import Select from '../select'
import { getCustomSuffix } from '../select/useIcons'
import { useCompactItemContext } from '../space/Compact'

export interface AutoCompleteSemanticClassNames {
  root?: string
  prefix?: string
  input?: string
  placeholder?: string
  content?: string
  clear?: string
}

export interface AutoCompleteSemanticStyles {
  root?: CSSProperties
  prefix?: CSSProperties
  input?: CSSProperties
  placeholder?: CSSProperties
  content?: CSSProperties
  clear?: CSSProperties
}

export interface DataSourceItemObject {
  value: string
  text: string
}

export type DataSourceItemType = DataSourceItemObject | VueNode

export type AutoCompleteClassNamesType = SemanticClassNamesType<
  AutoCompleteProps,
  AutoCompleteSemanticClassNames,
  { popup?: SelectPopupSemanticClassNames }
>

export type AutoCompleteStylesType = SemanticStylesType<
  AutoCompleteProps,
  AutoCompleteSemanticStyles,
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

export interface AutoCompleteProps extends
  Omit<
    InternalSelectProps,
    | 'loading'
    | 'mode'
    | 'optionLabelProp'
    | 'labelInValue'
    | 'classes'
    | 'styles'
    | 'getInputElement'
    | 'getRawInputElement'
    | 'showSearch'
    | 'optionFilterProp'
    | 'filterSort'
    | RcEventKeys
  >,
  /* @vue-ignore */
  AutoCompleteEmitsProps {
  /** @deprecated Please use `options` instead */
  dataSource?: DataSourceItemType[]
  status?: InputStatus
  /** @deprecated Please use `classes.popup.root` instead */
  popupClassName?: string
  /** @deprecated Please use `classes.popup.root` instead */
  dropdownClassName?: string
  /** @deprecated Please use `popupMatchSelectWidth` instead */
  dropdownMatchSelectWidth?: boolean | number
  popupMatchSelectWidth?: boolean | number
  styles?: AutoCompleteStylesType
  classes?: AutoCompleteClassNamesType
  /** @deprecated Please use `popupRender` instead */
  dropdownRender?: (menu: VNode) => VNodeChild
  popupRender?: (menu: VNode) => VNodeChild
  /** @deprecated Please use `styles.popup.root` instead */
  dropdownStyle?: CSSProperties
  showSearch?: boolean | Pick<SearchConfig, 'filterOption' | 'onSearch'>
}

export type AutoCompleteEmits = EmitsMap<{
  'openChange': (open: boolean) => void
  'dropdownVisibleChange': (open: boolean) => void
  'clear': NonNullable<VcSelectProps['onClear']>
  'keydown': NonNullable<VcSelectProps['onKeyDown']>
  'keyup': NonNullable<VcSelectProps['onKeyUp']>
  'blur': NonNullable<VcSelectProps['onBlur']>
  'update:value': (value: any) => void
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
export interface AutoCompleteEmitsProps {
  onOpenChange?: AutoCompleteEmits['openChange']
  onDropdownVisibleChange?: AutoCompleteEmits['dropdownVisibleChange']
  onClear?: AutoCompleteEmits['clear']
  onKeydown?: AutoCompleteEmits['keydown']
  onKeyup?: AutoCompleteEmits['keyup']
  onBlur?: AutoCompleteEmits['blur']
  'onUpdate:value'?: AutoCompleteEmits['update:value']
  onClick?: AutoCompleteEmits['click']
  onActive?: AutoCompleteEmits['active']
  onChange?: AutoCompleteEmits['change']
  onDeselect?: AutoCompleteEmits['deselect']
  onInputKeydown?: AutoCompleteEmits['inputKeydown']
  onMousedown?: AutoCompleteEmits['mousedown']
  onMouseleave?: AutoCompleteEmits['mouseleave']
  onMouseenter?: AutoCompleteEmits['mouseenter']
  onFocus?: AutoCompleteEmits['focus']
  onPopupScroll?: AutoCompleteEmits['popupScroll']
  onSelect?: AutoCompleteEmits['select']
  onSearch?: AutoCompleteEmits['search']
}

export type AutoCompleteRef = SelectRef

export interface AutoCompleteSlots {
  default?: () => any
  suffix?: SelectSlots['suffix']
  /** @deprecated Please use `suffix` slot instead. */
  suffixIcon?: SelectSlots['suffixIcon']
  prefix?: SelectSlots['prefix']
  tagRender?: SelectSlots['tagRender']
  labelRender?: SelectSlots['labelRender']
  popupRender?: SelectSlots['popupRender']
  optionRender?: SelectSlots['optionRender']
  maxTagPlaceholder?: SelectSlots['maxTagPlaceholder']
  notFoundContent?: SelectSlots['notFoundContent']
}

function isSelectOptionOrSelectOptGroup(child: any): boolean {
  return child?.type && (child.type.isSelectOption || child.type.isSelectOptGroup)
}

const omitKeys: (keyof AutoCompleteProps)[] = [
  'dataSource',
  'dropdownClassName',
  'popupClassName',
  'dropdownMatchSelectWidth',
  'dropdownRender',
  'dropdownStyle',
  'classes',
  'styles',
  'popupRender',
  'onOpenChange',
  'onDropdownVisibleChange',
  'suffix',
  'suffixIcon',
]

const InternalAutoComplete = defineComponent<
  AutoCompleteProps,
  AutoCompleteEmits,
  string,
  SlotsType<AutoCompleteSlots>
>(
  (props, { slots, emit, attrs, expose }) => {
    const { prefixCls, direction } = useComponentBaseConfig('select', props)
    const { classes, styles, variant: customizeVariant, bordered } = toPropsRefs(props, 'classes', 'styles', 'variant', 'bordered')
    const instance = getCurrentInstance()

    const selectRef = shallowRef<BaseSelectRef>()
    const exposed: AutoCompleteRef = {
      focus: options => selectRef.value?.focus(options),
      blur: () => selectRef.value?.blur(),
      scrollTo: arg => selectRef.value?.scrollTo(arg),
    }
    expose(exposed)

    const mergedOnOpenChange = (open: boolean) => {
      if (instance?.vnode.props?.onOpenChange) {
        emit('openChange', open)
      }
      else {
        emit('dropdownVisibleChange', open)
      }
    }

    // Resolve the inherited values the same way as Select, so semantic functions receive the real ones
    const { compactSize } = useCompactItemContext(prefixCls, direction)
    const mergedSize = useSize(ctx => props.size ?? compactSize.value ?? ctx)
    const disabled = useDisabledContext()
    const mergedDisabled = computed(() => props.disabled ?? disabled.value)
    const formItemInputContext = useFormItemInputContext()
    const mergedStatus = computed(() => getMergedStatus(formItemInputContext.value?.status, props.status))
    const [mergedVariant] = useVariants('select', customizeVariant, bordered)

    const mergedProps = computed(() => {
      return {
        ...props,
        popupMatchSelectWidth: props.popupMatchSelectWidth ?? props.dropdownMatchSelectWidth,
        popupRender: props.popupRender ?? props.dropdownRender,
        size: mergedSize.value,
        disabled: mergedDisabled.value,
        status: mergedStatus.value,
        variant: mergedVariant.value,
      } as AutoCompleteProps
    })

    const [mergedClassNames, mergedStyles] = useMergeSemantic<
      AutoCompleteClassNamesType,
      AutoCompleteStylesType,
      AutoCompleteProps
    >(
      useToArr(classes),
      useToArr(styles),
      useToProps(mergedProps),
      computed(() => ({
        popup: {
          _default: 'root',
        },
      })),
    )

    return () => {
      const rawProps = toRaw(props)
      const { className, style, restAttrs } = getAttrStyleAndClass(attrs)
      const forwardedAttrs = omit(restAttrs, ['onOpenChange', 'onDropdownVisibleChange'])
      const childNodes = toArray(filterEmpty(slots.default?.() ?? []))
      const hasSelectOptions = !!childNodes.length && isSelectOptionOrSelectOptGroup(childNodes[0])

      let customizeInput: any
      if (
        childNodes.length === 1
        && isVNode(childNodes[0])
        && childNodes[0].type !== Text
        && !isSelectOptionOrSelectOptGroup(childNodes[0])
      ) {
        [customizeInput] = childNodes
      }

      const getInputElement = customizeInput ? () => customizeInput : undefined
      const customizeInputPlaceholder = customizeInput?.props?.placeholder
      const forwardedSlots = Object.fromEntries(
        Object.entries(slots).filter(([key]) => key !== 'default' && key !== 'suffix' && key !== 'suffixIcon'),
      ) as Omit<AutoCompleteSlots, 'default' | 'suffix' | 'suffixIcon'>
      const customSuffix = getCustomSuffix(slots, props)
      const mergedSuffix = customSuffix !== undefined
        ? customSuffix
        : (getSlotPropsFnRun(slots, props, 'suffixIcon', false) ?? null)

      let optionChildren: any = []
      if (hasSelectOptions) {
        optionChildren = childNodes
      }
      else if (rawProps.dataSource) {
        optionChildren = rawProps.dataSource.map((item) => {
          if (isVNode(item)) {
            return item
          }
          switch (typeof item) {
            case 'string':
              return (
                <Option key={item} value={item}>
                  {item}
                </Option>
              )
            case 'object': {
              const { value: optionValue, text } = item as DataSourceItemObject
              return (
                <Option key={optionValue} value={optionValue}>
                  {text}
                </Option>
              )
            }
            default:
              return null
          }
        })
      }
      optionChildren = filterEmpty(optionChildren)

      if (isDev) {
        const warning = devUseWarning('AutoComplete')
        warning(
          !(customizeInput && rawProps.size !== undefined),
          'usage',
          'You need to control style self instead of setting `size` when using customize input.',
        )

        const deprecatedProps = {
          dropdownMatchSelectWidth: 'popupMatchSelectWidth',
          dropdownStyle: 'styles.popup.root',
          dropdownClassName: 'classes.popup.root',
          popupClassName: 'classes.popup.root',
          dropdownRender: 'popupRender',
          dataSource: 'options',
          suffixIcon: 'suffix',
        }

        Object.entries(deprecatedProps).forEach(([oldProp, newProp]) => {
          warning.deprecated(!((props as any)[oldProp]), oldProp, newProp)
        })
        warning.deprecated(!slots.suffixIcon, 'suffixIcon', 'suffix')
      }

      const mergedPopupRender = rawProps.popupRender ?? rawProps.dropdownRender
      const mergedPopupMatchSelectWidth = rawProps.popupMatchSelectWidth ?? rawProps.dropdownMatchSelectWidth

      const finalClassNames = {
        root: clsx(
          `${prefixCls.value}-auto-complete`,
          mergedClassNames.value.root,
          {
            [`${prefixCls.value}-customize`]: customizeInput,
          },
          className,
        ),
        prefix: mergedClassNames.value.prefix,
        input: mergedClassNames.value.input,
        placeholder: mergedClassNames.value.placeholder,
        content: mergedClassNames.value.content,
        clear: mergedClassNames.value.clear,
        popup: {
          root: clsx(
            rawProps.popupClassName,
            rawProps.dropdownClassName,
            mergedClassNames.value.popup?.root,
          ),
          list: mergedClassNames.value.popup?.list,
          listItem: mergedClassNames.value.popup?.listItem,
        },
      }

      const finalStyles = {
        root: mergedStyles.value.root,
        prefix: mergedStyles.value.prefix,
        input: mergedStyles.value.input,
        placeholder: mergedStyles.value.placeholder,
        content: mergedStyles.value.content,
        clear: mergedStyles.value.clear,
        popup: {
          root: {
            ...rawProps.dropdownStyle,
            ...mergedStyles?.value?.popup?.root,
          },
          list: mergedStyles.value.popup?.list,
          listItem: mergedStyles.value.popup?.listItem,
        },
      }

      const selectProps: Record<string, any> = omit(rawProps, omitKeys)
      if (selectProps.placeholder === undefined && customizeInputPlaceholder !== undefined) {
        selectProps.placeholder = customizeInputPlaceholder
      }
      const onAttrs = {
        onSelect: (value: any, option: any) => {
          emit('select', value, option)
        },
        onClear: () => {
          emit('clear')
        },
        onKeydown: (e: any) => {
          emit('keydown', e)
        },
        onKeyup: (e: any) => {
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
          emit('change', value, option)
        },
        onDeselect: (value: any, option: any) => {
          emit('deselect', value, option)
        },
        onInputKeydown: (e: any) => {
          emit('inputKeydown', e)
        },
        onMousedown: (e: any) => {
          emit('mousedown', e)
        },
        onMouseleave: (e: any) => {
          emit('mouseleave', e)
        },
        onMouseenter: (e: any) => {
          emit('mouseenter', e)
        },
        onPopupScroll: (e: any) => {
          emit('popupScroll', e)
        },
        onSearch: (value: any) => {
          emit('search', value)
        },
      }

      const inputProps = getInputElement ? ({ getInputElement } as any) : {}
      return (
        <Select
          {...forwardedAttrs}
          {...selectProps}
          {...onAttrs}
          {...inputProps}
          ref={selectRef}
          v-slots={forwardedSlots}
          prefixCls={prefixCls.value}
          classes={finalClassNames as any}
          styles={finalStyles as any}
          style={style}
          popupRender={mergedPopupRender}
          popupMatchSelectWidth={mergedPopupMatchSelectWidth}
          mode={(Select as any).SECRET_COMBOBOX_MODE_DO_NOT_USE as SelectProps['mode']}
          suffix={mergedSuffix}
          onOpenChange={mergedOnOpenChange}
          {...{
            'onUpdate:value': (value: any) => emit('update:value', value),
          }}
        >
          {optionChildren}
        </Select>
      )
    }
  },
  {
    name: 'AAutoComplete',
    inheritAttrs: false,
  },
)

const AutoComplete = InternalAutoComplete as typeof InternalAutoComplete & {
  Option: typeof Option
  install: (app: App) => void
  _InternalPanelDoNotUseOrYouWillBeFired: any
}

// We don't care debug panel
/* istanbul ignore next */
const PurePanel = genPurePanel(InternalAutoComplete, 'popupAlign', (props: any) => {
  return omit(props, ['visible'])
})

AutoComplete.Option = Option

AutoComplete._InternalPanelDoNotUseOrYouWillBeFired = PurePanel

AutoComplete.install = (app: App): void => {
  app.component(AutoComplete.name, AutoComplete)
  app.component('AAutoCompleteOption', Option as any)
}

export { Option }
export default AutoComplete
