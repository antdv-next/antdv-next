import type { SlotsType } from 'vue'
import type {
  KeyWiseTransferItem,
  TransferClassNamesType,
  TransferDirection,
  TransferEmits,
  TransferKey,
  TransferProps,
  TransferSlots,
  TransferStylesType,
} from './interface'
import { clsx } from '@v-c/util'
import { filterEmpty } from '@v-c/util/dist/props-util'
import { isEqual } from 'es-toolkit'
import { computed, defineComponent, shallowRef, toRaw } from 'vue'
import { getAttrStyleAndClass, useMergeSemantic, useMultipleSelect, useSemanticRootStyle, useToArr, useToProps } from '../_util/hooks'
import { useParentUpdates } from '../_util/hooks/useParentUpdates'
import { useTrackedSlots } from '../_util/hooks/useTrackedSlots'
import { isNonNullable } from '../_util/is'
import { getMergedStatus, getStatusClassNames } from '../_util/statusUtils'
import { getSlotPropsFnRun, toPropsRefs } from '../_util/tools'
import { groupDisabledKeysMap, groupKeysMap } from '../_util/transKeys'
import { devUseWarning, isDev } from '../_util/warning'
import { useComponentBaseConfig } from '../config-provider/context'
import { DefaultRenderEmpty } from '../config-provider/defaultRenderEmpty'
import { useDisabledContext } from '../config-provider/DisabledContext'
import useCSSVarCls from '../config-provider/hooks/useCSSVarCls'
import { useFormItemInputContext } from '../form/context'
import defaultLocale from '../locale/en_US'
import useLocale from '../locale/useLocale'
import Actions from './Actions'
import useData from './hooks/useData'
import useSelection from './hooks/useSelection'
import Section from './Section'

import useStyle from './style'

const defaults = {
  dataSource: [],
  targetKeys: [],
  selectedKeys: undefined,
  selectAllLabels: [],
  showSearch: false,
  showSelectAll: true,
  oneWay: false,
} as any

export interface InternalTransferProps<RecordType = any> extends TransferProps<RecordType>,
  /* @vue-ignore */
  TransferEmitsProps {}

export interface TransferEmitsProps {
  onChange?: TransferEmits['change']
  onSelectChange?: TransferEmits['selectChange']
  onSearch?: TransferEmits['search']
  onScroll?: TransferEmits['scroll']
  'onUpdate:targetKeys'?: TransferEmits['update:targetKeys']
  'onUpdate:selectedKeys'?: TransferEmits['update:selectedKeys']
}

export interface TransferRef {
  nativeElement: HTMLDivElement
}

function hasEnabledSelection(items: KeyWiseTransferItem[], keys: TransferKey[]) {
  if (!keys.length) {
    return false
  }
  const selected = new Set(keys)
  return items.some(({ key, disabled }) => isNonNullable(key) && selected.has(key) && !disabled)
}

const Transfer = defineComponent<
  InternalTransferProps,
  TransferEmits,
  string,
  SlotsType<TransferSlots>
>(
  (props = defaults, { slots, attrs, emit, expose }) => {
    const trackedSlots = useTrackedSlots(slots)
    const parentUpdates = useParentUpdates()
    const {
      prefixCls,
      direction,
      class: contextClassName,
      style: contextStyle,
      classes: contextClassNames,
      styles: contextStyles,
      selectionsIcon: contextSelectionsIcon,
      renderEmpty,
    } = useComponentBaseConfig('transfer', props, ['selectionsIcon'])

    const { disabled, classes, styles, rootClass } = toPropsRefs(props, 'disabled', 'classes', 'styles', 'rootClass')

    const contextDisabled = useDisabledContext()
    const mergedDisabled = computed(() => disabled.value ?? contextDisabled.value)

    const formItemInputContext = useFormItemInputContext()
    const hasFeedback = computed(() => formItemInputContext.value.hasFeedback)
    const mergedStatus = computed(() => getMergedStatus(formItemInputContext.value.status, props.status))

    // =========== Merged Props for Semantic ==========
    const mergedProps = computed(() => ({
      ...props,
      disabled: mergedDisabled.value,
      status: mergedStatus.value,
    }) as TransferProps)

    const rootCls = useCSSVarCls(prefixCls)
    const [hashId, cssVarCls] = useStyle(prefixCls, rootCls)

    const normalizeNodes = (nodes: any) => filterEmpty(Array.isArray(nodes) ? nodes : [nodes])
    const getSlotNodes = (slot?: () => any) => {
      if (!slot) {
        return undefined
      }
      const items = normalizeNodes(slot())
      return items.length ? items : undefined
    }

    const mergedActions = computed(() => {
      const slotActions = getSlotNodes(trackedSlots.actions)
      if (slotActions?.length) {
        return slotActions
      }
      return normalizeNodes(props.actions ?? props.operations ?? [])
    })

    const dataSource = computed(() => props.dataSource || [])
    const targetKeys = computed(() => props.targetKeys || [])

    const [mergedDataSource, leftDataSource, rightDataSource] = useData(
      dataSource,
      computed(() => props.rowKey),
      targetKeys,
    )

    const [
      sourceSelectedKeys,
      targetSelectedKeys,
      setSourceSelectedKeys,
      setTargetSelectedKeys,
    ] = useSelection(leftDataSource, rightDataSource, computed(() => props.selectedKeys))

    const [leftMultipleSelect, updateLeftPrevSelectedIndex] = useMultipleSelect((item: any) => item.key)
    const [rightMultipleSelect, updateRightPrevSelectedIndex] = useMultipleSelect((item: any) => item.key)
    const prevDataKeysRef: Record<TransferDirection, TransferKey[]> = {
      left: [],
      right: [],
    }

    const setStateKeys = (
      directionValue: TransferDirection,
      keys: TransferKey[] | ((prevKeys: TransferKey[]) => TransferKey[]),
    ) => {
      if (directionValue === 'left') {
        const nextKeys = typeof keys === 'function' ? keys(sourceSelectedKeys.value || []) : keys
        setSourceSelectedKeys(nextKeys)
        return nextKeys
      }
      const nextKeys = typeof keys === 'function' ? keys(targetSelectedKeys.value || []) : keys
      setTargetSelectedKeys(nextKeys)
      return nextKeys
    }

    const setPrevSelectedIndex = (directionValue: TransferDirection, value: null | number) => {
      const updatePrevSelectedIndex = directionValue === 'left'
        ? updateLeftPrevSelectedIndex
        : updateRightPrevSelectedIndex
      updatePrevSelectedIndex(value)
    }

    const leftFilter = (e: Event) => {
      setPrevSelectedIndex('left', null)
      emit('search', 'left', (e.target as HTMLInputElement)?.value || '')
    }

    const rightFilter = (e: Event) => {
      setPrevSelectedIndex('right', null)
      emit('search', 'right', (e.target as HTMLInputElement)?.value || '')
    }

    const handleLeftClear = () => {
      setPrevSelectedIndex('left', null)
      emit('search', 'left', '')
    }

    const handleRightClear = () => {
      setPrevSelectedIndex('right', null)
      emit('search', 'right', '')
    }

    const handleSelectChange = (directionValue: TransferDirection, holder: TransferKey[]) => {
      if (directionValue === 'left') {
        emit('selectChange', holder, targetSelectedKeys.value)
      }
      else {
        emit('selectChange', sourceSelectedKeys.value, holder)
      }
    }

    const emitSelectedKeysUpdate = (sourceKeys: TransferKey[], targetKeysValue: TransferKey[]) => {
      emit('update:selectedKeys', [...sourceKeys, ...targetKeysValue])
    }

    const getTitles = (transferLocale: any) => props.titles ?? transferLocale.titles ?? []

    const handleLeftScroll = (e: Event) => {
      emit('scroll', 'left', e)
    }

    const handleRightScroll = (e: Event) => {
      emit('scroll', 'right', e)
    }

    const moveTo = (directionValue: TransferDirection) => {
      const moveKeys = directionValue === 'right' ? sourceSelectedKeys.value : targetSelectedKeys.value
      const dataSourceDisabledKeysMap = groupDisabledKeysMap(mergedDataSource.value)
      const newMoveKeys = moveKeys.filter(key => !dataSourceDisabledKeysMap.has(key))
      const newMoveKeysMap = groupKeysMap(newMoveKeys)

      const newTargetKeys = directionValue === 'right'
        ? newMoveKeys.concat(targetKeys.value)
        : targetKeys.value.filter(targetKey => !newMoveKeysMap.has(targetKey))

      const oppositeDirection = directionValue === 'right' ? 'left' : 'right'
      const nextOppositeKeys = setStateKeys(oppositeDirection, [])
      handleSelectChange(oppositeDirection, nextOppositeKeys)
      if (directionValue === 'right') {
        emitSelectedKeysUpdate([], targetSelectedKeys.value)
      }
      else {
        emitSelectedKeysUpdate(sourceSelectedKeys.value, [])
      }

      emit('update:targetKeys', newTargetKeys)
      emit('change', newTargetKeys, directionValue, newMoveKeys)
    }

    const moveToLeft = () => {
      moveTo('left')
      setPrevSelectedIndex('left', null)
    }

    const moveToRight = () => {
      moveTo('right')
      setPrevSelectedIndex('right', null)
    }

    const onItemSelectAll = (
      directionValue: TransferDirection,
      keys: TransferKey[],
      checkAll: boolean | 'replace',
    ) => {
      const prevKeys = directionValue === 'left' ? sourceSelectedKeys.value : targetSelectedKeys.value
      let mergedCheckedKeys: TransferKey[] = []

      if (checkAll === 'replace') {
        mergedCheckedKeys = keys
      }
      else if (checkAll) {
        mergedCheckedKeys = Array.from(new Set<TransferKey>([...prevKeys, ...keys]))
      }
      else {
        const selectedKeysMap = groupKeysMap(keys)
        mergedCheckedKeys = prevKeys.filter(key => !selectedKeysMap.has(key))
      }

      setStateKeys(directionValue, mergedCheckedKeys)
      handleSelectChange(directionValue, mergedCheckedKeys)

      const nextSourceKeys = directionValue === 'left' ? mergedCheckedKeys : sourceSelectedKeys.value
      const nextTargetKeys = directionValue === 'left' ? targetSelectedKeys.value : mergedCheckedKeys
      emitSelectedKeysUpdate(nextSourceKeys, nextTargetKeys)
      setPrevSelectedIndex(directionValue, null)
    }

    const onLeftItemSelectAll = (keys: TransferKey[], checkAll: boolean) => {
      onItemSelectAll('left', keys, checkAll)
    }

    const onRightItemSelectAll = (keys: TransferKey[], checkAll: boolean) => {
      onItemSelectAll('right', keys, checkAll)
    }

    const handleSingleSelect = (
      directionValue: TransferDirection,
      holder: Set<TransferKey>,
      selectedKey: TransferKey,
      checked: boolean,
      currentSelectedIndex: number,
    ) => {
      const isSelected = holder.has(selectedKey)
      if (isSelected) {
        holder.delete(selectedKey)
        setPrevSelectedIndex(directionValue, null)
      }
      if (checked) {
        holder.add(selectedKey)
        setPrevSelectedIndex(directionValue, currentSelectedIndex)
      }
    }

    const handleMultipleSelect = (
      directionValue: TransferDirection,
      data: any[],
      holder: Set<TransferKey>,
      currentSelectedIndex: number,
    ) => {
      const isLeftDirection = directionValue === 'left'
      const multipleSelect = isLeftDirection ? leftMultipleSelect : rightMultipleSelect
      multipleSelect(currentSelectedIndex, data, holder)
    }

    const onItemSelect = (
      directionValue: TransferDirection,
      selectedKey: TransferKey,
      checked: boolean,
      multiple?: boolean,
      filteredItems?: KeyWiseTransferItem[],
    ) => {
      const isLeftDirection = directionValue === 'left'
      const holder = [...(isLeftDirection ? sourceSelectedKeys.value : targetSelectedKeys.value)]
      const holderSet = new Set(holder)
      const data = (filteredItems ?? (isLeftDirection ? leftDataSource.value : rightDataSource.value))
        .filter(item => !item?.disabled)
      const currentSelectedIndex = data.findIndex(item => item.key === selectedKey)
      const dataKeys = data.map(item => item.key)
      const prevDataKeys = prevDataKeysRef[directionValue]
      const isSameData = dataKeys.length === prevDataKeys.length
        && dataKeys.every((key, index) => key === prevDataKeys[index])
      prevDataKeysRef[directionValue] = dataKeys

      if (multiple && holder.length > 0 && isSameData) {
        handleMultipleSelect(directionValue, data as any, holderSet, currentSelectedIndex)
      }
      else {
        handleSingleSelect(directionValue, holderSet, selectedKey, checked, currentSelectedIndex)
      }
      const holderArr = Array.from(holderSet)
      handleSelectChange(directionValue, holderArr)
      setStateKeys(directionValue, holderArr)

      const nextSourceKeys = directionValue === 'left' ? holderArr : sourceSelectedKeys.value
      const nextTargetKeys = directionValue === 'left' ? targetSelectedKeys.value : holderArr
      emitSelectedKeysUpdate(nextSourceKeys, nextTargetKeys)
    }

    const onLeftItemSelect = (
      selectedKey: TransferKey,
      checked: boolean,
      e?: MouseEvent,
      filteredItems?: KeyWiseTransferItem[],
    ) => {
      onItemSelect('left', selectedKey, checked, e?.shiftKey, filteredItems)
    }

    const onRightItemSelect = (
      selectedKey: TransferKey,
      checked: boolean,
      e?: MouseEvent,
      filteredItems?: KeyWiseTransferItem[],
    ) => {
      onItemSelect('right', selectedKey, checked, e?.shiftKey, filteredItems)
    }

    const onRightItemRemove = (keys: TransferKey[]) => {
      const hasTargetSelected = targetSelectedKeys.value.length > 0
      setStateKeys('right', [])
      if (hasTargetSelected) {
        handleSelectChange('right', [])
      }
      emitSelectedKeysUpdate(sourceSelectedKeys.value, [])
      const removedKeys = new Set(keys)
      const nextTargetKeys = targetKeys.value.filter(key => !removedKeys.has(key))
      emit('update:targetKeys', nextTargetKeys)
      emit('change', nextTargetKeys, 'left', [...keys])
    }

    const handleListStyle = (directionValue: TransferDirection) => {
      if (typeof props.listStyle === 'function') {
        return props.listStyle({ direction: directionValue })
      }
      return props.listStyle || {}
    }

    const contextStyleRoot = useSemanticRootStyle(contextStyle)
    const [mergedClassNames, mergedStyles] = useMergeSemantic<
      TransferClassNamesType,
      TransferStylesType,
      TransferProps
    >(
      useToArr(contextClassNames, classes),
      useToArr(contextStyles, contextStyleRoot as any, styles),
      useToProps(mergedProps),
      computed(() => ({
        source: {},
        target: {},
      })),
    )

    // ant-design 6.4 #57101: merge per-side (source/target) overrides on top
    // of the shared classes/styles. The merged result is what gets handed to
    // each <Section>, so callers can override either both sides at once via
    // top-level `section`/`header`/… or per side via `source`/`target`.
    const SECTION_SEMANTIC_KEYS = ['section', 'header', 'title', 'body', 'list', 'item', 'itemIcon', 'itemContent', 'footer'] as const
    function mergeSideClasses(side: 'source' | 'target') {
      const sideOverrides = (mergedClassNames.value as any)[side] ?? {}
      const next: Record<string, any> = { ...mergedClassNames.value }
      SECTION_SEMANTIC_KEYS.forEach((key) => {
        if (sideOverrides[key]) {
          next[key] = clsx(mergedClassNames.value[key], sideOverrides[key])
        }
      })
      return next
    }
    function mergeSideStyles(side: 'source' | 'target') {
      const sideOverrides = (mergedStyles.value as any)[side] ?? {}
      const next: Record<string, any> = { ...mergedStyles.value }
      SECTION_SEMANTIC_KEYS.forEach((key) => {
        if (sideOverrides[key]) {
          next[key] = { ...(mergedStyles.value as any)[key], ...sideOverrides[key] }
        }
      })
      return next
    }

    // Every item receives these objects, so keep them while nothing changed
    const sourceClasses = computed(() => mergeSideClasses('source'))
    const targetClasses = computed(() => mergeSideClasses('target'))
    // Merged for every render: the `source` and `target` of plain styles may be changed in place
    const createSideStyles = (side: 'source' | 'target') => {
      let current: Record<string, any> | undefined
      return () => {
        const next = mergeSideStyles(side)
        if (!isEqual(current, next)) {
          current = next
        }
        return current
      }
    }
    const getSourceStyles = createSideStyles('source')
    const getTargetStyles = createSideStyles('target')

    const [contextLocale] = useLocale('Transfer', defaultLocale.Transfer)

    const listLocale = computed(() => ({
      ...contextLocale?.value,
      notFoundContent: renderEmpty?.value?.('Transfer') || <DefaultRenderEmpty componentName="Transfer" />,
      ...(props.locale || {}),
    }))

    const titles = computed(() => getSlotNodes(trackedSlots.titles) ?? getTitles(listLocale.value))
    const mergedLabelRender = computed(() => {
      if (!trackedSlots.labelRender && !props.labelRender) {
        return undefined
      }
      return (item: any) => getSlotPropsFnRun(trackedSlots, props, 'labelRender', true, item)
    })
    // Called once per list: a vnode must not be rendered in two places
    const getSelectionsIcon = () =>
      getSlotPropsFnRun(slots, props, 'selectionsIcon', false) ?? contextSelectionsIcon.value

    const mergedPagination = computed(() => (!trackedSlots.default ? props.pagination : false))
    const mergedShowSelectAll = computed(() => props.showSelectAll ?? true)
    const mergedSelectAllLabels = computed(() => props.selectAllLabels ?? [])

    const leftActive = computed(() =>
      hasEnabledSelection(rightDataSource.value, targetSelectedKeys.value),
    )

    const rightActive = computed(() =>
      hasEnabledSelection(leftDataSource.value, sourceSelectedKeys.value),
    )

    const renderList = computed(() => {
      if (!trackedSlots.default) {
        return undefined
      }
      return (listProps: any) => trackedSlots.default?.(listProps)
    })

    const mergedRender = computed(() => {
      return (item: any) => getSlotPropsFnRun(trackedSlots, props, 'render', true, item)
    })

    const mergedFooter = computed(() => {
      if (!trackedSlots.footer && !props.footer) {
        return undefined
      }
      return (listProps: any, info?: { direction: TransferDirection }) => {
        if (trackedSlots.footer) {
          return trackedSlots.footer({ props: listProps, info })
        }
        return props.footer?.(listProps, info)
      }
    })

    if (isDev) {
      const warning = devUseWarning('Transfer')
      warning(!props.pagination || !slots.default, 'usage', '`pagination` not support customize render list.')
      ;[
        ['listStyle', 'styles.section'],
        ['operationStyle', 'styles.actions'],
        ['operations', 'actions'],
      ].forEach(([deprecatedName, newName]) => {
        warning.deprecated(!((props as any)[deprecatedName!] !== undefined), deprecatedName!, newName!)
      })
    }

    const nativeElementRef = shallowRef<HTMLDivElement>()
    expose({
      nativeElement: nativeElementRef,
    })

    return () => {
      const rawProps = toRaw(props)
      const { className, style, restAttrs } = getAttrStyleAndClass(attrs)
      const mergedClassName = clsx(
        prefixCls.value,
        {
          [`${prefixCls.value}-disabled`]: mergedDisabled.value,
          [`${prefixCls.value}-customize-list`]: !!slots.default,
          [`${prefixCls.value}-rtl`]: direction.value === 'rtl',
        },
        getStatusClassNames(prefixCls.value, mergedStatus.value, hasFeedback.value),
        contextClassName.value,
        rootClass.value,
        cssVarCls.value,
        rootCls.value,
        hashId.value,
        mergedClassNames.value.root,
        className,
      )

      const rootStyle = {
        ...mergedStyles.value.root,
        ...style,
      }

      const leftTitle = titles.value[0]
      const rightTitle = titles.value[1]

      return (
        <div ref={nativeElementRef} class={mergedClassName} style={rootStyle} {...restAttrs}>
          <Section
            prefixCls={prefixCls.value}
            style={handleListStyle('left')}
            classes={sourceClasses.value}
            styles={getSourceStyles()}
            titleText={leftTitle}
            dataSource={leftDataSource.value as any}
            filterOption={rawProps.filterOption}
            checkedKeys={sourceSelectedKeys.value}
            handleFilter={leftFilter}
            handleClear={handleLeftClear}
            onItemSelect={onLeftItemSelect}
            onItemSelectAll={onLeftItemSelectAll as any}
            render={mergedRender.value}
            labelRender={mergedLabelRender.value}
            showSearch={rawProps.showSearch}
            renderList={renderList.value}
            footer={mergedFooter.value as any}
            onScroll={handleLeftScroll}
            disabled={mergedDisabled.value}
            direction="left"
            showSelectAll={mergedShowSelectAll.value}
            selectAllLabel={mergedSelectAllLabels.value[0]}
            pagination={mergedPagination.value as any}
            selectionsIcon={getSelectionsIcon()}
            {...listLocale.value}
            parentUpdates={parentUpdates.value}
          />
          <Actions
            class={clsx(`${prefixCls.value}-actions`, mergedClassNames.value.actions)}
            rightActive={rightActive.value}
            moveToRight={moveToRight}
            leftActive={leftActive.value}
            actions={mergedActions.value}
            moveToLeft={moveToLeft}
            style={{
              ...rawProps.operationStyle,
              ...mergedStyles.value.actions,
            }}
            disabled={mergedDisabled.value}
            direction={direction.value}
            oneWay={rawProps.oneWay}
          />
          <Section
            prefixCls={prefixCls.value}
            style={handleListStyle('right')}
            classes={targetClasses.value}
            styles={getTargetStyles()}
            titleText={rightTitle}
            dataSource={rightDataSource.value as any}
            filterOption={rawProps.filterOption}
            checkedKeys={targetSelectedKeys.value}
            handleFilter={rightFilter}
            handleClear={handleRightClear}
            onItemSelect={onRightItemSelect}
            onItemSelectAll={onRightItemSelectAll as any}
            onItemRemove={onRightItemRemove}
            render={mergedRender.value}
            labelRender={mergedLabelRender.value}
            showSearch={rawProps.showSearch}
            renderList={renderList.value}
            footer={mergedFooter.value as any}
            onScroll={handleRightScroll}
            disabled={mergedDisabled.value}
            direction="right"
            showSelectAll={mergedShowSelectAll.value}
            selectAllLabel={mergedSelectAllLabels.value[1]}
            showRemove={rawProps.oneWay}
            pagination={mergedPagination.value as any}
            selectionsIcon={getSelectionsIcon()}
            {...listLocale.value}
            parentUpdates={parentUpdates.value}
          />
        </div>
      )
    }
  },
  {
    name: 'ATransfer',
    inheritAttrs: false,
  },
)

export default Transfer
