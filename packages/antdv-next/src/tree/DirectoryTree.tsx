import type { BasicDataNode, DataNode, EventDataNode, Key } from '@v-c/tree'
import type { EmitFn, PublicProps, SlotsType } from 'vue'
import type { EmitsMap } from '../_util/type.ts'
import type { AntdTreeNodeAttribute, TreeEmits, TreeProps, TreeRef, TreeSlots } from './Tree.tsx'
import { FileOutlined, FolderOpenOutlined, FolderOutlined } from '@antdv-next/icons'
import { conductExpandParent, convertDataToEntities, convertTreeToData } from '@v-c/tree'
import { clsx } from '@v-c/util'
import { filterEmpty } from '@v-c/util/dist/props-util'
import { omit } from 'es-toolkit'
import { computed, defineComponent, shallowRef, toRaw, watch } from 'vue'
import { getAttrStyleAndClass } from '../_util/hooks'
import { useTrackedSlots } from '../_util/hooks/useTrackedSlots'
import { useComponentBaseConfig } from '../config-provider/context.ts'
import Tree from './Tree.tsx'

import { calcRangeKeys, convertDirectoryKeysToNodes } from './utils/dictUtil.ts'

export type ExpandAction = false | 'click' | 'doubleClick'

export interface DirectoryTreeProps<T extends BasicDataNode = DataNode> extends TreeProps<T>,
  /* @vue-ignore */
  DirectoryTreeEmitsProps<T> {
  expandAction?: ExpandAction
}

export type DirectoryTreeEmits<T extends BasicDataNode = DataNode> = EmitsMap<TreeEmits<T> & {

}>
export type DirectoryTreeEmitsProps<T extends BasicDataNode = DataNode> = {
  [K in keyof DirectoryTreeEmits<T> as `on${Capitalize<string & K>}`]?: DirectoryTreeEmits<T>[K]
}
export type DirectoryTreeEmitsType = DirectoryTreeEmitsProps
export interface DirectoryTreeSlots<T extends BasicDataNode = DataNode> extends TreeSlots<T> {}

export type DirectoryTreeRef = TreeRef

interface DirectoryTreeInstance<T extends BasicDataNode = DataNode> extends DirectoryTreeRef {
  $props: DirectoryTreeProps<T> & PublicProps
  $emit: EmitFn<DirectoryTreeEmits<T>>
  $slots: DirectoryTreeSlots<T>
}

export interface DirectoryTreeConstructor {
  new<T extends BasicDataNode = DataNode>(props: DirectoryTreeProps<T>): DirectoryTreeInstance<T>
  /**
   * Non-generic fallback signature, see `TreeConstructor` in `./Tree.tsx`.
   */
  new (props: DirectoryTreeProps<any>): DirectoryTreeInstance<any>
}

function getIcon(props: AntdTreeNodeAttribute) {
  const { isLeaf, expanded } = props
  if (isLeaf) {
    return <FileOutlined />
  }
  return expanded ? <FolderOpenOutlined /> : <FolderOutlined />
}

function getTreeData(
  { treeData, children }: { treeData?: DirectoryTreeProps<BasicDataNode>['treeData'], children: any[] },
): DataNode[] {
  return (treeData as DataNode[] | undefined) || convertTreeToData(children)
}

const DirectoryTree = defineComponent<
  DirectoryTreeProps<BasicDataNode>,
  DirectoryTreeEmits,
  string,
  SlotsType<DirectoryTreeSlots>
>(
  (props, { slots, emit, expose, attrs }) => {
    const trackedSlots = useTrackedSlots(slots)
    // Shift click usage
    const lastSelectedKey = shallowRef<Key>()
    const cachedSelectedKeys = shallowRef<Key[]>()

    const children = computed(() => filterEmpty(trackedSlots.default?.()))

    const getInitExpandedKeys = () => {
      const { defaultExpandAll, defaultExpandParent = true } = props
      let _children: any = children.value
      if (_children.length < 1) {
        _children = undefined
      }
      const { keyEntities } = convertDataToEntities(getTreeData({ ...props, children: _children }), {
        fieldNames: props.fieldNames,
      })

      if (props.expandedKeys !== undefined) {
        const controlledKeys = props.expandedKeys ?? []
        return props.autoExpandParent || defaultExpandParent
          ? conductExpandParent(controlledKeys, keyEntities)
          : controlledKeys
      }

      let initExpandedKeys: Key[]
      if (defaultExpandAll) {
        initExpandedKeys = Object.values(keyEntities).map(({ key }) => key)
      }
      else if (defaultExpandParent) {
        initExpandedKeys = conductExpandParent(
          props.defaultExpandedKeys || [],
          keyEntities,
        )
      }
      else {
        initExpandedKeys = props.defaultExpandedKeys || []
      }
      return initExpandedKeys
    }

    const selectedKeys = shallowRef<Key[]>(props?.defaultSelectedKeys || [])

    const mergedSelectedKeys = computed(() =>
      props.selectedKeys !== undefined ? props.selectedKeys : selectedKeys.value,
    )

    const expandedKeys = shallowRef<Key[]>(getInitExpandedKeys())

    watch(
      () => props.selectedKeys,
      () => {
        if (props.selectedKeys !== selectedKeys.value) {
          selectedKeys.value = props?.selectedKeys || []
        }
      },
    )

    watch(() => props.expandedKeys, () => {
      if (props.expandedKeys !== expandedKeys.value) {
        expandedKeys.value = props?.expandedKeys || []
      }
    })

    const onExpand = (
      keys: Key[],
      info: {
        node: EventDataNode<any>
        expanded: boolean
        nativeEvent: MouseEvent
      },
    ) => {
      // Keep the internal expanded state in sync in uncontrolled mode so that
      // shift range selection can see the currently expanded nodes.
      if (props.expandedKeys === undefined) {
        expandedKeys.value = keys
      }
      emit('update:expandedKeys', keys)
      emit('expand', keys, info)
    }

    const onSelect = (keys: Key[], event: {
      event: 'select'
      selected: boolean
      node: any
      selectedNodes: DataNode[]
      nativeEvent: MouseEvent
    }) => {
      const { multiple, fieldNames } = props
      const { node, nativeEvent } = event
      const { key = '' } = node
      let _children: any = children.value
      if (_children.length < 1) {
        _children = undefined
      }
      const treeData = getTreeData({ ...props, children: _children })
      // const newState: DirectoryTreeState = {};

      // We need wrap this event since some value is not same
      const newEvent = {
        ...event,
        selected: true, // Directory selected always true
      }
      // Windows / Mac single pick
      const ctrlPick: boolean = nativeEvent?.ctrlKey || nativeEvent?.metaKey
      const shiftPick: boolean = nativeEvent?.shiftKey
      const rangeKeys = multiple && shiftPick && !ctrlPick
        ? calcRangeKeys({
            treeData,
            expandedKeys: expandedKeys.value,
            startKey: key,
            endKey: lastSelectedKey.value,
            fieldNames,
          })
        : []

      // Generate new selected keys
      let newSelectedKeys: Key[]
      if (multiple && ctrlPick) {
        // Control click
        newSelectedKeys = keys
        lastSelectedKey.value = key
        cachedSelectedKeys.value = newSelectedKeys
        newEvent.selectedNodes = convertDirectoryKeysToNodes(treeData, newSelectedKeys, fieldNames)
      }
      else if (multiple && shiftPick && rangeKeys.length) {
        // Shift click
        newSelectedKeys = Array.from(
          new Set([
            ...(cachedSelectedKeys.value || []),
            ...rangeKeys,
          ]),
        )
        newEvent.selectedNodes = convertDirectoryKeysToNodes(treeData, newSelectedKeys, fieldNames)
      }
      else {
        // Single click, or start a new range when the Shift anchor is unavailable.
        newSelectedKeys = [key]
        lastSelectedKey.value = key
        cachedSelectedKeys.value = newSelectedKeys
        newEvent.selectedNodes = convertDirectoryKeysToNodes(treeData, newSelectedKeys, fieldNames)
      }
      if (props.selectedKeys === undefined) {
        selectedKeys.value = newSelectedKeys
      }
      emit('update:selectedKeys', newSelectedKeys)
      emit('select', newSelectedKeys, newEvent)
    }
    const { prefixCls, direction } = useComponentBaseConfig('tree', props)
    const treeRef = shallowRef<TreeRef>()

    const exposed: DirectoryTreeRef = {
      scrollTo: scroll => treeRef.value?.scrollTo?.(scroll),
    }
    expose(exposed)
    return () => {
      const rawProps = toRaw(props)
      const {
        showIcon = true,
        expandAction = 'click',
        ...otherProps
      } = rawProps
      const { className, style, restAttrs } = getAttrStyleAndClass(attrs)

      const connectClassName = clsx(
        `${prefixCls.value}-directory`,
        {
          [`${prefixCls.value}-directory-rtl`]: direction.value === 'rtl',
        },
        className,
      )
      const onAttrs: Partial<DirectoryTreeEmitsType> = {
        onCheck(checked, info) {
          emit('check', checked, info)
          emit('update:checkedKeys', Array.isArray(checked) ? checked : checked?.checked ?? [])
        },
        onClick(...args) {
          emit('click', ...args)
        },
        onBlur(e) {
          emit('blur', e)
        },
        onLoad(loadKeys, info) {
          emit('load', loadKeys, info)
        },
        onFocus(e) {
          emit('focus', e)
        },
        onActiveChange(key) {
          emit('activeChange', key)
          emit('update:activeKey', key!)
        },
        onDrop(info) {
          emit('drop', info)
        },
        onDragend(info) {
          emit('dragend', info)
        },
        onDragenter(info) {
          emit('dragenter', info)
        },
        onDragleave(info) {
          emit('dragleave', info)
        },
        onDragover(info) {
          emit('dragover', info)
        },
        onDoubleClick(...args) {
          emit('doubleClick', ...args)
          emit('dblclick', ...args)
        },
        onContextmenu(e) {
          emit('contextmenu', e)
        },
        onKeydown(e) {
          emit('keydown', e)
        },
        onScroll(e) {
          emit('scroll', e)
        },
        onRightClick(info) {
          emit('rightClick', info)
        },
        onDragstart(info) {
          emit('dragstart', info)
        },
        onMouseenter(e) {
          emit('mouseenter', e)
        },
        onMouseleave(e) {
          emit('mouseleave', e)
        },
      }

      return (
        <Tree
          ref={treeRef}
          {...restAttrs}
          {...omit(otherProps, ['prefixCls', 'defaultExpandAll'])}
          {...onAttrs as any}
          icon={rawProps?.icon ?? getIcon}
          blockNode={rawProps?.blockNode ?? true}
          showIcon={showIcon}
          expandAction={expandAction}
          prefixCls={prefixCls.value}
          class={connectClassName}
          style={style}
          expandedKeys={expandedKeys.value}
          selectedKeys={mergedSelectedKeys.value}
          onSelect={onSelect}
          onExpand={onExpand}
          v-slots={slots}
        />
      )
    }
  },
  {
    name: 'ADirectoryTree',
    inheritAttrs: false,
  },
)

export default DirectoryTree
