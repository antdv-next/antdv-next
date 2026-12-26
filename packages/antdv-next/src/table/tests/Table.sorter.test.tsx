import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { nextTick, ref } from 'vue'
import Table from '..'
import { mount } from '/@tests/utils'

const data = [
  { key: '1', name: 'John', age: 32 },
  { key: '2', name: 'Jim', age: 42 },
  { key: '3', name: 'Joe', age: 22 },
  { key: '4', name: 'Jerry', age: 18 },
]

describe('table sorter', () => {
  beforeEach(() => {
    vi.useFakeTimers()
  })

  afterEach(() => {
    vi.clearAllTimers()
    vi.useRealTimers()
  })

  it('should render sorter icon when column has sorter', () => {
    const columns = [
      { title: 'Name', dataIndex: 'name', key: 'name' },
      { title: 'Age', dataIndex: 'age', key: 'age', sorter: (a: any, b: any) => a.age - b.age },
    ]
    const wrapper = mount(Table, {
      props: { columns, dataSource: data, pagination: false },
    })
    expect(wrapper.find('.ant-table-column-sorter').exists()).toBe(true)
    expect(wrapper.find('.ant-table-column-has-sorters').exists()).toBe(true)
  })

  it('should sort data when clicking sorter column header', async () => {
    const columns = [
      { title: 'Age', dataIndex: 'age', key: 'age', sorter: (a: any, b: any) => a.age - b.age },
    ]
    const onChange = vi.fn()
    const wrapper = mount(Table, {
      props: { columns, dataSource: data, pagination: false, onChange },
    })

    // Click header to sort ascending
    await wrapper.find('.ant-table-column-has-sorters').trigger('click')
    await nextTick()
    expect(onChange).toHaveBeenCalled()

    const sortedCells = wrapper.findAll('tbody tr td')
    // After ascending sort: 18, 22, 32, 42
    expect(sortedCells[0]!.text()).toBe('18')
    expect(sortedCells[1]!.text()).toBe('22')
    expect(sortedCells[2]!.text()).toBe('32')
    expect(sortedCells[3]!.text()).toBe('42')
  })

  it('should trigger custom header keydown handlers for every key and sort only on Enter', async () => {
    const onKeyDown = vi.fn()
    const columns = [
      {
        title: 'Age',
        dataIndex: 'age',
        key: 'age',
        sorter: (a: any, b: any) => a.age - b.age,
        // React-style `onKeyDown` naming is also honoured by useSorter.
        onHeaderCell: () => ({ onKeyDown }) as Record<string, any>,
      },
    ]
    const wrapper = mount(Table, {
      props: { columns, dataSource: data, pagination: false },
    })
    const header = wrapper.find('.ant-table-column-has-sorters')
    const renderedAges = () => wrapper.findAll('tbody tr td').map(cell => cell.text())
    const nonSortingKeys = ['Escape', ' ', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight']

    for (const [index, key] of nonSortingKeys.entries()) {
      await header.trigger('keydown', { key })
      expect(onKeyDown).toHaveBeenCalledTimes(index + 1)
      expect(renderedAges()).toEqual(['32', '42', '22', '18'])
    }

    await header.trigger('keydown', { key: 'Enter', keyCode: 13 })
    expect(onKeyDown).toHaveBeenCalledTimes(nonSortingKeys.length + 1)
    expect(renderedAges()).toEqual(['18', '22', '32', '42'])
  })

  // https://github.com/ant-design/ant-design/pull/60272
  it('should not modify the object returned by onHeaderCell', async () => {
    const headerCellProps = { style: { color: 'red' } }
    const onHeaderCell = () => headerCellProps
    const onChange = vi.fn()
    const wrapper = mount(Table, {
      props: {
        columns: [
          { title: 'Name', dataIndex: 'name', key: 'name', sorter: true, onHeaderCell },
          { title: 'Age', dataIndex: 'age', key: 'age', sorter: true, onHeaderCell },
        ],
        dataSource: data,
        pagination: false,
        onChange,
      },
    })
    const [nameHeader, ageHeader] = wrapper.findAll('th')

    await nameHeader!.trigger('click')
    await nameHeader!.trigger('click')

    expect(onChange.mock.calls.map(([, , sorter]) => [sorter.columnKey, sorter.order])).toEqual([
      ['name', 'ascend'],
      ['name', 'descend'],
    ])
    expect(nameHeader!.attributes('aria-sort')).toBe('descending')
    expect(ageHeader!.attributes('aria-sort')).toBeUndefined()
    expect(headerCellProps).toEqual({ style: { color: 'red' } })
  })

  it('should toggle sort order: ascend -> descend -> cancel', async () => {
    const columns = [
      { title: 'Age', dataIndex: 'age', key: 'age', sorter: (a: any, b: any) => a.age - b.age },
    ]
    const onChange = vi.fn()
    const wrapper = mount(Table, {
      props: { columns, dataSource: data, pagination: false, onChange },
    })
    const header = wrapper.find('.ant-table-column-has-sorters')

    // Click 1: ascend
    await header.trigger('click')
    await nextTick()
    expect(wrapper.find('.ant-table-column-sorter-up.active').exists()).toBe(true)

    // Click 2: descend
    await header.trigger('click')
    await nextTick()
    expect(wrapper.find('.ant-table-column-sorter-down.active').exists()).toBe(true)

    // Click 3: cancel sort
    await header.trigger('click')
    await nextTick()
    expect(wrapper.find('.ant-table-column-sorter-up.active').exists()).toBe(false)
    expect(wrapper.find('.ant-table-column-sorter-down.active').exists()).toBe(false)
  })

  it('should support controlled sortOrder', async () => {
    const sortOrder = ref<'ascend' | 'descend' | null>('ascend')
    const columns = () => [
      {
        title: 'Age',
        dataIndex: 'age',
        key: 'age',
        sorter: (a: any, b: any) => a.age - b.age,
        sortOrder: sortOrder.value,
      },
    ]
    const wrapper = mount(() => (
      <Table columns={columns()} dataSource={data} pagination={false} />
    ))

    expect(wrapper.find('.ant-table-column-sorter-up.active').exists()).toBe(true)
    let cells = wrapper.findAll('tbody tr td')
    expect(cells[0]!.text()).toBe('18')

    sortOrder.value = 'descend'
    await nextTick()
    expect(wrapper.find('.ant-table-column-sorter-down.active').exists()).toBe(true)
    cells = wrapper.findAll('tbody tr td')
    expect(cells[0]!.text()).toBe('42')
  })

  it('should support defaultSortOrder', () => {
    const columns = [
      {
        title: 'Age',
        dataIndex: 'age',
        key: 'age',
        sorter: (a: any, b: any) => a.age - b.age,
        defaultSortOrder: 'descend' as const,
      },
    ]
    const wrapper = mount(Table, {
      props: { columns, dataSource: data, pagination: false },
    })
    expect(wrapper.find('.ant-table-column-sorter-down.active').exists()).toBe(true)
    const cells = wrapper.findAll('tbody tr td')
    expect(cells[0]!.text()).toBe('42')
  })

  // https://github.com/ant-design/ant-design/issues/30791
  it('works with defaultSortOrder on a grouping column', () => {
    const columns = [
      {
        title: 'group',
        key: 'group',
        sorter: (a: any, b: any) => a.age - b.age,
        defaultSortOrder: 'descend' as const,
        children: [
          { title: 'Name', dataIndex: 'name', key: 'name' },
          { title: 'Age', dataIndex: 'age', key: 'age' },
        ],
      },
    ]
    const wrapper = mount(Table, {
      props: { columns, dataSource: data, pagination: false },
    })
    const names = wrapper.findAll('tbody tr').map(row => row.findAll('td')[0]!.text())
    expect(names).toEqual(['Jim', 'John', 'Joe', 'Jerry'])
    expect(wrapper.find('th[aria-sort]').attributes('aria-sort')).toBe('descending')
  })

  // https://github.com/ant-design/ant-design/issues/32847
  it('defaultSortOrder still applies when column is hidden by responsive', () => {
    // The matchMedia mock only matches `max-width` queries, so a column with
    // `responsive: ['md']` (min-width) is filtered out of `mergedColumns`.
    // The default sort should still apply because base (pre-responsive)
    // columns are used to collect default sort states.
    const columns = [
      // Always-visible column we can read to assert row order.
      { title: 'Name', dataIndex: 'name', key: 'name' },
      {
        title: 'AgeSorted',
        dataIndex: 'age',
        key: 'age-sorted',
        sorter: (a: any, b: any) => a.age - b.age,
        defaultSortOrder: 'descend' as const,
        responsive: ['md'] as any,
      },
    ]
    const wrapper = mount(Table, {
      props: { columns, dataSource: data, pagination: false },
    })
    // The responsive sorter column should not render a header.
    expect(wrapper.findAll('thead th')).toHaveLength(1)
    // But the data should still be sorted by the hidden column's defaultSortOrder.
    const names = wrapper.findAll('tbody tr td').map(c => c.text())
    expect(names).toEqual(['Jim', 'John', 'Joe', 'Jerry'])
  })

  it('should support sortDirections', async () => {
    // Only descend allowed
    const columns = [
      {
        title: 'Age',
        dataIndex: 'age',
        key: 'age',
        sorter: (a: any, b: any) => a.age - b.age,
        sortDirections: ['descend'] as any,
      },
    ]
    const wrapper = mount(Table, {
      props: { columns, dataSource: data, pagination: false },
    })
    const header = wrapper.find('.ant-table-column-has-sorters')

    // Click 1: descend (only direction)
    await header.trigger('click')
    await nextTick()
    expect(wrapper.find('.ant-table-column-sorter-down.active').exists()).toBe(true)

    // Click 2: cancel
    await header.trigger('click')
    await nextTick()
    expect(wrapper.find('.ant-table-column-sorter-down.active').exists()).toBe(false)
  })

  it('should support sorter with boolean true', () => {
    const columns = [
      { title: 'Name', dataIndex: 'name', key: 'name', sorter: true },
    ]
    const wrapper = mount(Table, {
      props: { columns, dataSource: data, pagination: false },
    })
    // sorter=true shows icon but no sort function
    expect(wrapper.find('.ant-table-column-sorter').exists()).toBe(true)
  })

  it('should support multiple column sorter', async () => {
    const columns = [
      {
        title: 'Name',
        dataIndex: 'name',
        key: 'name',
        sorter: { compare: (a: any, b: any) => a.name.localeCompare(b.name), multiple: 2 },
      },
      {
        title: 'Age',
        dataIndex: 'age',
        key: 'age',
        sorter: { compare: (a: any, b: any) => a.age - b.age, multiple: 1 },
      },
    ]
    const wrapper = mount(Table, {
      props: { columns, dataSource: data, pagination: false },
    })
    // Both columns should have sorter icons
    const sorters = wrapper.findAll('.ant-table-column-sorter')
    expect(sorters.length).toBe(2)
  })

  it('should apply ant-table-column-sort class to sorted column', async () => {
    const columns = [
      {
        title: 'Age',
        dataIndex: 'age',
        key: 'age',
        sorter: (a: any, b: any) => a.age - b.age,
        defaultSortOrder: 'ascend' as const,
      },
    ]
    const wrapper = mount(Table, {
      props: { columns, dataSource: data, pagination: false },
    })
    expect(wrapper.find('.ant-table-column-sort').exists()).toBe(true)
  })

  it('should emit onChange with sorter info', async () => {
    const columns = [
      {
        title: 'Age',
        dataIndex: 'age',
        key: 'age',
        sorter: (a: any, b: any) => a.age - b.age,
      },
    ]
    const onChange = vi.fn()
    const wrapper = mount(Table, {
      props: { columns, dataSource: data, pagination: false, onChange },
    })
    await wrapper.find('.ant-table-column-has-sorters').trigger('click')
    await nextTick()

    expect(onChange).toHaveBeenCalledTimes(1)
    const [, , sorter, extra] = onChange.mock.calls[0]!
    expect(sorter.field).toBe('age')
    expect(sorter.order).toBe('ascend')
    expect(extra.action).toBe('sort')
  })

  it('should support custom sortIcon', () => {
    const columns = [
      {
        title: 'Age',
        dataIndex: 'age',
        key: 'age',
        sorter: true,
        sortIcon: ({ sortOrder }: any) => <span class="custom-sort-icon">{sortOrder || 'none'}</span>,
      },
    ]
    const wrapper = mount(Table, {
      props: { columns, dataSource: data, pagination: false },
    })
    expect(wrapper.find('.custom-sort-icon').exists()).toBe(true)
  })
})
