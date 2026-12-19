import type { DataNode } from '@v-c/tree'
import { describe, expect, it } from 'vitest'
import { calcRangeKeys, convertDirectoryKeysToNodes } from '../utils/dictUtil'
import SwitcherIconCom from '../utils/iconUtil'
import { mount } from '/@tests/utils'

describe('tree util', () => {
  describe('calcRangeKeys', () => {
    const treeData = [
      { key: '0-0', children: [{ key: '0-0-0' }, { key: '0-0-1' }] },
      { key: '0-1', children: [{ key: '0-1-0' }, { key: '0-1-1' }] },
      {
        key: '0-2',
        children: [
          { key: '0-2-0', children: [{ key: '0-2-0-0' }, { key: '0-2-0-1' }, { key: '0-2-0-2' }] },
        ],
      },
    ]

    // Issue: https://github.com/antdv-next/antdv-next/issues/1337
    it.each([
      ['missing', '0-1'],
      ['0-0', 'missing'],
      ['missing-a', 'missing-b'],
      ['0-0-0', '0-1'],
      ['0-1', '0-0-0'],
    ])('rejects an incomplete visible range from %s to %s', (startKey, endKey) => {
      expect(calcRangeKeys({ treeData, expandedKeys: [], startKey, endKey })).toEqual([])
    })

    // Issue: https://github.com/antdv-next/antdv-next/issues/1337
    it('validates both endpoints with custom field names and numeric zero', () => {
      const data = [
        { id: 'folder', nodes: [{ id: 0 }] },
        { id: 1 },
      ]
      const fieldNames = { key: 'id', children: 'nodes' }
      expect(calcRangeKeys({ treeData: data as unknown as DataNode[], expandedKeys: [], startKey: 1, endKey: 0, fieldNames })).toEqual([])
      expect(calcRangeKeys({ treeData: data as unknown as DataNode[], expandedKeys: ['folder'], startKey: 1, endKey: 0, fieldNames })).toEqual([0, 1])
    })

    it('calc range keys', () => {
      const rangeKeys = calcRangeKeys({
        treeData,
        expandedKeys: ['0-0', '0-2', '0-2-0'],
        startKey: '0-2-0-1',
        endKey: '0-0-0',
      })
      const target = ['0-0-0', '0-0-1', '0-1', '0-2', '0-2-0', '0-2-0-0', '0-2-0-1']
      expect(rangeKeys.sort()).toEqual(target.sort())
    })

    it('return startKey when startKey === endKey', () => {
      const keys = calcRangeKeys({
        treeData,
        expandedKeys: ['0-0', '0-2', '0-2-0'],
        startKey: '0-0-0',
        endKey: '0-0-0',
      })
      expect(keys).toEqual(['0-0-0'])
    })

    it('return empty array without startKey and endKey', () => {
      const keys = calcRangeKeys({ treeData, expandedKeys: ['0-0', '0-2', '0-2-0'] })
      expect(keys).toEqual([])
    })
  })

  // https://github.com/ant-design/ant-design/pull/59944
  it('returns selected directory nodes in tree order with distinct numeric and string keys', () => {
    const first = { key: 1 }
    const child = { key: '1' }
    const tree = [first, { key: 'folder', children: [child] }]
    expect(convertDirectoryKeysToNodes(tree as any, ['1', 'missing', 1])).toEqual([first, child])
  })
  describe('switcherIconCom', () => {
    const prefixCls = 'tree'
    it('returns a loading icon when loading', () => {
      const wrapper = mount(SwitcherIconCom, {
        props: {
          prefixCls,
          treeNodeProps: { loading: true },
          showLine: true,
        },
      })
      expect(wrapper.find(`.${prefixCls}-switcher-loading-icon`).exists()).toBe(true)
    })

    it('returns nothing when node is a leaf without showLine', () => {
      const wrapper = mount(SwitcherIconCom, {
        props: {
          prefixCls,
          treeNodeProps: { loading: false, isLeaf: true },
          showLine: false,
        },
      })
      expect(wrapper.findAll('*')).toHaveLength(0)
    })

    it('returns a custom leaf icon when provided', () => {
      const testId = 'custom-icon'
      const customLeafIcon = <div data-testid={testId} />
      const wrapper = mount(SwitcherIconCom, {
        props: {
          prefixCls,
          treeNodeProps: { loading: false, isLeaf: true },
          showLine: { showLeafIcon: customLeafIcon },
        },
      })
      expect(wrapper.find(`[data-testid="${testId}"]`).exists()).toBe(true)
      expect(wrapper.find(`.${prefixCls}-switcher-line-custom-icon`).exists()).toBe(true)
    })

    it.each([
      [`${prefixCls}-switcher-line-icon`, true],
      [`${prefixCls}-switcher-leaf-line`, false],
    ])('returns %p element when showLeafIcon is %p', (expectedClassName, showLeafIcon) => {
      const wrapper = mount(SwitcherIconCom, {
        props: {
          prefixCls,
          treeNodeProps: { loading: false, isLeaf: true },
          showLine: { showLeafIcon },
        },
      })
      expect(wrapper.find(`.${expectedClassName}`).exists()).toBe(true)
    })
  })
})
