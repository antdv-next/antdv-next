import type { DefaultOptionType, CascaderProps as VcCascaderProps } from '@v-c/cascader'
import type { SlotsType } from 'vue'
import type { EmitsMap } from '../_util/type'
import type { CascaderProps } from './index'
import { Panel as VcCascaderPanel } from '@v-c/cascader'
import { clsx } from '@v-c/util'
import { computed, defineComponent, toRaw } from 'vue'
import { getAttrStyleAndClass } from '../_util/hooks'
import { getSlotPropsFnRun, getSlotPropsFnRunWithFallback, toPropsRefs } from '../_util/tools'
import { useComponentBaseConfig } from '../config-provider/context'
import { DefaultRenderEmpty } from '../config-provider/defaultRenderEmpty'
import { useDisabledContext } from '../config-provider/DisabledContext'
import useCSSVarCls from '../config-provider/hooks/useCSSVarCls'
import useBase from './hooks/useBase'
import useCheckable from './hooks/useCheckable'
import useIcons from './hooks/useIcons'
import useStyle from './style'

import usePanelStyle from './style/panel'

export type PanelPickType
  = | 'value'
    | 'defaultValue'
    | 'changeOnSelect'
    | 'options'
    | 'prefixCls'
    | 'fieldNames'
    | 'showCheckedStrategy'
    | 'loadData'
    | 'expandTrigger'
    | 'expandIcon'
    | 'loadingIcon'
    | 'direction'
    | 'notFoundContent'
    | 'disabled'
    | 'optionRender'
    | 'multiple'
    | 'rootClass'

export interface CascaderPanelProps<
  OptionType extends DefaultOptionType = DefaultOptionType,
  ValueField extends keyof OptionType = keyof OptionType,
  Multiple extends boolean = boolean,
> extends Pick<CascaderProps<OptionType, ValueField, Multiple>, PanelPickType>,
  /* @vue-ignore */
  CascaderPanelEmitsProps {}

export type CascaderPanelEmits = EmitsMap<{
  'change': NonNullable<VcCascaderProps['onChange']>
  'update:value': (value: any) => void
}>
export interface CascaderPanelEmitsProps {
  onChange?: CascaderPanelEmits['change']
  'onUpdate:value'?: CascaderPanelEmits['update:value']
}

export interface CascaderPanelSlots {
  expandIcon?: () => any
  loadingIcon?: () => any
  notFoundContent?: () => any
  optionRender?: (option: DefaultOptionType) => any
}

const CascaderPanel = defineComponent<
  CascaderPanelProps,
  CascaderPanelEmits,
  string,
  SlotsType<CascaderPanelSlots>
>(
  (props, { attrs, emit, slots }) => {
    const {
      prefixCls: customizePrefixCls,
      direction: propDirection,
    } = toPropsRefs(props, 'prefixCls', 'direction')
    const { cascaderPrefixCls, direction: mergedDirection, renderEmpty } = useBase(
      customizePrefixCls,
      propDirection,
    )

    const { expandIcon: contextExpandIcon, loadingIcon: contextLoadingIcon } = useComponentBaseConfig('cascader', props, ['expandIcon', 'loadingIcon'])
    const isRtl = computed(() => mergedDirection.value === 'rtl')

    const rootCls = useCSSVarCls(cascaderPrefixCls)
    const [hashId, cssVarCls] = useStyle(cascaderPrefixCls, rootCls)
    usePanelStyle(cascaderPrefixCls)

    const disabled = useDisabledContext()
    const mergedDisabled = computed(() => props.disabled ?? disabled.value)

    const onChange: VcCascaderProps['onChange'] = (value, selectedOptions) => {
      emit('change', value, selectedOptions)
      emit('update:value', value)
    }

    return () => {
      const rawProps = toRaw(props)
      const {
        rootClass,
        multiple,
        optionRender,
        expandIcon,
        prefixCls: _prefixCls,
        direction: _direction,
        loadingIcon,
        ...rest
      } = rawProps
      const { className, style, restAttrs } = getAttrStyleAndClass(attrs)
      const customExpandIcon = getSlotPropsFnRunWithFallback(slots, rawProps, 'expandIcon')
      const customLoadingIcon = getSlotPropsFnRunWithFallback(slots, rawProps, 'loadingIcon')
      const { expandIcon: mergedExpandIcon, loadingIcon: mergedLoadingIcon } = useIcons({
        contextExpandIcon: contextExpandIcon.value,
        contextLoadingIcon: contextLoadingIcon.value,
        expandIcon: customExpandIcon,
        loadingIcon: customLoadingIcon,
        isRtl: isRtl.value,
      })
      const checkable = useCheckable(cascaderPrefixCls.value, multiple)

      const slotNotFound = getSlotPropsFnRun(slots, rawProps, 'notFoundContent', false)
      let mergedNotFoundContent = slotNotFound
      if (slotNotFound === undefined) {
        mergedNotFoundContent = renderEmpty.value?.('Cascader') || <DefaultRenderEmpty componentName="Cascader" />
      }

      const mergedOptionRender = slots.optionRender
        ? (option: DefaultOptionType) => slots.optionRender?.(option)
        : optionRender

      return (
        <VcCascaderPanel
          {...restAttrs}
          {...rest as any}
          checkable={checkable}
          prefixCls={cascaderPrefixCls.value}
          className={clsx(
            rootClass,
            cssVarCls.value,
            rootCls.value,
            hashId.value,
            className,
          )}
          style={style}
          notFoundContent={mergedNotFoundContent}
          direction={mergedDirection.value}
          expandIcon={mergedExpandIcon}
          loadingIcon={mergedLoadingIcon}
          disabled={mergedDisabled.value}
          optionRender={mergedOptionRender}
          onChange={onChange}
        />
      )
    }
  },
  {
    name: 'ACascaderPanel',
    inheritAttrs: false,
  },
)

export default CascaderPanel
