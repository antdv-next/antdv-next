import { describe, expect, it, vi } from 'vitest'
import { h, nextTick, ref } from 'vue'
import Table from '..'
import { mount } from '/@tests/utils'

const columns = [
  { title: 'Name', dataIndex: 'name', key: 'name', sorter: (a: any, b: any) => a.age - b.age },
  { title: 'Age', dataIndex: 'age', key: 'age' },
]

function createRecords() {
  return Array.from({ length: 20 }, (_, index) => ({ key: index, name: `name ${index}`, age: index }))
}

function setup(getProps: (selectedRowKeys: any[]) => any = () => ({}), slots: any = {}) {
  const updates = { rows: 0, cells: 0 }
  const selectedRowKeys = ref<any[]>([])
  const dataSource = ref(createRecords())
  const tick = ref(0)
  const wrapper = mount(() => {
    const { rowSelection, ...props } = getProps(selectedRowKeys.value)
    return h(Table, {
      columns,
      'dataSource': dataSource.value,
      'pagination': false,
      'data-tick': tick.value,
      'rowSelection': { ...rowSelection },
      ...props,
    }, slots)
  }, {
    global: {
      mixins: [{
        updated(this: any) {
          const name = this.$options.name
          if (name === 'TableBodyRow' || name === 'TableBodyLine') {
            updates.rows += 1
          }
          else if (name === 'TableCell' && this.$props.rowType === 'body') {
            updates.cells += 1
          }
        },
      }],
    },
  })
  const rows = () => wrapper.findAll('.ant-table-row')
  const isChecked = (selector: string) => (wrapper.find(selector).element as HTMLInputElement).checked
  return {
    wrapper,
    dataSource,
    selectedRowKeys,
    rows,
    isChecked,
    updates,
    resetUpdates: async () => {
      await nextTick()
      await nextTick()
      Object.assign(updates, { rows: 0, cells: 0 })
    },
    select: (index: number) => rows()[index]!.find('input').trigger('change'),
    renderParent: () => {
      tick.value += 1
      return nextTick()
    },
  }
}

describe('rendering of a table with rowSelection', () => {
  it.each(['checkbox', 'radio'])('only renders the selected row (%s)', async (type) => {
    const { rows, select, updates, resetUpdates } = setup(() => ({ rowSelection: { type } }))
    await resetUpdates()

    await select(3)
    expect(updates).toEqual({ rows: 1, cells: 1 })
    expect(rows().map(row => row.classes('ant-table-row-selected')).indexOf(true)).toBe(3)
    expect(rows()[3]!.find('input').element.checked).toBe(true)
  })

  it('only renders the selected row when controlled with getCheckboxProps', async () => {
    const { isChecked, select, rows, updates, resetUpdates, selectedRowKeys } = setup(keys => ({
      rowSelection: {
        selectedRowKeys: keys,
        getCheckboxProps: (record: any) => ({ disabled: record.key === 0, name: record.name }),
        onChange: (next: any[]) => {
          selectedRowKeys.value = next
        },
      },
    }))
    await resetUpdates()

    await select(3)
    expect(updates).toEqual({ rows: 1, cells: 1 })
    expect(selectedRowKeys.value).toEqual([3])
    expect(rows()[3]!.find('input').element.checked).toBe(true)

    await resetUpdates()
    selectedRowKeys.value = createRecords().map(record => record.key).filter(Boolean)
    await nextTick()
    expect(updates).toEqual({ rows: 18, cells: 18 })
    expect(isChecked('thead input')).toBe(true)
  })

  it('does not render rows when the parent passes an equal rowSelection', async () => {
    const { renderParent, updates, resetUpdates } = setup(keys => ({
      rowSelection: { selectedRowKeys: [...keys], getCheckboxProps: () => ({ disabled: false }) },
    }))
    await resetUpdates()
    await renderParent()
    expect(updates).toEqual({ rows: 0, cells: 0 })
  })

  it('only renders visible rows that change in a virtual table', async () => {
    const { select, updates, resetUpdates } = setup(() => ({ virtual: true, scroll: { x: 300, y: 1000 } }))
    await resetUpdates()
    await select(3)
    expect(updates.rows).toBe(1)
  })

  it('only renders the checkbox whose props change', async () => {
    const { dataSource, rows, updates, resetUpdates } = setup(() => ({
      rowSelection: { getCheckboxProps: (record: any) => ({ disabled: record.locked }) },
    }))
    await resetUpdates()
    ;(dataSource.value[3] as any).locked = true
    await nextTick()
    expect(updates).toEqual({ rows: 0, cells: 1 })
    expect(rows()[3]!.find('input').element.disabled).toBe(true)
  })

  // The functions keep their identity and read a plain variable, so nothing but the selection
  // tells that they have to run again
  describe('user functions that read plain state', () => {
    let count = 0
    const text = () => `count ${count}`
    const attrs = () => ({ title: text() })
    const reader = {
      getCheckboxProps: attrs,
      renderCell: () => h('i', text()),
      rowClassName: () => `count-${count}`,
      onRow: attrs,
      onHeaderRow: attrs,
      onCell: attrs,
      onHeaderCell: attrs,
      expandedRowRender: text,
      columnTitle: text,
      getTitleCheckboxProps: attrs,
    }
    const columnsWith = (extra: any) => [{ ...columns[0], ...extra }, columns[1]]
    const cases: [string, any, any?][] = [
      ['rowSelection.getCheckboxProps', { rowSelection: { getCheckboxProps: reader.getCheckboxProps } }],
      ['rowSelection.renderCell', { rowSelection: { renderCell: reader.renderCell } }],
      ['rowSelection.onCell', { rowSelection: { onCell: reader.onCell } }],
      ['rowSelection.columnTitle', { rowSelection: { columnTitle: reader.columnTitle } }],
      ['rowSelection.getTitleCheckboxProps', { rowSelection: { getTitleCheckboxProps: reader.getTitleCheckboxProps } }],
      ['rowClassName', { rowClassName: reader.rowClassName }],
      ['onRow', { onRow: reader.onRow }],
      ['onHeaderRow', { onHeaderRow: reader.onHeaderRow }],
      ['column.title', { columns: columnsWith({ title: text }) }],
      ['column.onCell', { columns: columnsWith({ onCell: reader.onCell }) }],
      ['column.onHeaderCell', { columns: columnsWith({ onHeaderCell: reader.onHeaderCell }) }],
      ['column.shouldCellUpdate', { columns: columnsWith({ shouldCellUpdate: () => true, render: text }) }],
      ['expandedRowRender', { expandable: { defaultExpandAllRows: true, expandedRowRender: reader.expandedRowRender } }],
      ['#expandedRowRender', { expandable: { defaultExpandAllRows: true } }, { expandedRowRender: text }],
      ['#headerCell', {}, { headerCell: text }],
      ['#title', {}, { title: text }],
      ['#footer', {}, { footer: text }],
    ]

    it.each(cases)('runs %s again when the selection changes', async (_, { rowSelection, ...props }, slots) => {
      count = 1
      const { wrapper, selectedRowKeys } = setup(keys => ({
        rowSelection: { ...rowSelection, selectedRowKeys: keys },
        ...props,
      }), slots)
      expect(wrapper.html()).toMatch(/count.1/)

      count = 2
      selectedRowKeys.value = [3]
      await nextTick()
      expect(wrapper.html()).toMatch(/count.2/)
      expect(wrapper.html()).not.toMatch(/count.1/)
    })
  })

  it('reports the same rows again when a controlled parent ignores the selection', async () => {
    const onSelectAll = vi.fn()
    const { wrapper } = setup(() => ({ rowSelection: { selectedRowKeys: [], onSelectAll } }))
    await wrapper.find('thead input').trigger('change')
    await wrapper.find('thead input').trigger('change')
    expect(onSelectAll.mock.calls.map(([selected, , changed]) => [selected, changed.length])).toEqual([[true, 20], [true, 20]])
  })

  it('reports a range selected with the shift key', async () => {
    const onChange = vi.fn()
    const onSelectMultiple = vi.fn()
    const { rows, select, updates, resetUpdates } = setup(() => ({ rowSelection: { onChange, onSelectMultiple } }))
    await resetUpdates()
    await select(1)
    await rows()[4]!.find('input').trigger('click', { shiftKey: true })
    await select(4)
    expect(onChange).toHaveBeenLastCalledWith([1, 2, 3, 4], expect.anything(), { type: 'multiple' })
    expect(onSelectMultiple.mock.calls[0]![2].map((record: any) => record.key)).toEqual([2, 3, 4])
    expect(updates).toEqual({ rows: 4, cells: 4 })
  })

  it.each([
    ['radio', { type: 'radio' }],
    ['hideSelectAll', { hideSelectAll: true }],
    ['an empty columnTitle', { hideSelectAll: true, columnTitle: '' }],
  ])('has no title attributes with %s', async (_, rowSelection) => {
    const { wrapper, select } = setup(() => ({ rowSelection, scroll: { y: 100 } }))
    await select(1)
    expect(wrapper.find('th.ant-table-selection-column').attributes('scope')).toBeUndefined()
    expect(wrapper.find('td.ant-table-selection-column').attributes('scope')).toBeUndefined()
    expect(wrapper.find('.ant-table-selection').exists()).toBe(false)
  })
})

describe('table without rowSelection', () => {
  it('accepts a `children` field that is not a list of records', () => {
    const dataSource = [{ key: 1, name: 'John', children: 3 }]
    const wrapper = mount(() => h(Table, { columns, dataSource }))
    expect(wrapper.find('.ant-table-row').text()).toBe('John')
  })

  it('does not ask for the keys of records that are not shown', () => {
    const rowKey = vi.fn((record: any) => record.key)
    const child = { name: 'Not loaded' }
    mount(() => h(Table, { columns, rowKey, dataSource: [{ key: 1, name: 'John', children: [child] }] }))
    expect(rowKey).toHaveBeenCalled()
    expect(rowKey.mock.calls.map(([record]) => record)).not.toContain(child)
  })
})
