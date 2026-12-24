import { describe, expect, it, vi } from 'vitest'
import { flattenKeys, getFilterData } from '../hooks/useFilter'

// https://github.com/ant-design/ant-design/pull/59719
describe('table.filterData', () => {
  // https://github.com/ant-design/ant-design/pull/60268
  it('keeps nested filter values in tree order, including duplicates', () => {
    const filters = [
      {
        text: 'Parent',
        value: 1,
        children: [
          { text: 'Child', value: '1', children: [{ text: 'Leaf', value: false }] },
          { text: 'Sibling', value: 0 },
        ],
      },
      { text: 'Last', value: 1 },
    ]
    expect(flattenKeys(filters)).toEqual([1, '1', false, 0, 1])
    expect(flattenKeys()).toEqual([])
  })

  it.each(['children', 'nodes'])(
    'should not repeatedly filter descendants with multiple filters and %s',
    (childrenColumnName) => {
      interface RecordType { key: number, children?: RecordType[], nodes?: RecordType[] }
      let treeData: RecordType[] = []
      for (let key = 7; key >= 0; key -= 1) {
        treeData = [{ key, [childrenColumnName]: treeData }]
      }
      const onFilter = vi.fn(() => true)
      const filterStates = [0, 1, 2].map(key => ({
        key,
        column: { onFilter },
        filteredKeys: ['match'],
      }))

      const filteredData = getFilterData(treeData, filterStates as any, childrenColumnName)

      expect(filteredData).toEqual(treeData)
      expect(onFilter).toHaveBeenCalledTimes(8 * filterStates.length)
    },
  )

  it('should apply every active filter to children before checking their parents', () => {
    interface RecordType {
      key: string
      name: string
      enabled: boolean
      children?: RecordType[]
    }
    const treeData: RecordType[] = [
      {
        key: 'parent',
        name: 'parent',
        enabled: true,
        children: [
          { key: 'keep', name: 'match', enabled: true },
          { key: 'disabled', name: 'match', enabled: false },
          { key: 'other', name: 'other', enabled: true },
        ],
      },
    ]
    const originalData = JSON.parse(JSON.stringify(treeData))
    const onFilter = vi.fn((value: any, record: RecordType) =>
      record.children ? record.children.length > 0 : record.name === value,
    )
    const result = getFilterData(
      treeData,
      [
        { key: 'inactive', column: {}, filteredKeys: [] },
        { key: 'name', column: { onFilter }, filteredKeys: ['match'] },
        {
          key: 'enabled',
          column: {
            onFilter: (value: any, record: RecordType) => record.enabled === value,
            filters: [{ text: 'Enabled', value: true }],
          },
          filteredKeys: ['true'],
        },
      ] as any,
      'children',
    )

    expect(result).toEqual([{ ...treeData[0], children: [treeData[0]!.children![0]] }])
    expect(onFilter).toHaveBeenCalledWith('match', result[0])
    expect(treeData).toEqual(originalData)
  })
})
