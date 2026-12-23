import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { h, markRaw, nextTick, reactive } from 'vue'
import Table from '..'
import { mount, waitFakeTimer } from '/@tests/utils'

const compare = vi.fn((a: any, b: any) => a.age - b.age)
const onFilter = vi.fn((value: any, record: any) => record.group === value)

const dataSource = Array.from({ length: 40 }, (_, index) => ({
  key: index,
  age: 40 - index,
  group: index % 2 ? 'odd' : 'even',
}))

const columns = [
  { title: 'Age', dataIndex: 'age', key: 'age', sorter: compare, defaultSortOrder: 'ascend' as const },
  {
    title: 'Group',
    dataIndex: 'group',
    key: 'group',
    filters: [{ text: 'Odd', value: 'odd' }, { text: 'Even', value: 'even' }],
    defaultFilteredValue: ['odd'],
    onFilter,
  },
]

describe('currentDataSource of the change event', () => {
  beforeEach(() => {
    vi.useFakeTimers()
  })

  afterEach(() => {
    vi.useRealTimers()
    document.body.innerHTML = ''
  })

  function setup(props: Record<string, any> = {}) {
    const onChange = vi.fn()
    const wrapper = mount(Table, { props: { columns, dataSource, onChange, ...props }, attachTo: document.body })
    compare.mockClear()
    onFilter.mockClear()
    return {
      wrapper,
      onChange,
      ages: () => wrapper.findAll('tbody tr').map(row => Number(row.find('td').text())),
      getExtra: () => onChange.mock.lastCall![3],
    }
  }

  it('does not sort and filter again when only the page changes', async () => {
    const { wrapper, ages, getExtra } = setup()
    await wrapper.find('.ant-pagination-item-2 a').trigger('click')
    expect(compare).not.toHaveBeenCalled()
    expect(onFilter).not.toHaveBeenCalled()

    const { action, currentDataSource } = getExtra()
    expect(action).toBe('paginate')
    expect(currentDataSource.map((record: any) => record.age)).toEqual(Array.from({ length: 20 }, (_, i) => i * 2 + 1))
    expect(ages()).toEqual([21, 23, 25, 27, 29, 31, 33, 35, 37, 39])
  })

  it('is an array the user can change', async () => {
    const { wrapper, ages, getExtra } = setup()
    await wrapper.find('.ant-pagination-item-2 a').trigger('click')
    getExtra().currentDataSource.length = 0
    await wrapper.setProps({ bordered: true })
    await wrapper.find('.ant-pagination-item-1 a').trigger('click')
    expect(ages()).toEqual([1, 3, 5, 7, 9, 11, 13, 15, 17, 19])
    expect(getExtra().currentDataSource).toHaveLength(20)
  })

  it('does not sort again when only the filters change', async () => {
    const { wrapper, ages, getExtra } = setup()
    await wrapper.find('.ant-table-filter-trigger').trigger('click')
    await waitFakeTimer()
    for (const item of document.querySelectorAll<HTMLElement>('.ant-dropdown-menu-item')) {
      item.click()
      await nextTick()
    }
    document.querySelector<HTMLElement>('.ant-table-filter-dropdown-btns .ant-btn-primary')!.click()
    await waitFakeTimer()
    expect(compare).not.toHaveBeenCalled()
    expect(getExtra().action).toBe('filter')
    expect(getExtra().currentDataSource.map((record: any) => record.group)).toEqual(Array.from({ length: 20 }).fill('even'))
    expect(ages()[0]).toBe(2)
  })

  it('has the new order when it is sorted', async () => {
    const { wrapper, ages, getExtra } = setup()
    await wrapper.find('th').trigger('click')
    expect(getExtra().action).toBe('sort')
    expect(getExtra().currentDataSource[0].age).toBe(39)
    expect(ages()[0]).toBe(39)
  })

  it('has the requested order while the shown one is controlled', async () => {
    const { wrapper, ages, getExtra } = setup({ columns: [{ ...columns[0], sortOrder: 'ascend' }, columns[1]] })
    await wrapper.find('th').trigger('click')
    expect(getExtra().currentDataSource[0].age).toBe(39)
    expect(ages()[0]).toBe(1)
  })

  it('sorts with plain state that the change handler updates', async () => {
    let reversed = false
    const { ages, wrapper } = setup({
      columns: [{ ...columns[0], defaultSortOrder: undefined, sorter: (a: any, b: any) => (reversed ? b.age - a.age : a.age - b.age) }, columns[1]],
      onChange: () => {
        reversed = true
      },
    })
    await wrapper.find('th').trigger('click')
    expect(ages()[0]).toBe(39)
  })

  it.each([true, false])('has plain records that were changed in place (filtered: %s)', async (filtered) => {
    const onChange = vi.fn()
    const records = dataSource.map(record => ({ ...record }))
    const plainColumns = filtered ? columns : [columns[0]!]
    const wrapper = mount(() => h(Table, { columns: plainColumns as any, dataSource: records, onChange }))
    Object.assign(records[1]!, { age: 0 })
    records.push({ key: 40, age: -1, group: 'odd' })
    await wrapper.find('.ant-pagination-item-2 a').trigger('click')
    const { currentDataSource } = onChange.mock.lastCall![3]
    expect(currentDataSource.slice(0, 3).map((record: any) => record.age)).toEqual([-1, 0, 1])
  })

  it.each([true, false])('has raw records of a reactive array that were changed in place (filtered: %s)', async (filtered) => {
    const onChange = vi.fn()
    const records = dataSource.map(record => markRaw({ ...record }))
    const plainColumns = filtered ? columns : [columns[0]!]
    const wrapper = mount(Table, { props: { columns: plainColumns, dataSource: reactive(records), onChange } })
    records[1]!.age = 0
    await wrapper.find('.ant-pagination-item-2 a').trigger('click')
    const { currentDataSource } = onChange.mock.lastCall![3]
    expect(currentDataSource[0]).toMatchObject({ key: 1, age: 0 })
  })
})
