import { afterEach, describe, expect, it, vi } from 'vitest'
import { h, nextTick, ref, shallowReactive, shallowRef } from 'vue'
import Table from '..'
import { mount } from '/@tests/utils'

const updates: Record<string, number> = {}
const countUpdates = {
  mixins: [{
    updated(this: any) {
      const name = this.$options.name
      updates[name] = (updates[name] || 0) + 1
    },
  }],
}

function resetUpdates() {
  Object.keys(updates).forEach(key => delete updates[key])
}

function createRecords() {
  return Array.from({ length: 20 }, (_, index) => ({
    key: index,
    name: `name ${index}`,
    age: index,
    enabled: true,
  }))
}

const onFilter = vi.fn((value: any, record: any) => record.enabled === value)
const columns = [
  {
    title: 'Name',
    dataIndex: 'name',
    key: 'name',
    filters: [{ text: 'Enabled', value: true }],
    defaultFilteredValue: [true],
    onFilter,
  },
  { title: 'Age', dataIndex: 'age', key: 'age' },
]

afterEach(() => {
  onFilter.mockClear()
})

describe('rows of a table with an active filter', () => {
  it.each(['reactive', 'plain'])('only renders the replaced row with %s data', async (type) => {
    const dataSource = type === 'reactive' ? ref(createRecords()) : shallowRef(createRecords())
    const wrapper = mount(() => h(Table, { columns, dataSource: dataSource.value, pagination: false }), {
      global: countUpdates,
    })
    await nextTick()
    resetUpdates()

    dataSource.value = dataSource.value.map(record => (record.key === 3 ? { ...record, age: 99 } : record))
    await nextTick()
    expect(updates.TableBodyRow).toBe(1)
    expect(updates.TableCell).toBe(2)
    expect(wrapper.findAll('tbody tr')[3]!.text()).toBe('name 399')
  })

  it('only renders the cell of a field changed in place', async () => {
    const dataSource = ref(createRecords())
    const wrapper = mount(() => h(Table, { columns, dataSource: dataSource.value, pagination: false }), {
      global: countUpdates,
    })
    await nextTick()
    resetUpdates()
    onFilter.mockClear()

    dataSource.value[3]!.age = 99
    await nextTick()
    expect(updates.TableBodyRow).toBeUndefined()
    expect(updates.TableCell).toBe(1)
    expect(onFilter).not.toHaveBeenCalled()
    expect(wrapper.findAll('tbody tr')[3]!.text()).toBe('name 399')
  })

  it('filters again when the filtered field changes in place', async () => {
    const dataSource = ref(createRecords())
    const wrapper = mount(() => h(Table, { columns, dataSource: dataSource.value, pagination: false }))
    dataSource.value[3]!.enabled = false
    await nextTick()
    expect(wrapper.findAll('tbody tr').length).toBe(19)
    expect(wrapper.text()).not.toContain('name 3')
  })

  it.each([
    ['a field', (record: any) => { record.info = { city: 'Paris' } }],
    ['a nested field', (record: any) => { record.info.city = 'Paris' }],
  ])('shows %s of a plain record changed in place before the data is replaced', async (_, change) => {
    const records: any[] = createRecords().map(record => ({ ...record, info: { city: 'London' } }))
    const dataSource = shallowRef(records)
    const wrapper = mount(() => h(Table, {
      columns: [...columns, { title: 'City', dataIndex: ['info', 'city'], key: 'city' }],
      dataSource: dataSource.value,
      pagination: false,
    }))
    change(records[3])
    dataSource.value = [...records]
    await nextTick()
    expect(wrapper.findAll('tbody tr')[3]!.text()).toContain('Paris')
  })

  it('shows a nested field of a shallow record changed in place before the data is replaced', async () => {
    const records = createRecords().map(record => shallowReactive({ ...record, info: { city: 'London' } }))
    const dataSource = shallowRef(records)
    const wrapper = mount(() => h(Table, {
      columns: [...columns, { title: 'City', dataIndex: ['info', 'city'], key: 'city' }],
      dataSource: dataSource.value,
      pagination: false,
    }))
    records[3]!.info.city = 'Paris'
    dataSource.value = [...records]
    await nextTick()
    expect(wrapper.findAll('tbody tr')[3]!.text()).toContain('Paris')
  })

  // Rows that stay where they are, with functions that read a plain variable
  it.each<[string, (text: () => string) => any, ((text: () => string) => any)?]>([
    ['column.render', text => ({ column: { render: text } })],
    ['rowClassName', text => ({ rowClassName: text })],
    ['onRow', text => ({ onRow: () => ({ title: text() }) })],
    ['#bodyCell', () => ({}), text => ({ bodyCell: text })],
  ])('runs %s again when the filters change', async (_, getProps, getSlots) => {
    let search = 'none'
    let context: any
    const text = () => `search-${search}`
    const dataSource = ref(createRecords())
    const { column, ...props } = getProps(text)
    const searchColumns = [
      {
        ...columns[1],
        onFilter: (value: any, record: any) => record.name.includes(value),
        filterDropdown: (ctx: any) => {
          context = ctx
          return h('div')
        },
      },
      { title: 'Name', dataIndex: 'name', key: 'name', ...column },
    ]
    const wrapper = mount(() => h(Table, {
      columns: searchColumns,
      dataSource: dataSource.value,
      pagination: false,
      ...props,
    }, getSlots?.(text)))
    for (const value of ['name', 'name 0']) {
      search = value.replace(' ', '-')
      context.setSelectedKeys([value])
      context.confirm()
      await nextTick()
      expect(wrapper.find('tbody').html()).toContain(`search-${search}`)
    }
    expect(wrapper.find('tbody').html()).not.toContain('search-none')
  })

  // The rows show the same records as before, and the functions read a plain variable
  describe.each<[string, (text: () => string) => any, ((text: () => string) => any)?]>([
    ['column.render', text => ({ column: { render: text } })],
    ['column.onCell', text => ({ column: { onCell: () => ({ title: text() }) } })],
    ['rowClassName', text => ({ rowClassName: text })],
    ['onRow', text => ({ onRow: () => ({ title: text() }) })],
    ['#bodyCell', () => ({}), text => ({ bodyCell: text })],
  ])('with %s', (_, getProps, getSlots) => {
    it.each<[string, (state: any) => void]>([
      ['the data is replaced', ({ dataSource }) => {
        dataSource.value = [...dataSource.value]
      }],
      ['a record is added in place', ({ dataSource }) => {
        dataSource.value.push({ key: 'new', name: 'new', age: 0, enabled: true })
      }],
      ['the parent renders with new columns', ({ tick }) => {
        tick.value += 1
      }],
    ])('runs it again when %s', async (__, update) => {
      let search = 'none'
      const dataSource = ref<any[]>(createRecords())
      const tick = ref(0)
      const { column, ...props } = getProps(() => `search-${search}`)
      const getColumns = () => [
        { ...columns[0], defaultFilteredValue: undefined, filteredValue: [true] },
        { title: 'Age', dataIndex: 'age', key: 'age', ...column },
      ]
      const constantColumns = getColumns()
      const wrapper = mount(() => h(Table, {
        columns: tick.value ? getColumns() : constantColumns,
        dataSource: dataSource.value,
        pagination: false,
        ...props,
      }, getSlots?.(() => `search-${search}`)))
      search = 'text'
      update({ dataSource, tick })
      await nextTick()
      expect(wrapper.find('tbody').html()).toContain('search-text')
      expect(wrapper.find('tbody').html()).not.toContain('search-none')
    })
  })

  it('lets #bodyCell call render as a method of its column', () => {
    const wrapper = mount(() => h(Table, {
      columns: [columns[0]!, {
        title: 'Age',
        dataIndex: 'age',
        key: 'age',
        suffix: 'years',
        render(this: any, value: any) {
          return `${value} ${this?.suffix}`
        },
      }] as any,
      dataSource: createRecords(),
      pagination: false,
    }, { bodyCell: ({ column, record, index }: any) => column.render?.(record.age, record, index) }))
    expect(wrapper.findAll('tbody tr')[3]!.text()).toBe('name 33 years')
  })

  it('leaves the children of the data untouched', async () => {
    const dataSource = ref([{
      key: 'parent',
      name: 'parent',
      enabled: true,
      children: [
        { key: 'kept', name: 'kept', enabled: true },
        { key: 'removed', name: 'removed', enabled: false },
      ],
    }])
    const wrapper = mount(() => h(Table, {
      columns,
      dataSource: dataSource.value,
      pagination: false,
      expandable: { defaultExpandAllRows: true },
    }))
    expect(wrapper.findAll('tbody tr').map(row => row.text())).toEqual(['parent', 'kept'])
    expect(dataSource.value[0]!.children.length).toBe(2)

    dataSource.value[0]!.children[1]!.enabled = true
    await nextTick()
    expect(wrapper.findAll('tbody tr').map(row => row.text())).toEqual(['parent', 'kept', 'removed'])
  })

  it('only renders the changed cell of a tree whose children all match', async () => {
    const dataSource = ref([{
      key: 'parent',
      name: 'parent',
      age: 1,
      enabled: true,
      children: [
        { key: 'first', name: 'first', age: 2, enabled: true },
        { key: 'second', name: 'second', age: 3, enabled: true },
      ],
    }])
    const wrapper = mount(() => h(Table, {
      columns,
      dataSource: dataSource.value,
      pagination: false,
      expandable: { defaultExpandAllRows: true },
    }), { global: countUpdates })
    await nextTick()
    resetUpdates()

    dataSource.value[0]!.children[0]!.age = 99
    await nextTick()
    expect(updates.TableBodyRow).toBeUndefined()
    expect(updates.TableCell).toBe(1)
    expect(wrapper.findAll('tbody tr')[1]!.text()).toBe('first99')
  })
})
