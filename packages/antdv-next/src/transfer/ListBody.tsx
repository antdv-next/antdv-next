import type { KeyWiseTransferItem, RenderedItem, TransferKey, TransferListBodyProps } from './interface'
import { clsx } from '@v-c/util'
import { computed, defineComponent, isVNode, ref, toRaw, watch } from 'vue'
import Pagination from '../pagination'
import ListItem from './ListItem'

export type ExistPagination = Exclude<TransferListBodyProps<KeyWiseTransferItem>['pagination'], boolean>

interface DefaultListBodyProps<RecordType> extends TransferListBodyProps<RecordType> {
  selectedKeysSet?: ReadonlySet<TransferKey>
  parentUpdates?: number
}

export interface ListBodyRef<RecordType extends KeyWiseTransferItem> {
  items?: RenderedItem<RecordType>[]
}

function parsePagination(pagination?: ExistPagination) {
  const defaultPagination = {
    simple: true,
    showSizeChanger: false,
    showLessItems: false,
  }

  return { ...defaultPagination, ...pagination }
}

/** Whether a label has components, whose slots may read values that are not reactive. */
function hasComponent(node: any): boolean {
  if (Array.isArray(node)) {
    return node.some(hasComponent)
  }
  return isVNode(node)
    && (typeof node.type === 'object' || typeof node.type === 'function' || hasComponent(node.children))
}

const TransferListBody = defineComponent<
  DefaultListBodyProps<KeyWiseTransferItem>
>(
  (props, { expose }) => {
    const current = ref(1)

    const selectedKeysSet = computed<ReadonlySet<TransferKey>>(
      () => props.selectedKeysSet ?? new Set(props.selectedKeys),
    )

    const mergedPagination = computed(() => {
      if (!props.pagination) {
        return null
      }
      const convertPagination = typeof props.pagination === 'object' ? props.pagination : {}
      return parsePagination(convertPagination)
    })

    const pageSize = ref(mergedPagination.value?.pageSize ?? 10)
    watch(
      () => mergedPagination.value?.pageSize,
      (nextPageSize) => {
        if (nextPageSize) {
          pageSize.value = nextPageSize
        }
      },
    )

    watch(
      [() => props.filteredRenderItems.length, mergedPagination, pageSize],
      () => {
        if (mergedPagination.value) {
          const maxPageCount = Math.ceil(props.filteredRenderItems.length / pageSize.value)
          current.value = Math.min(current.value, maxPageCount || 1)
        }
      },
    )

    const memoizedItems = computed(() => {
      if (!mergedPagination.value) {
        return props.filteredRenderItems
      }
      const start = (current.value - 1) * pageSize.value
      const end = current.value * pageSize.value
      return props.filteredRenderItems.slice(start, end)
    })

    expose({
      get items() {
        return memoizedItems.value
      },
    })

    const onInternalClick = (item: KeyWiseTransferItem, e: MouseEvent) => {
      props.onItemSelect(item.key, !selectedKeysSet.value.has(item.key), e, props.filteredItems)
    }

    const onRemove = (item: KeyWiseTransferItem) => {
      props.onItemRemove?.([item.key])
    }

    const onPageChange = (cur: number) => {
      current.value = cur
    }

    const onSizeChange = (cur: number, size: number) => {
      current.value = cur
      pageSize.value = size
    }

    return () => {
      const rawProps = toRaw(props)
      const {
        classes = {},
        styles = {},
        prefixCls,
        showRemove,
        filteredRenderItems,
        disabled,
        onScroll,
        remove,
        parentUpdates,
      } = rawProps
      const paginationNode = mergedPagination.value
        ? (
            <Pagination
              size="small"
              disabled={disabled}
              simple={mergedPagination.value.simple}
              pageSize={pageSize.value}
              showLessItems={mergedPagination.value.showLessItems}
              showSizeChanger={mergedPagination.value.showSizeChanger}
              class={`${prefixCls}-pagination`}
              total={filteredRenderItems.length}
              current={current.value}
              onChange={onPageChange}
              onShowSizeChange={onSizeChange}
            />
          )
        : null

      return (
        <>
          <ul
            class={clsx(`${prefixCls}-content`, classes.list, {
              [`${prefixCls}-content-show-remove`]: showRemove,
            })}
            style={styles.list}
            onScroll={onScroll}
          >
            {(memoizedItems.value || []).map(({ renderedEl, renderedText, item }) => (
              <ListItem
                key={item.key}
                prefixCls={prefixCls}
                classes={classes}
                styles={styles}
                item={item}
                renderedText={renderedText}
                renderedEl={renderedEl}
                parentUpdates={hasComponent(renderedEl) ? parentUpdates : undefined}
                showRemove={showRemove}
                onClick={onInternalClick}
                onRemove={onRemove}
                removeLabel={remove}
                checked={selectedKeysSet.value.has(item.key)}
                // Read here as well: `item` may be mutated in place without being reactive
                disabled={disabled || item.disabled}
              />
            ))}
          </ul>
          {paginationNode}
        </>
      )
    }
  },
  {
    name: 'ATransferListBody',
    inheritAttrs: false,
  },
)

export default TransferListBody
