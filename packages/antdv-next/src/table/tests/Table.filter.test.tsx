import type { ColumnsType, FilterDropdownProps } from '../interface'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { defineComponent, h, nextTick, ref, shallowRef, triggerRef } from 'vue'
import Table, { Column, ColumnGroup } from '..'
import { mount, waitFakeTimer } from '/@tests/utils'

const data = [
  { key: '1', name: 'John', age: 32 },
  { key: '2', name: 'Jim', age: 42 },
  { key: '3', name: 'Joe', age: 22 },
]

describe('table filter', () => {
  beforeEach(() => {
    vi.useFakeTimers()
  })

  afterEach(() => {
    vi.clearAllTimers()
    vi.useRealTimers()
    // Clean up portal dropdowns
    document.querySelectorAll('.ant-dropdown').forEach(el => el.remove())
  })

  it('should render filter icon when column has filters', () => {
    const columns = [
      {
        title: 'Name',
        dataIndex: 'name',
        key: 'name',
        filters: [
          { text: 'John', value: 'John' },
          { text: 'Jim', value: 'Jim' },
        ],
        onFilter: (value: any, record: any) => record.name === value,
      },
    ]
    const wrapper = mount(Table, {
      props: { columns, dataSource: data, pagination: false },
      attachTo: document.body,
    })
    expect(wrapper.find('.ant-table-filter-trigger').exists()).toBe(true)
    wrapper.unmount()
  })

  it('fires change event when visible change', async () => {
    const onFilterDropdownOpenChange = vi.fn()
    const onOpenChange = vi.fn()
    const columns = [
      {
        title: 'Name',
        dataIndex: 'name',
        key: 'name',
        filters: [
          { text: 'John', value: 'John' },
          { text: 'Jim', value: 'Jim' },
        ],
        filterDropdownProps: {
          onOpenChange,
        },
        onFilterDropdownOpenChange,
      },
    ]
    const wrapper = mount(Table, {
      props: { columns, dataSource: data, pagination: false },
      attachTo: document.body,
    })
    await wrapper.find('.ant-table-filter-trigger').trigger('click')
    await waitFakeTimer()
    await wrapper.find('.ant-table-filter-trigger').trigger('click')
    await waitFakeTimer()
    expect(onOpenChange.mock.calls).toEqual([[true], [false]])
    expect(onFilterDropdownOpenChange.mock.calls).toEqual([[true], [false]])
    wrapper.unmount()
  })

  it('should support controlled filteredValue', async () => {
    const columns = [
      {
        title: 'Name',
        dataIndex: 'name',
        key: 'name',
        filters: [
          { text: 'John', value: 'John' },
          { text: 'Jim', value: 'Jim' },
        ],
        filteredValue: ['John'],
        onFilter: (value: any, record: any) => record.name === value,
      },
    ]
    const wrapper = mount(Table, {
      props: { columns, dataSource: data, pagination: false },
    })
    // Only John should be visible
    expect(wrapper.findAll('tbody tr')).toHaveLength(1)
    expect(wrapper.find('tbody tr td').text()).toBe('John')
  })

  // https://github.com/ant-design/ant-design/pull/59198
  it('controlled filteredValue still applies when column is hidden by responsive', () => {
    // The matchMedia mock only matches `max-width` queries, so a column with
    // `responsive: ['md']` (min-width) is filtered out of `mergedColumns`.
    // The controlled filter should still apply because base (pre-responsive)
    // columns are used to collect filter states.
    const columns = [
      // Always-visible column we can read to assert the row.
      { title: 'Name', dataIndex: 'name', key: 'name' },
      {
        title: 'AgeFiltered',
        dataIndex: 'age',
        key: 'age-filtered',
        filters: [
          { text: '32', value: 32 },
          { text: '42', value: 42 },
        ],
        filteredValue: [32],
        onFilter: (value: any, record: any) => record.age === value,
        responsive: ['md'] as any,
      },
    ]
    const wrapper = mount(Table, {
      props: { columns, dataSource: data, pagination: false },
    })
    // The responsive filter column should not render a header.
    expect(wrapper.findAll('thead th')).toHaveLength(1)
    // But the data should still be filtered by the hidden column's filteredValue.
    expect(wrapper.findAll('tbody tr td').map(c => c.text())).toEqual(['John'])
  })

  it('should support defaultFilteredValue', () => {
    const columns = [
      {
        title: 'Name',
        dataIndex: 'name',
        key: 'name',
        filters: [
          { text: 'John', value: 'John' },
          { text: 'Jim', value: 'Jim' },
        ],
        defaultFilteredValue: ['Jim'],
        onFilter: (value: any, record: any) => record.name === value,
      },
    ]
    const wrapper = mount(Table, {
      props: { columns, dataSource: data, pagination: false },
    })
    expect(wrapper.findAll('tbody tr')).toHaveLength(1)
    expect(wrapper.find('tbody tr td').text()).toBe('Jim')
  })

  // https://github.com/ant-design/ant-design/pull/59926
  it('keeps numeric and boolean default filters when sorting', async () => {
    const onChange = vi.fn()
    const wrapper = mount(Table, {
      props: {
        dataSource: [{ key: 1, name: 'Lucy' }],
        columns: [
          {
            key: 'status',
            title: 'Status',
            filters: [
              { text: 'Zero', value: 0 },
              { text: 'False', value: false },
            ],
            defaultFilteredValue: [0, false],
          },
          { title: 'Name', dataIndex: 'name', sorter: true },
        ],
        pagination: false,
        onChange,
      },
      attachTo: document.body,
    })

    await wrapper.find('.ant-table-column-sorters').trigger('click')
    await waitFakeTimer()
    expect(onChange.mock.calls[0]![1]).toEqual({ status: [0, false] })

    await wrapper.find('.ant-table-filter-trigger').trigger('click')
    await waitFakeTimer()
    expect(document.querySelectorAll('.ant-dropdown-menu-item-selected')).toHaveLength(2)
    wrapper.unmount()
  })

  // https://github.com/ant-design/ant-design/pull/60191
  it('keeps filtering and sorting when a column with dataIndex 0 moves', async () => {
    const onChange = vi.fn()
    const name = {
      dataIndex: 0,
      filters: [{ text: 'Starts with J', value: 'J' }],
      defaultFilteredValue: ['J'],
      onFilter: (value: any, row: any) => row[0].startsWith(String(value)),
      sorter: (a: any, b: any) => a[0].localeCompare(b[0]),
    }
    const city = { dataIndex: 1 }
    const wrapper = mount(Table, {
      props: {
        dataSource: [
          ['Jerry', 'Paris'],
          ['Lucy', 'Tokyo'],
          ['Jack', 'London'],
        ],
        rowKey: (row: any) => row[0],
        columns: [city, name],
        pagination: false,
        onChange,
      },
      attachTo: document.body,
    })

    await wrapper.find('.ant-table-column-sorters').trigger('click')
    await waitFakeTimer()
    expect(onChange.mock.calls[0]![1]).toEqual({ 0: ['J'] })

    await wrapper.setProps({ columns: [name, city] })
    await waitFakeTimer()
    const names = wrapper.findAll('.ant-table-tbody tr td:first-child').map(td => td.text())
    expect(names).toEqual(['Jack', 'Jerry'])
    wrapper.unmount()
  })

  it('keeps default filter types while options are loading or incomplete', async () => {
    const dataSource = [
      { key: 0, name: 'Jack', status: 0 },
      { key: 1, name: 'Lucy', status: false },
      { key: 2, name: 'Tom', status: '0' },
    ]
    const getColumns = (filters: any[]) => [
      {
        title: 'Name',
        dataIndex: 'name',
        filters,
        defaultFilteredValue: [0, false],
        onFilter: (value: any, record: any) => value === record.status,
      },
    ]
    const wrapper = mount(Table, {
      props: { columns: getColumns([]), dataSource, pagination: false },
      attachTo: document.body,
    })
    const renderedNames = () => wrapper.findAll('tbody tr td').map(td => td.text())
    expect(renderedNames()).toEqual(['Jack', 'Lucy'])

    await wrapper.setProps({ columns: getColumns([{ text: 'Zero', value: 0 }]) })
    expect(renderedNames()).toEqual(['Jack', 'Lucy'])

    // The boolean option is still missing when the user adds a string filter.
    await wrapper.setProps({
      columns: getColumns([
        { text: 'Zero', value: 0 },
        { text: 'String', value: '0' },
      ]),
    })
    await wrapper.find('.ant-table-filter-trigger').trigger('click')
    await waitFakeTimer()
    document.querySelectorAll<HTMLElement>('.ant-dropdown-menu-item')[1]!.click()
    await waitFakeTimer()
    document.querySelector<HTMLElement>('.ant-table-filter-dropdown-btns .ant-btn-primary')!.click()
    await waitFakeTimer()
    expect(renderedNames()).toEqual(['Jack', 'Lucy', 'Tom'])
    wrapper.unmount()
  })

  it('distinguishes numeric and string filters when sorting and changing the selection', async () => {
    const onChange = vi.fn()
    const wrapper = mount(Table, {
      props: {
        dataSource: [
          { key: 0, name: 'Jack', status: 0 },
          { key: 1, name: 'Lucy', status: '0' },
        ],
        columns: [
          {
            title: 'Name',
            dataIndex: 'name',
            filters: [
              { text: 'String', value: '0' },
              { text: 'Number', value: 0 },
            ],
            defaultFilteredValue: [0],
            onFilter: (value: any, record: any) => value === record.status,
            sorter: true,
          },
        ],
        pagination: false,
        onChange,
      },
      attachTo: document.body,
    })
    const renderedNames = () => wrapper.findAll('tbody tr td').map(td => td.text())

    await wrapper.find('.ant-table-column-sorters').trigger('click')
    await waitFakeTimer()
    expect(onChange.mock.calls[0]![1]).toEqual({ name: [0] })
    expect(renderedNames()).toEqual(['Jack'])

    await wrapper.find('.ant-table-filter-trigger').trigger('click')
    await waitFakeTimer()
    const items = () => document.querySelectorAll<HTMLElement>('.ant-dropdown-menu-item')
    expect(items()[0]!.querySelector('input')!.checked).toBe(false)
    expect(items()[1]!.querySelector('input')!.checked).toBe(true)
    items()[0]!.click()
    await waitFakeTimer()
    items()[1]!.click()
    await waitFakeTimer()
    document.querySelector<HTMLElement>('.ant-table-filter-dropdown-btns .ant-btn-primary')!.click()
    await waitFakeTimer()

    expect(renderedNames()).toEqual(['Lucy'])
    expect(onChange.mock.calls[1]![1]).toEqual({ name: ['0'] })
    wrapper.unmount()
  })

  it('keeps a controlled boolean distinct from its string in tree filters', async () => {
    const onChange = vi.fn()
    const wrapper = mount(Table, {
      props: {
        dataSource: data,
        columns: [
          {
            title: 'Name',
            dataIndex: 'name',
            filters: [
              { text: 'String', value: 'false' },
              { text: 'Boolean', value: false },
            ],
            filteredValue: [false],
            filterMode: 'tree' as const,
          },
        ],
        pagination: false,
        onChange,
      },
      attachTo: document.body,
    })

    await wrapper.find('.ant-table-filter-trigger').trigger('click')
    await waitFakeTimer()
    const items = document.querySelectorAll<HTMLElement>('.ant-tree-checkbox')
    expect(items[0]!.classList.contains('ant-tree-checkbox-checked')).toBe(false)
    expect(items[1]!.classList.contains('ant-tree-checkbox-checked')).toBe(true)
    items[0]!.click()
    await waitFakeTimer()
    document.querySelector<HTMLElement>('.ant-table-filter-dropdown-btns .ant-btn-primary')!.click()
    await waitFakeTimer()
    expect(onChange.mock.calls[0]![1]).toEqual({ name: ['false', false] })
    wrapper.unmount()
  })

  it('should highlight filter icon when filtered', () => {
    const columns = [
      {
        title: 'Name',
        dataIndex: 'name',
        key: 'name',
        filters: [
          { text: 'John', value: 'John' },
        ],
        filteredValue: ['John'],
        onFilter: (value: any, record: any) => record.name === value,
      },
    ]
    const wrapper = mount(Table, {
      props: { columns, dataSource: data, pagination: false },
    })
    expect(wrapper.find('.ant-table-filter-trigger.active').exists()).toBe(true)
  })

  it('should not highlight filter icon when no filter active', () => {
    const columns = [
      {
        title: 'Name',
        dataIndex: 'name',
        key: 'name',
        filters: [
          { text: 'John', value: 'John' },
        ],
        onFilter: (value: any, record: any) => record.name === value,
      },
    ]
    const wrapper = mount(Table, {
      props: { columns, dataSource: data, pagination: false },
    })
    expect(wrapper.find('.ant-table-filter-trigger.active').exists()).toBe(false)
  })

  it('should support custom filterDropdown slot', () => {
    const columns = [
      {
        title: 'Name',
        dataIndex: 'name',
        key: 'name',
        filters: [{ text: 'John', value: 'John' }],
      },
    ]
    const wrapper = mount(Table, {
      props: { columns, dataSource: data, pagination: false },
      slots: {
        filterDropdown: ({ column }: any) => h('div', { class: 'custom-filter' }, `Filter for ${column.title}`),
      },
      attachTo: document.body,
    })
    expect(wrapper.find('.ant-table-filter-trigger').exists()).toBe(true)
    wrapper.unmount()
  })

  // https://github.com/ant-design/ant-design/issues/17833
  it('should not confirm a column filterDropdown when closing it from the trigger', async () => {
    const onChange = vi.fn()
    const onOpenChange = vi.fn()
    const columns: ColumnsType<(typeof data)[number]> = [
      {
        title: 'Name',
        dataIndex: 'name',
        key: 'name',
        filterDropdown: ({ setSelectedKeys }: FilterDropdownProps) => h(
          'button',
          {
            class: 'stage-custom-filter',
            onClick: () => setSelectedKeys(['John']),
          },
          'Stage filter',
        ),
        filterDropdownProps: { onOpenChange },
        onFilter: (value, record) => record.name === value,
      },
    ]
    const wrapper = mount(Table, {
      props: { columns, dataSource: data, pagination: false, onChange },
      attachTo: document.body,
    })

    await wrapper.find('.ant-table-filter-trigger').trigger('click')
    await waitFakeTimer()
    const stageButton = document.querySelector<HTMLButtonElement>('.stage-custom-filter')
    expect(stageButton).toBeTruthy()
    stageButton?.click()
    await waitFakeTimer()

    await wrapper.find('.ant-table-filter-trigger').trigger('click')
    await waitFakeTimer()

    expect(onChange).not.toHaveBeenCalled()
    expect(onOpenChange.mock.calls).toEqual([[true], [false]])
    expect(wrapper.findAll('tbody tr')).toHaveLength(data.length)
    wrapper.unmount()
  })

  it('should not build the filter panel until it is opened', async () => {
    const readText = vi.fn()
    const filters = ['John', 'Jim', 'Joe'].map(value => ({
      get text() {
        readText()
        return value
      },
      value,
    }))
    const selectedRowKeys = ref<string[]>([])
    const wrapper = mount(() => h(Table, {
      columns: [{ title: 'Name', dataIndex: 'name', key: 'name', filters }],
      dataSource: data,
      pagination: false,
      rowSelection: { selectedRowKeys: selectedRowKeys.value },
    }), { attachTo: document.body })
    selectedRowKeys.value = ['1']
    await nextTick()
    expect(readText).not.toHaveBeenCalled()

    await wrapper.find('.ant-table-filter-trigger').trigger('click')
    await waitFakeTimer()
    expect(Array.from(document.querySelectorAll('.ant-dropdown-menu-item'), node => node.textContent)).toEqual(['John', 'Jim', 'Joe'])
    wrapper.unmount()
  })

  it('should call filterDropdown before it is opened', () => {
    // Users may keep the callbacks, e.g. to clear the filters with a button outside of the table
    let context: FilterDropdownProps | undefined
    const wrapper = mount(Table, {
      props: {
        columns: [{
          title: 'Name',
          dataIndex: 'name',
          key: 'name',
          filterDropdown: (ctx: FilterDropdownProps) => {
            context = ctx
            return h('div')
          },
        }],
        dataSource: data,
      },
    })
    expect(context?.clearFilters).toBeTypeOf('function')
    wrapper.unmount()
  })

  it('should confirm the built-in panel but not the filterDropdown slot on close', async () => {
    const createColumn = (key: string) => ({
      title: key,
      dataIndex: key,
      key,
      filters: [{ text: `${key} filter`, value: 'John' }],
      onFilter: (value: any, record: any) => record[key] === value,
    })
    const onChange = vi.fn()
    const wrapper = mount(Table, {
      props: { columns: [createColumn('name'), createColumn('age')], dataSource: data, onChange },
      slots: {
        // Only the `age` column has custom content
        filterDropdown: ({ column, setSelectedKeys }: any) => column.key === 'age'
          ? h('button', { class: 'custom', onClick: () => setSelectedKeys(['John']) })
          : undefined,
      },
      attachTo: document.body,
    })
    const [nameTrigger, ageTrigger] = wrapper.findAll('.ant-table-filter-trigger')
    const toggle = async (trigger: any) => {
      await trigger.trigger('click')
      await waitFakeTimer()
    }

    await toggle(ageTrigger)
    document.querySelector<HTMLElement>('.custom')!.click()
    await toggle(ageTrigger)
    expect(onChange).not.toHaveBeenCalled()

    await toggle(nameTrigger)
    document.querySelector<HTMLElement>('.ant-dropdown-menu-item')!.click()
    await toggle(nameTrigger)
    expect(onChange).toHaveBeenCalledTimes(1)
    expect(onChange.mock.calls[0]![1]).toEqual({ name: ['John'], age: null })
    wrapper.unmount()
  })

  it('should support custom filterIcon slot', () => {
    const columns = [
      {
        title: 'Name',
        dataIndex: 'name',
        key: 'name',
        filters: [{ text: 'John', value: 'John' }],
      },
    ]
    const wrapper = mount(Table, {
      props: { columns, dataSource: data, pagination: false },
      slots: {
        filterIcon: ({ filtered }: any) => h('span', { class: 'custom-filter-icon' }, filtered ? 'filtered' : 'not'),
      },
    })
    expect(wrapper.find('.custom-filter-icon').exists()).toBe(true)
  })

  it('should support multiple filters on same column', () => {
    const columns = [
      {
        title: 'Name',
        dataIndex: 'name',
        key: 'name',
        filters: [
          { text: 'John', value: 'John' },
          { text: 'Jim', value: 'Jim' },
        ],
        filteredValue: ['John', 'Jim'],
        onFilter: (value: any, record: any) => record.name === value,
        filterMultiple: true,
      },
    ]
    const wrapper = mount(Table, {
      props: { columns, dataSource: data, pagination: false },
    })
    // Both John and Jim should be visible
    expect(wrapper.findAll('tbody tr')).toHaveLength(2)
  })

  it('should support single filter mode (filterMultiple=false)', () => {
    const columns = [
      {
        title: 'Name',
        dataIndex: 'name',
        key: 'name',
        filters: [
          { text: 'John', value: 'John' },
          { text: 'Jim', value: 'Jim' },
        ],
        filteredValue: ['John'],
        onFilter: (value: any, record: any) => record.name === value,
        filterMultiple: false,
      },
    ]
    const wrapper = mount(Table, {
      props: { columns, dataSource: data, pagination: false },
    })
    expect(wrapper.findAll('tbody tr')).toHaveLength(1)
  })

  it('supports empty string values in single-select tree filters', async () => {
    const dataSource = [
      { key: 'blank', status: '', name: 'Blank row' },
      { key: 'filled', status: 'filled', name: 'Filled row' },
    ]
    const columns = [
      { title: 'Name', dataIndex: 'name' },
      {
        title: 'Status',
        dataIndex: 'status',
        filterMode: 'tree' as const,
        filterMultiple: false,
        filters: [
          { text: 'Empty value', value: '' },
          { text: 'Filled value', value: 'filled' },
        ],
        onFilter: (value: any, record: (typeof dataSource)[number]) => record.status === value,
      },
    ]
    const wrapper = mount(Table, {
      props: { columns, dataSource, pagination: false },
      attachTo: document.body,
    })

    await wrapper.find('.ant-table-filter-trigger').trigger('click')
    await waitFakeTimer()
    const emptyValueCheckbox = document.querySelector<HTMLElement>('.ant-tree-checkbox')
    emptyValueCheckbox?.click()
    await waitFakeTimer()

    expect(document.querySelectorAll('.ant-tree-checkbox-checked')).toHaveLength(1)

    document.querySelector<HTMLElement>('.ant-table-filter-dropdown-btns .ant-btn-primary')?.click()
    await waitFakeTimer()
    expect(wrapper.findAll('tbody tr')).toHaveLength(1)
    expect(wrapper.find('tbody tr').text()).toContain('Blank row')
    wrapper.unmount()
  })

  it('should filter with nested children data', () => {
    const nestedData = [
      { key: '1', name: 'John', age: 32, children: [{ key: '1-1', name: 'John Jr', age: 5 }] },
      { key: '2', name: 'Jim', age: 42 },
    ]
    const columns = [
      {
        title: 'Name',
        dataIndex: 'name',
        key: 'name',
        filters: [{ text: 'John', value: 'John' }],
        filteredValue: ['John'],
        onFilter: (value: any, record: any) => record.name.includes(value as string),
      },
    ]
    const wrapper = mount(Table, {
      props: { columns, dataSource: nestedData, pagination: false },
    })
    expect(wrapper.findAll('tbody tr').length).toBeGreaterThanOrEqual(1)
  })

  describe('columns declared as children', () => {
    const onFilter = vi.fn((value: any, record: any) => record.name === value)
    const names = (wrapper: any) => wrapper.findAll('tbody tr').map((row: any) => row.find('td').text())
    const options = () => [...document.querySelectorAll('.ant-dropdown-menu-item')].map(node => node.textContent)

    const mountTemplate = (state: Record<string, any>) => mount(defineComponent({
      components: { ATable: Table, ATableColumn: Column, ATableColumnGroup: ColumnGroup },
      setup: () => ({ data, onFilter, ...state }),
      template: `
        <ATable :data-source="data" :pagination="false">
          <ATableColumnGroup title="Group">
            <ATableColumn key="name" data-index="name" title="Name" :filters="filters" :filtered-value="filteredValue" :on-filter="onFilter" />
          </ATableColumnGroup>
        </ATable>
      `,
    } as any), { attachTo: document.body })

    it.each([['shallowRef', shallowRef], ['ref', ref]])('follows arrays of a %s that are changed in place', async (_, createRef) => {
      const filters = createRef([{ text: 'John', value: 'John' }])
      const filteredValue = createRef<string[]>(['John'])
      const wrapper = mountTemplate({ filters, filteredValue })
      await wrapper.find('.ant-table-filter-trigger').trigger('click')
      await waitFakeTimer()
      expect(names(wrapper)).toEqual(['John'])
      expect(options()).toEqual(['John'])

      filteredValue.value.push('Jim')
      triggerRef(filteredValue)
      await nextTick()
      expect(names(wrapper)).toEqual(['John', 'Jim'])

      filters.value.push({ text: 'Jim', value: 'Jim' })
      triggerRef(filters)
      await waitFakeTimer()
      expect(options()).toEqual(['John', 'Jim'])

      filteredValue.value = [...filteredValue.value, 'Joe']
      await nextTick()
      expect(names(wrapper)).toEqual(['John', 'Jim', 'Joe'])
      wrapper.unmount()
    })

    it('follows a plain array when the parent re-renders, and keeps equal columns', async () => {
      const tick = ref(0)
      const filters = [{ text: 'John', value: 'John' }, { text: 'Jim', value: 'Jim' }]
      const filteredValue = ['John']
      const wrapper = mount(() => (
        <div title={String(tick.value)}>
          <Table dataSource={data} pagination={false}>
            <Column key="name" dataIndex="name" title="Name" filters={[...filters]} filteredValue={filteredValue} onFilter={onFilter} />
          </Table>
        </div>
      ), { attachTo: document.body })
      await wrapper.find('.ant-table-filter-trigger').trigger('click')
      await waitFakeTimer()
      expect(names(wrapper)).toEqual(['John'])
      onFilter.mockClear()

      tick.value += 1
      await waitFakeTimer()
      expect(onFilter).not.toHaveBeenCalled()
      expect(document.querySelector('.ant-dropdown:not(.ant-dropdown-hidden)')).toBeTruthy()

      filteredValue.push('Jim')
      tick.value += 1
      await nextTick()
      expect(names(wrapper)).toEqual(['John', 'Jim'])
      wrapper.unmount()
    })
  })
})
