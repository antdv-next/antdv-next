import type { MenuProps } from '../menu'
import type {
  KeyWiseTransferItem,
  RenderResult,
  RenderResultObject,
  TransferListProps,
  TransferSearchOption,
} from './interface'
import type { ListBodyRef } from './ListBody'
import { DownOutlined } from '@antdv-next/icons'
import { clsx } from '@v-c/util'
import { filterEmpty } from '@v-c/util/dist/props-util'
import { omit } from 'es-toolkit'
import { computed, defineComponent, isVNode, ref, toRaw } from 'vue'
import { isRenderable } from '../_util/is'
import { normalizeStyle } from '../_util/styleUtils'
import { cloneIfVNode } from '../_util/vueNode'
import Checkbox from '../checkbox'
import Dropdown from '../dropdown'
import { OmitProps } from './interface'
import DefaultListBody from './ListBody'
import Search from './search'

const defaultRender = () => null

function isRenderResultPlainObject(result: RenderResult): result is RenderResultObject {
  return !!(result && !isVNode(result) && Object.prototype.toString.call(result) === '[object Object]')
}

function getEnabledItemKeys<RecordType extends KeyWiseTransferItem>(items: RecordType[]) {
  return items.reduce<RecordType['key'][]>((keys, data) => {
    if (!data.disabled) {
      keys.push(data.key)
    }
    return keys
  }, [])
}

function getTextFromRenderResult<RecordType extends KeyWiseTransferItem>(
  renderResult: RenderResult,
  item: RecordType,
): string {
  for (const v of [renderResult, item.title, item.key]) {
    if (typeof v === 'string' || typeof v === 'number') {
      return String(v)
    }
  }
  return ''
}

const isValidIcon = (icon: any) => icon !== undefined

function getShowSearchOption(showSearch: boolean | TransferSearchOption) {
  if (showSearch && typeof showSearch === 'object') {
    return {
      ...showSearch,
      defaultValue: showSearch.defaultValue || '',
    }
  }
  return {
    defaultValue: '',
    placeholder: '',
  }
}

interface TransferSectionProps extends TransferListProps<KeyWiseTransferItem> {
  /** Renders again when it changes, as slots and render functions may read plain values */
  parentUpdates?: number
}

const TransferSection = defineComponent<TransferSectionProps>(
  (props) => {
    const sectionPrefixCls = computed(() => `${props.prefixCls}-section`)
    const listPrefixCls = computed(() => `${props.prefixCls}-list`)
    const dataSource = computed(() => props.dataSource || [])

    const searchOptions = getShowSearchOption(props.showSearch || false)
    const searchValue = ref(searchOptions.defaultValue)
    // Keep the query while the search field is hidden, but do not filter with it
    const filterValue = computed(() => props.showSearch ? searchValue.value : '')
    const listBodyRef = ref<ListBodyRef<KeyWiseTransferItem> | null>(null)

    const internalHandleFilter = (e: Event) => {
      const target = e?.target as HTMLInputElement | null
      searchValue.value = target?.value ?? ''
      props.handleFilter(e)
    }

    const internalHandleClear = () => {
      searchValue.value = ''
      props.handleClear()
    }

    const matchFilter = (text: string, item: KeyWiseTransferItem) => {
      if (typeof props.filterOption === 'function') {
        return props.filterOption(filterValue.value, item, props.direction)
      }
      return text.includes(filterValue.value)
    }

    const renderItem = (item: KeyWiseTransferItem) => {
      const renderResult = (props.render || defaultRender)(item)
      const isRenderResultPlain = isRenderResultPlainObject(renderResult)
      const labelNode = props.labelRender?.(item)
      let mergedLabel: any = null
      if (Array.isArray(labelNode)) {
        const labelNodes = filterEmpty(labelNode)
        if (labelNodes.length) {
          mergedLabel = labelNodes
        }
      }
      else if (labelNode !== undefined && labelNode !== null) {
        mergedLabel = labelNode
      }
      const renderedEl = mergedLabel ?? (isRenderResultPlain ? renderResult.label : renderResult)
      const renderedText = isRenderResultPlain
        ? renderResult.value
        : getTextFromRenderResult(renderResult, item)
      return {
        item,
        renderedEl,
        renderedText,
      }
    }

    const notFoundContentEle = computed(() =>
      Array.isArray(props.notFoundContent)
        ? props.notFoundContent[props.direction === 'left' ? 0 : 1]
        : props.notFoundContent,
    )

    const filteredItems = computed(() => {
      const filterItems: KeyWiseTransferItem[] = []
      const filterRenderItems: any[] = []
      dataSource.value.forEach((item) => {
        const renderedItem = renderItem(item)
        if (filterValue.value && !matchFilter(renderedItem.renderedText, item)) {
          return
        }
        filterItems.push(item)
        filterRenderItems.push(renderedItem)
      })
      return { filterItems, filterRenderItems }
    })

    const checkedKeysSet = computed(() => new Set(props.checkedKeys))

    const checkedActiveItems = computed(() =>
      filteredItems.value.filterItems
        .filter(item => checkedKeysSet.value.has(item.key) && !item.disabled),
    )

    const checkStatus = computed(() => {
      if (checkedActiveItems.value.length === 0) {
        return 'none'
      }
      if (filteredItems.value.filterItems.every(item => checkedKeysSet.value.has(item.key) || !!item.disabled)) {
        return 'all'
      }
      return 'part'
    })

    const renderListBody = () => {
      const search = props.showSearch
        ? (
            <div class={`${listPrefixCls.value}-body-search-wrapper`}>
              <Search
                prefixCls={`${listPrefixCls.value}-search`}
                onChange={internalHandleFilter}
                onClear={internalHandleClear}
                placeholder={searchOptions.placeholder || props.searchPlaceholder}
                value={filterValue.value}
                disabled={props.disabled}
              />
            </div>
          )
        : null

      const listProps = {
        ...omit(toRaw(props), [...OmitProps, 'parentUpdates']),
        filteredItems: filteredItems.value.filterItems,
        filteredRenderItems: filteredItems.value.filterRenderItems,
        selectedKeys: props.checkedKeys,
        classes: props.classes,
        styles: props.styles,
      }

      const raw = props.renderList
        ? props.renderList({
            ...listProps,
            onItemSelect: (key: any, check: any) => listProps.onItemSelect(key, check),
          })
        : null

      const slotNodes = raw != null
        ? filterEmpty(Array.isArray(raw) ? raw : [raw])
        : []
      const customize = slotNodes.length > 0

      let bodyContent: any

      if (!customize) {
        bodyContent = (
          <DefaultListBody
            ref={listBodyRef}
            {...listProps}
            prefixCls={listPrefixCls.value}
            selectedKeysSet={checkedKeysSet.value}
            parentUpdates={props.parentUpdates}
          />
        )
      }
      else {
        bodyContent = slotNodes.length === 1 ? slotNodes[0] : slotNodes
      }

      const bodyNode = customize
        ? <div class={`${listPrefixCls.value}-body-customize-wrapper`}>{bodyContent}</div>
        : (filteredItems.value.filterItems.length
            ? bodyContent
            : <div class={`${listPrefixCls.value}-body-not-found`}>{cloneIfVNode(notFoundContentEle.value)}</div>)

      return (
        <div
          class={clsx(
            `${listPrefixCls.value}-body`,
            { [`${listPrefixCls.value}-body-with-search`]: props.showSearch },
            props.classes?.body,
          )}
          style={props.styles?.body}
        >
          {search}
          {bodyNode}
        </div>
      )
    }

    const getSelectAllLabel = (selectedCount: number, totalCount: number) => {
      if (isRenderable(props.selectAllLabel)) {
        return typeof props.selectAllLabel === 'function'
          ? props.selectAllLabel({ selectedCount, totalCount })
          : props.selectAllLabel
      }
      const unit = totalCount > 1 ? props.itemsUnit : props.itemUnit
      return `${selectedCount > 0 ? `${selectedCount}/` : ''}${totalCount} ${unit}`
    }

    return () => {
      const rawProps = toRaw(props)
      const checkBox = (
        <Checkbox
          skipGroup
          disabled={!filteredItems.value.filterItems.some(d => !d.disabled) || rawProps.disabled}
          checked={checkStatus.value === 'all'}
          indeterminate={checkStatus.value === 'part'}
          class={`${listPrefixCls.value}-checkbox`}
          onChange={() => {
            // Only select enabled items
            props.onItemSelectAll?.(
              getEnabledItemKeys(filteredItems.value.filterItems),
              checkStatus.value !== 'all',
            )
          }}
        />
      )

      // Always forward `direction`; sniffing the callback arity is unreliable
      const footerDom = rawProps.footer?.(props, { direction: rawProps.direction })

      const listFooter = footerDom
        ? (
            <div class={clsx(`${listPrefixCls.value}-footer`, rawProps.classes?.footer)} style={rawProps.styles?.footer}>
              {footerDom}
            </div>
          )
        : null

      const checkAllCheckbox = !rawProps.showRemove && !rawProps.pagination && checkBox

      let items: MenuProps['items']

      if (rawProps.showRemove) {
        items = [
          rawProps.pagination
            ? {
                key: 'removeCurrent',
                label: rawProps.removeCurrent,
                onClick() {
                  const pageKeys = getEnabledItemKeys(
                    (listBodyRef.value?.items || []).map(entity => entity.item),
                  )
                  props.onItemRemove?.(pageKeys)
                },
              }
            : null,
          {
            key: 'removeAll',
            label: rawProps.removeAll,
            onClick() {
              props.onItemRemove?.(getEnabledItemKeys(filteredItems.value.filterItems))
            },
          },
        ].filter(Boolean)
      }
      else {
        items = [
          {
            key: 'selectAll',
            label: checkStatus.value === 'all' ? rawProps.deselectAll : rawProps.selectAll,
            onClick() {
              const keys = getEnabledItemKeys(filteredItems.value.filterItems)
              // Compare against the rendered check state, not the key counts:
              // while filtering, `keys` covers only the visible items so the
              // length comparison misreads a fully-checked list as unchecked.
              props.onItemSelectAll?.(keys, checkStatus.value !== 'all')
            },
          },
          rawProps.pagination
            ? {
                key: 'selectCurrent',
                label: rawProps.selectCurrent,
                onClick() {
                  const pageItems = listBodyRef.value?.items || []
                  props.onItemSelectAll?.(getEnabledItemKeys(pageItems.map(entity => entity.item)), true)
                },
              }
            : null,
          {
            key: 'selectInvert',
            label: rawProps.selectInvert,
            onClick() {
              // A custom list does not render the default body, so there is no page to read from
              const itemsToInvert = listBodyRef.value?.items?.map(entity => entity.item)
                ?? filteredItems.value.filterItems
              const availablePageItemKeys = getEnabledItemKeys(itemsToInvert)
              const newCheckedKeysSet = new Set(checkedKeysSet.value)
              availablePageItemKeys.forEach((key) => {
                if (checkedKeysSet.value.has(key)) {
                  newCheckedKeysSet.delete(key)
                }
                else {
                  newCheckedKeysSet.add(key)
                }
              })
              props.onItemSelectAll?.([...newCheckedKeysSet], 'replace')
            },
          },
        ].filter(Boolean)
      }

      const dropdown = (
        <Dropdown class={`${listPrefixCls.value}-header-dropdown`} menu={{ items }} disabled={rawProps.disabled}>
          {isValidIcon(props.selectionsIcon) ? props.selectionsIcon : <DownOutlined />}
        </Dropdown>
      )

      return (
        <div
          class={clsx(sectionPrefixCls.value, rawProps.classes?.section, {
            [`${sectionPrefixCls.value}-with-pagination`]: !!rawProps.pagination,
            [`${sectionPrefixCls.value}-with-footer`]: !!footerDom,
          })}
          style={{ ...(normalizeStyle(rawProps.style) || {}), ...rawProps.styles?.section }}
        >
          <div class={clsx(`${listPrefixCls.value}-header`, rawProps.classes?.header)} style={rawProps.styles?.header}>
            {rawProps.showSelectAll
              ? (
                  <>
                    {checkAllCheckbox}
                    {dropdown}
                  </>
                )
              : null}
            <span class={`${listPrefixCls.value}-header-selected`}>
              {getSelectAllLabel(checkedActiveItems.value.length, filteredItems.value.filterItems.length)}
            </span>
            <span class={clsx(`${listPrefixCls.value}-header-title`, rawProps.classes?.title)} style={rawProps.styles?.title}>
              {rawProps.titleText}
            </span>
          </div>
          {renderListBody()}
          {listFooter}
        </div>
      )
    }
  },
  {
    name: 'ATransferList',
    inheritAttrs: false,
  },
)

export default TransferSection
