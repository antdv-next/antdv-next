import type { DataNode, Key } from '@v-c/tree'
import type { DirectoryTreeProps } from '..'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { defineComponent, ref } from 'vue'
import Tree from '..'
import { mountTest, rtlTest } from '/@tests/shared'
import { mount, waitFakeTimer } from '/@tests/utils'

const { DirectoryTree, TreeNode } = Tree

function renderTreeNodes() {
  return (
    <>
      <TreeNode key="0-0" title="parent 0">
        <TreeNode key="0-0-0" title="child 0-0" />
        <TreeNode key="0-0-1" title="child 0-1" />
      </TreeNode>
      <TreeNode key="0-1" title="parent 1">
        <TreeNode key="0-1-0" title="child 1-0" />
        <TreeNode key="0-1-1" title="child 1-1" />
      </TreeNode>
    </>
  )
}

function mountDirectoryTree(props?: DirectoryTreeProps & { [prop: string]: unknown }) {
  return mount(DirectoryTree, {
    props,
    slots: {
      default: renderTreeNodes,
    },
    attachTo: document.body,
  })
}

describe('directory Tree', () => {
  mountTest(DirectoryTree)
  rtlTest(DirectoryTree)

  beforeEach(() => {
    vi.useFakeTimers()
  })

  afterEach(() => {
    vi.clearAllTimers()
    vi.useRealTimers()
    document.body.innerHTML = ''
  })

  describe('expand', () => {
    it('click', async () => {
      const onExpand = vi.fn()
      const wrapper = mountDirectoryTree({ onExpand })

      await wrapper.find('.ant-tree-node-content-wrapper').trigger('click')
      await waitFakeTimer(0, 1)
      expect(onExpand).toHaveBeenCalledWith(['0-0'], expect.anything())
      onExpand.mockReset()

      await wrapper.find('.ant-tree-node-content-wrapper').trigger('click')
      await waitFakeTimer(0, 1)
      expect(onExpand).toHaveBeenCalledWith([], expect.anything())
      wrapper.unmount()
    })

    it('double click', async () => {
      const onExpand = vi.fn()
      const wrapper = mountDirectoryTree({ expandAction: 'doubleClick', onExpand })

      await wrapper.find('.ant-tree-node-content-wrapper').trigger('dblclick')
      await waitFakeTimer(0, 1)
      expect(onExpand).toHaveBeenCalledWith(['0-0'], expect.anything())
      onExpand.mockReset()

      await wrapper.find('.ant-tree-node-content-wrapper').trigger('dblclick')
      await waitFakeTimer(0, 1)
      expect(onExpand).toHaveBeenCalledWith([], expect.anything())
      wrapper.unmount()
    })

    describe('with state control', () => {
      const StateDirTree = defineComponent({
        props: ['expandAction'],
        setup(props) {
          const expandedKeys = ref<Key[]>([])
          const onExpand = (keys: Key[]) => {
            expandedKeys.value = keys
          }

          return () => (
            <DirectoryTree expandedKeys={expandedKeys.value} onExpand={onExpand} expandAction={props.expandAction as DirectoryTreeProps['expandAction']}>
              <TreeNode key="0-0" title="parent">
                <TreeNode key="0-0-0" title="children" />
              </TreeNode>
            </DirectoryTree>
          )
        },
      })

      it('click', async () => {
        const wrapper = mount(StateDirTree, { props: { expandAction: 'click' } })

        await wrapper.find('.ant-tree-node-content-wrapper').trigger('click')
        await waitFakeTimer(0, 1)
        expect(wrapper.html()).toMatchSnapshot()
        wrapper.unmount()
      })

      it('doubleClick', async () => {
        const wrapper = mount(StateDirTree, { props: { expandAction: 'doubleClick' } })

        await wrapper.find('.ant-tree-node-content-wrapper').trigger('dblclick')
        await waitFakeTimer(0, 1)
        expect(wrapper.html()).toMatchSnapshot()
        wrapper.unmount()
      })
    })
  })

  it('defaultExpandAll', async () => {
    const wrapper = mountDirectoryTree({ defaultExpandAll: true })
    await waitFakeTimer(0, 1)
    expect(wrapper.html()).toMatchSnapshot()
    wrapper.unmount()
  })

  describe.each([false, true])('invalid shift anchor (controlled: %s)', (controlled) => {
    // Issue: https://github.com/antdv-next/antdv-next/issues/1337
    it.each(['first', 'removed', 'collapsed'] as const)('starts a new selection when the anchor is %s', async (scenario) => {
      const selectedKeys = ref<Key[]>([])
      const treeData = ref<DataNode[]>([
        { key: 'a', title: 'A', isLeaf: true },
        { key: 'b', title: 'B', isLeaf: true },
        { key: 'c', title: 'C', isLeaf: true },
        { key: 'd', title: 'D', isLeaf: true },
      ])
      if (scenario === 'collapsed') {
        treeData.value = [
          { key: 'folder', title: 'Folder', children: [treeData.value[0]!] },
          ...treeData.value.slice(1),
        ]
      }
      const expandedKeys = ref<Key[]>(scenario === 'collapsed' ? ['folder'] : [])
      const onSelect = vi.fn()
      const wrapper = mount(() => (
        <DirectoryTree
          treeData={treeData.value}
          expandedKeys={expandedKeys.value}
          multiple
          expandAction={false}
          {...(controlled
            ? { selectedKeys: selectedKeys.value, 'onUpdate:selectedKeys': (keys: Key[]) => (selectedKeys.value = keys) }
            : {})}
          onSelect={onSelect}
        />
      ))
      const getNode = (title: string) => wrapper.findAll('.ant-tree-node-content-wrapper')
        .find(node => node.find('.ant-tree-title').text() === title)!
      try {
        await waitFakeTimer(0, 1)
        if (scenario !== 'first') {
          await getNode('A').trigger('click')
          await waitFakeTimer(0, 1)
          if (scenario === 'removed')
            treeData.value = treeData.value.filter(node => node.key !== 'a')
          else
            expandedKeys.value = []
          selectedKeys.value = []
          await waitFakeTimer(0, 1)
        }

        await getNode('B').trigger('click', { shiftKey: true })
        await waitFakeTimer(0, 1)
        expect(onSelect).toHaveBeenLastCalledWith(['b'], expect.objectContaining({
          selected: true,
          selectedNodes: [treeData.value.find(node => node.key === 'b')],
        }))
        expect(wrapper.findAll('.ant-tree-node-selected .ant-tree-title').map(node => node.text())).toEqual(['B'])

        await getNode('D').trigger('click', { shiftKey: true })
        await waitFakeTimer(0, 1)
        expect(onSelect).toHaveBeenLastCalledWith(['b', 'c', 'd'], expect.objectContaining({
          selectedNodes: treeData.value.filter(node => ['b', 'c', 'd'].includes(String(node.key))),
        }))
        expect(wrapper.findAll('.ant-tree-node-selected .ant-tree-title').map(node => node.text())).toEqual(['B', 'C', 'D'])
      }
      finally {
        wrapper.unmount()
      }
    })

    // Issue: https://github.com/antdv-next/antdv-next/issues/1337
    it('uses numeric zero as the new anchor after a first Shift click', async () => {
      const selectedKeys = ref<Key[]>([])
      const onSelect = vi.fn()
      const treeData = [0, 1, 2].map(key => ({ key, title: String(key), isLeaf: true }))
      const wrapper = mount(() => (
        <DirectoryTree
          treeData={treeData}
          multiple
          expandAction={false}
          onSelect={onSelect}
          {...(controlled ? { selectedKeys: selectedKeys.value, 'onUpdate:selectedKeys': (keys: Key[]) => (selectedKeys.value = keys) } : {})}
        />
      ))
      try {
        await waitFakeTimer(0, 1)
        const nodes = wrapper.findAll('.ant-tree-node-content-wrapper')
        await nodes[0]!.trigger('click', { shiftKey: true })
        await waitFakeTimer(0, 1)
        expect(onSelect).toHaveBeenLastCalledWith([0], expect.objectContaining({ selectedNodes: [treeData[0]] }))
        await nodes[2]!.trigger('click', { shiftKey: true })
        await waitFakeTimer(0, 1)
        expect(onSelect).toHaveBeenLastCalledWith([0, 1, 2], expect.objectContaining({ selectedNodes: treeData }))
      }
      finally {
        wrapper.unmount()
      }
    })
  })

  // Issue: https://github.com/antdv-next/antdv-next/issues/1337
  it('keeps controlled selection when the parent rejects a fallback Shift selection', async () => {
    const onSelect = vi.fn()
    const wrapper = mount(DirectoryTree, { props: {
      multiple: true,
      expandAction: false,
      selectedKeys: ['a'],
      treeData: [{ key: 'a', title: 'A', isLeaf: true }, { key: 'b', title: 'B', isLeaf: true }],
      onSelect,
    } })
    try {
      await waitFakeTimer(0, 1)
      await wrapper.findAll('.ant-tree-node-content-wrapper')[1]!.trigger('click', { shiftKey: true })
      await waitFakeTimer(0, 1)
      expect(onSelect).toHaveBeenLastCalledWith(['b'], expect.objectContaining({ selected: true }))
      expect(wrapper.findAll('.ant-tree-node-selected .ant-tree-title').map(node => node.text())).toEqual(['A'])
    }
    finally {
      wrapper.unmount()
    }
  })

  it('select multi nodes when shift key down', async () => {
    const treeData = [
      { title: 'leaf 0-0', key: '0-0-0', isLeaf: true },
      { title: 'leaf 0-1', key: '0-0-1', isLeaf: true },
      { title: 'leaf 1-0', key: '0-1-0', isLeaf: true },
      { title: 'leaf 1-1', key: '0-1-1', isLeaf: true },
    ]
    const wrapper = mount(DirectoryTree, {
      props: {
        multiple: true,
        defaultExpandAll: false,
        treeData,
      },
    })
    await waitFakeTimer(0, 1)

    const nodes = wrapper.findAll('.ant-tree-node-content-wrapper')
    expect(nodes).toHaveLength(4)
    expect(wrapper.findAll('.ant-tree-node-selected')).toHaveLength(0)

    await nodes[2]!.trigger('click')
    await waitFakeTimer(0, 1)
    await nodes[0]!.trigger('click', { shiftKey: true })
    await waitFakeTimer(0, 1)

    expect(nodes[0]!.classes()).toContain('ant-tree-node-selected')
    expect(nodes[1]!.classes()).toContain('ant-tree-node-selected')
    expect(nodes[2]!.classes()).toContain('ant-tree-node-selected')
    expect(nodes[3]!.classes()).not.toContain('ant-tree-node-selected')
    wrapper.unmount()
  })

  it.each([false, true])('skip unselectable nodes in shift selection (reverse: %s)', async (reverse) => {
    const onSelect = vi.fn()
    const treeData = [
      { title: 'A', key: 'a' },
      {
        title: 'B',
        key: 'b',
        selectable: false,
        children: [{ title: 'B child', key: 'b-child' }],
      },
      {
        title: 'D',
        key: 'd',
        disabled: true,
        children: [{ title: 'D child', key: 'd-child' }],
      },
      { title: 'C', key: 'c' },
    ]
    const wrapper = mount(DirectoryTree, {
      props: {
        multiple: true,
        defaultExpandAll: true,
        expandAction: false,
        treeData,
        onSelect,
      },
    })
    await waitFakeTimer(0, 1)

    const getNode = (title: string) => wrapper
      .findAll('.ant-tree-node-content-wrapper')
      .find(node => node.find('.ant-tree-title').text() === title)!

    await getNode('B').trigger('click')
    await getNode('D').trigger('click')
    await waitFakeTimer(0, 1)
    expect(onSelect).not.toHaveBeenCalled()

    await getNode(reverse ? 'C' : 'A').trigger('click')
    await waitFakeTimer(0, 1)
    await getNode(reverse ? 'A' : 'C').trigger('click', { shiftKey: true })
    await waitFakeTimer(0, 1)

    expect(onSelect).toHaveBeenLastCalledWith(
      reverse ? ['c', 'a', 'b-child', 'd-child'] : ['a', 'b-child', 'd-child', 'c'],
      expect.objectContaining({
        selectedNodes: [
          treeData[0],
          treeData[1]!.children![0],
          treeData[2]!.children![0],
          treeData[3],
        ],
      }),
    )
    expect(
      wrapper.findAll('.ant-tree-node-selected .ant-tree-title').map(node => node.text()),
    ).toEqual(['A', 'B child', 'D child', 'C'])
    wrapper.unmount()
  })

  it('select range when the first selected key is 0', async () => {
    const onSelect = vi.fn()
    const treeData = [
      { title: 'Zero', key: 0 },
      { title: 'One', key: 1 },
      { title: 'Two', key: 2 },
    ]
    const wrapper = mount(DirectoryTree, {
      props: {
        multiple: true,
        treeData,
        onSelect,
      },
    })
    await waitFakeTimer(0, 1)

    const nodes = wrapper.findAll('.ant-tree-node-content-wrapper')
    await nodes[0]!.trigger('click')
    await waitFakeTimer(0, 1)
    await nodes[2]!.trigger('click', { shiftKey: true })
    await waitFakeTimer(0, 1)

    expect(wrapper.findAll('.ant-tree-node-selected')).toHaveLength(3)
    expect(onSelect).toHaveBeenLastCalledWith(
      [0, 1, 2],
      expect.objectContaining({ selectedNodes: treeData }),
    )
    wrapper.unmount()
  })

  it('directoryTree should expend all when use treeData and defaultExpandAll is true', async () => {
    const treeData = [
      {
        key: '0-0-0',
        title: 'Folder',
        children: [
          {
            title: 'Folder2',
            key: '0-0-1',
            children: [
              {
                title: 'File',
                key: '0-0-2',
                isLeaf: true,
              },
            ],
          },
        ],
      },
    ]
    const wrapper = mountDirectoryTree({ defaultExpandAll: true, treeData })
    await waitFakeTimer(0, 1)
    expect(wrapper.html()).toMatchSnapshot()
    wrapper.unmount()
  })

  it('defaultExpandParent', async () => {
    const wrapper = mountDirectoryTree({ defaultExpandParent: true })
    await waitFakeTimer(0, 1)
    expect(wrapper.html()).toMatchSnapshot()
    wrapper.unmount()
  })

  it('defaultExpandParent with false', async () => {
    const wrapper = mountDirectoryTree({ defaultExpandParent: false })
    await waitFakeTimer(0, 1)
    expect(wrapper.html()).toMatchSnapshot()
    wrapper.unmount()
  })

  it('expandedKeys update', async () => {
    const wrapper = mountDirectoryTree()
    await waitFakeTimer(0, 1)
    await wrapper.setProps({ expandedKeys: ['0-1'] })
    await waitFakeTimer(0, 1)
    expect(wrapper.html()).toMatchSnapshot()
    wrapper.unmount()
  })

  it('selectedKeys update', async () => {
    const wrapper = mountDirectoryTree({ defaultExpandAll: true })
    await waitFakeTimer(0, 1)
    await wrapper.setProps({ selectedKeys: ['0-1-0'] })
    await waitFakeTimer(0, 1)
    expect(wrapper.html()).toMatchSnapshot()
    wrapper.unmount()
  })

  it('keeps controlled selectedKeys when the parent ignores onSelect', async () => {
    const onSelect = vi.fn()
    const onUpdateSelectedKeys = vi.fn()
    const treeData = [
      {
        key: '0-0',
        title: 'parent 0',
        children: [
          { key: '0-0-0', title: 'child 0-0' },
          { key: '0-0-1', title: 'child 0-1' },
        ],
      },
      {
        key: '0-1',
        title: 'parent 1',
        children: [
          { key: '0-1-0', title: 'child 1-0' },
          { key: '0-1-1', title: 'child 1-1' },
        ],
      },
    ]
    const wrapper = mount(DirectoryTree, {
      props: {
        defaultExpandAll: true,
        selectedKeys: ['0-0-0'],
        treeData,
        onSelect,
        'onUpdate:selectedKeys': onUpdateSelectedKeys,
      },
    })
    await waitFakeTimer(0, 1)

    const nodes = wrapper.findAll('.ant-tree-node-content-wrapper')
    await nodes[2]!.trigger('click')
    await waitFakeTimer(0, 1)

    expect(onUpdateSelectedKeys).toHaveBeenCalledWith(['0-0-1'])
    expect(onSelect).toHaveBeenCalledWith(['0-0-1'], expect.objectContaining({ selected: true }))
    expect(wrapper.findComponent({ name: 'ATree' }).props('selectedKeys')).toEqual(['0-0-0'])
    wrapper.unmount()
  })

  it('group select', async () => {
    const onSelect = vi.fn()
    const treeData = [
      {
        title: 'parent 0',
        key: '0-0',
        children: [
          { title: 'child 0-0', key: '0-0-0' },
          { title: 'child 0-1', key: '0-0-1' },
        ],
      },
      {
        title: 'parent 1',
        key: '0-1',
        children: [
          { title: 'child 1-0', key: '0-1-0' },
          { title: 'child 1-1', key: '0-1-1' },
        ],
      },
    ]
    const wrapper = mount(DirectoryTree, {
      props: {
        defaultExpandAll: true,
        expandAction: 'doubleClick',
        multiple: true,
        treeData,
        onSelect,
      },
    })
    await waitFakeTimer(0, 1)

    const nodes = wrapper.findAll('.ant-tree-node-content-wrapper')

    await nodes[0]!.trigger('click')
    await waitFakeTimer(0, 1)
    expect(onSelect.mock.calls[0]![1].selected).toBeTruthy()
    expect(onSelect.mock.calls[0]![1].selectedNodes.length).toBe(1)

    await nodes[0]!.trigger('click')
    await waitFakeTimer(0, 1)
    expect(onSelect.mock.calls[1]![1].selected).toBeTruthy()
    expect(onSelect.mock.calls[0]![0]).toEqual(onSelect.mock.calls[1]![0])
    expect(onSelect.mock.calls[1]![1].selectedNodes.length).toBe(1)

    await nodes[1]!.trigger('click', { ctrlKey: true })
    await waitFakeTimer(0, 1)
    expect(wrapper.html()).toMatchSnapshot()
    expect(onSelect.mock.calls[2]![0].length).toBe(2)
    expect(onSelect.mock.calls[2]![1].selected).toBeTruthy()
    expect(onSelect.mock.calls[2]![1].selectedNodes.length).toBe(2)

    await nodes[4]!.trigger('click', { shiftKey: true })
    await waitFakeTimer(0, 1)
    expect(wrapper.html()).toMatchSnapshot()
    expect(onSelect.mock.calls[3]![0].length).toBe(5)
    expect(onSelect.mock.calls[3]![1].selected).toBeTruthy()
    expect(onSelect.mock.calls[3]![1].selectedNodes.length).toBe(5)
    wrapper.unmount()
  })

  it('onDoubleClick', async () => {
    const onDoubleClick = vi.fn()
    const wrapper = mountDirectoryTree({ onDoubleClick })
    await wrapper.find('.ant-tree-node-content-wrapper').trigger('dblclick')
    await waitFakeTimer(0, 1)
    expect(onDoubleClick).toHaveBeenCalled()
    wrapper.unmount()
  })

  it('should not expand tree now when pressing ctrl', async () => {
    const onExpand = vi.fn()
    const onSelect = vi.fn()
    const wrapper = mountDirectoryTree({ onExpand, onSelect })
    await wrapper.find('.ant-tree-node-content-wrapper').trigger('click', { ctrlKey: true })
    await waitFakeTimer(0, 1)
    expect(onExpand).not.toHaveBeenCalled()
    expect(onSelect).toHaveBeenCalledWith(
      ['0-0'],
      expect.objectContaining({ event: 'select', nativeEvent: expect.anything() }),
    )
    wrapper.unmount()
  })

  it('should not expand tree now when click leaf node', async () => {
    const onExpand = vi.fn()
    const onSelect = vi.fn()
    const wrapper = mountDirectoryTree({
      onExpand,
      onSelect,
      defaultExpandAll: true,
      treeData: [
        {
          key: '0-0-0',
          title: 'Folder',
          children: [
            {
              title: 'Folder2',
              key: '0-0-1',
              children: [
                {
                  title: 'File',
                  key: '0-0-2',
                  isLeaf: true,
                },
              ],
            },
          ],
        },
      ],
    })
    await waitFakeTimer(0, 1)

    const nodeList = wrapper.findAll('.ant-tree-node-content-wrapper')
    await nodeList[nodeList.length - 1]!.trigger('click')
    await waitFakeTimer(0, 1)
    expect(onExpand).not.toHaveBeenCalled()
    expect(onSelect).toHaveBeenCalledWith(
      ['0-0-2'],
      expect.objectContaining({ event: 'select', nativeEvent: expect.anything() }),
    )
    wrapper.unmount()
  })

  // https://github.com/ant-design/ant-design/issues/49668
  it('should stay uncontrolled when expandedKeys is undefined', async () => {
    const wrapper = mountDirectoryTree({ expandedKeys: undefined })
    await waitFakeTimer(0, 1)
    expect(wrapper.findAll('[role="treeitem"]').length).toBe(2)

    await wrapper.find('.ant-tree-node-content-wrapper').trigger('click')
    await waitFakeTimer(0, 1)
    expect(wrapper.findAll('[role="treeitem"]').length).toBe(4)
    wrapper.unmount()
  })

  it('should support shift range selection when expandedKeys is undefined', async () => {
    const onSelect = vi.fn()
    const treeData = [
      { title: 'Zero', key: 0, children: [{ title: 'Zero-Zero', key: '0-0', isLeaf: true }] },
      { title: 'One', key: 1 },
      { title: 'Two', key: 2 },
    ]
    const wrapper = mount(DirectoryTree, {
      props: { multiple: true, expandedKeys: undefined, treeData, onSelect },
      attachTo: document.body,
    })
    await waitFakeTimer(0, 1)

    // Expand the first node in uncontrolled mode
    await wrapper.find('.ant-tree-node-content-wrapper').trigger('click')
    await waitFakeTimer(0, 1)
    const nodes = wrapper.findAll('.ant-tree-node-content-wrapper')
    expect(nodes).toHaveLength(4)

    await nodes[0]!.trigger('click')
    await nodes[3]!.trigger('click', { shiftKey: true })

    // The range must include the expanded child node
    expect(onSelect).toHaveBeenLastCalledWith(
      [0, '0-0', 1, 2],
      expect.objectContaining({ selectedNodes: [treeData[0], treeData[0]!.children![0], treeData[1], treeData[2]] }),
    )
    wrapper.unmount()
  })

  it('ref support', async () => {
    const treeRef = ref()
    mount(() => (
      <DirectoryTree ref={treeRef}>
        {renderTreeNodes()}
      </DirectoryTree>
    ))
    await waitFakeTimer(0, 1)
    expect(treeRef.value?.scrollTo).toBeTruthy()
  })

  it('fieldNames support', async () => {
    const treeData = [
      {
        id: '0-0-0',
        label: 'Folder',
        child: [
          {
            label: 'Folder2',
            id: '0-0-1',
            child: [
              {
                label: 'File',
                id: '0-0-2',
                isLeaf: true,
              },
            ],
          },
        ],
      },
    ]
    const onSelect = vi.fn()
    const wrapper = mount(DirectoryTree, {
      props: {
        defaultExpandAll: true,
        treeData,
        onSelect,
        fieldNames: { key: 'id', title: 'label', children: 'child' },
      },
    })
    await waitFakeTimer(0, 1)

    expect(wrapper.findAll('.ant-tree-node-content-wrapper-open')).toHaveLength(2)

    await wrapper.findAll('.ant-tree-node-content-wrapper')[0]!.trigger('click')
    await waitFakeTimer(0, 1)
    expect(onSelect.mock.calls[0]![1].selectedNodes.length).toBe(1)
    wrapper.unmount()
  })

  it('selects a range of numeric keys with defaultExpandAll', async () => {
    const onSelect = vi.fn()
    const treeData = [
      {
        key: 1,
        title: 'Folder',
        children: [
          { key: 2, title: 'File A' },
          { key: 3, title: 'File B' },
          { key: 4, title: 'File C' },
        ],
      },
    ]
    const wrapper = mount(DirectoryTree, {
      props: {
        multiple: true,
        defaultExpandAll: true,
        expandAction: 'doubleClick',
        treeData,
        onSelect,
      },
    })
    await waitFakeTimer(0, 1)

    const getNode = (title: string) => wrapper
      .findAll('.ant-tree-node-content-wrapper')
      .find(node => node.find('.ant-tree-title').text() === title)!

    await getNode('File A').trigger('click')
    await waitFakeTimer(0, 1)
    await getNode('File C').trigger('click', { shiftKey: true })
    await waitFakeTimer(0, 1)

    expect(wrapper.findAll('.ant-tree-node-selected')).toHaveLength(3)
    expect(onSelect).toHaveBeenLastCalledWith(
      [2, 3, 4],
      expect.objectContaining({ selectedNodes: treeData[0]!.children }),
    )
  })
})
