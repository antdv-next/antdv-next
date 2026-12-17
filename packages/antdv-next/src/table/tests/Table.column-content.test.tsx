import { describe, expect, it, vi } from 'vitest'
import { compile, h, nextTick, ref, shallowRef, triggerRef } from 'vue'
import Table, { Column, ColumnGroup } from '..'
import ConfigProvider from '../../config-provider'
import { mount } from '/@tests/utils'

const data = [
  { key: '1', name: 'John', age: 32 },
  { key: '2', name: 'Jim', age: 42 },
]

describe.each([false, true])('table column content (virtual: %s)', (virtual) => {
  const base = { dataSource: data, pagination: false, virtual, scroll: { x: 200, y: 200 } }
  const texts = (wrapper: any, cls: string) => wrapper.findAll(`.${cls}`).map((node: any) => node.text())
  const name = { title: 'Name', dataIndex: 'name', key: 'name', width: 100, editable: false } as any
  const age = { title: 'Age', dataIndex: 'age', key: 'age', width: 100, editable: false } as any

  it('refreshes a `#bodyCell` template when a title or custom field changes', async () => {
    const columns = shallowRef([name, age])
    const wrapper = mount({
      components: { ATable: Table },
      setup: () => ({ base, columns }),
      render: compile('<a-table v-bind="base" :columns="columns"><template #bodyCell="{ column }"><b class="body">{{ column.title }}-{{ column.editable }}</b></template></a-table>'),
    } as any)
    await nextTick()
    expect(texts(wrapper, 'body')).toEqual(['Name-false', 'Age-false', 'Name-false', 'Age-false'])

    columns.value = [{ ...name, title: 'Renamed' }, { ...age, editable: true }]
    await nextTick()
    expect(texts(wrapper, 'body')).toEqual(['Renamed-false', 'Age-true', 'Renamed-false', 'Age-true'])
  })

  it('refreshes sorter / filter / selection columns, and only when a field in use changes', async () => {
    const tick = ref(0)
    const loading = ref(false)
    const selected = ref<string[]>([])
    const title = ref('Name')
    const editable = ref(false)
    const bodyCell = vi.fn(({ column }: any) =>
      column.dataIndex ? h('b', { class: 'body' }, `${column.dataIndex}:${column.editable}`) : undefined)
    const wrapper = mount(() => h(Table as any, {
      ...base,
      'data-tick': tick.value,
      'loading': loading.value,
      'rowSelection': { selectedRowKeys: selected.value },
      'columns': [
        {
          title: 'Group',
          children: [{
            ...name,
            title: title.value,
            editable: editable.value,
            sorter: true,
            filters: [{ text: 'J', value: 'J' }],
            onFilter: () => true,
            render: (value: any) => h('i', value),
            onCell: () => ({}),
          }],
        },
        { ...age, sorter: true },
      ],
    }, { bodyCell }))
    await nextTick()
    const dataCalls = () => bodyCell.mock.calls.filter(([ctx]) => ctx.column.dataIndex).length
    expect(texts(wrapper, 'body')).toEqual(['name:false', 'age:false', 'name:false', 'age:false'])
    bodyCell.mockClear()

    tick.value += 1
    await nextTick()
    loading.value = true
    await nextTick()
    loading.value = false
    await nextTick()
    selected.value = ['1']
    await nextTick()
    expect(wrapper.findAll('.ant-table-row-selected').length).toBe(1)
    title.value = 'Renamed'
    await nextTick()
    expect(wrapper.find('thead').text()).toContain('Renamed')
    await wrapper.findAll('.ant-table-column-has-sorters')[1]!.trigger('click')
    await nextTick()
    expect(dataCalls()).toBe(0)

    editable.value = true
    await nextTick()
    expect(texts(wrapper, 'body')).toEqual(['name:true', 'age:false', 'name:true', 'age:false'])
    expect(dataCalls()).toBe(2)
  })

  it('gives `bodyCell` the current `text` of a plain record changed in place', async () => {
    const rows = shallowRef([{ key: '1', name: 'John', age: 32 }])
    const columns = [name, { ...age, render: (value: number) => `${value} years` }]
    const wrapper = mount(() => h(Table as any, { ...base, columns, dataSource: rows.value }, {
      bodyCell: ({ column, text, record }: any) =>
        column.key === 'name' ? h('b', { class: 'body' }, `${text}-${record.name}`) : undefined,
    }))
    await nextTick()
    expect(texts(wrapper, 'body')).toEqual(['John-John'])

    rows.value[0]!.name = 'Jack'
    rows.value[0]!.age = 33
    triggerRef(rows)
    await nextTick()
    expect(texts(wrapper, 'body')).toEqual(['Jack-Jack'])
    // `bodyCell` leaves this cell as it is
    expect(wrapper.text()).toContain('33 years')
  })

  it('refreshes columns declared as children', async () => {
    const title = ref('Name')
    const wrapper = mount(() => h(Table as any, base, {
      default: () => [h(ColumnGroup as any, { title: 'Group' }, {
        default: () => [h(Column as any, { key: 'name', dataIndex: 'name', width: 100, title: title.value })],
      })],
      bodyCell: ({ column }: any) => h('b', { class: 'body' }, column.title),
    }))
    await nextTick()
    expect(texts(wrapper, 'body')).toEqual(['Name', 'Name'])
    title.value = 'Renamed'
    await nextTick()
    await nextTick()
    expect(texts(wrapper, 'body')).toEqual(['Renamed', 'Renamed'])
  })

  it('keeps the selection and expand columns out of `#bodyCell` and `#headerCell`', async () => {
    const onChange = vi.fn()
    const wrapper = mount({
      components: { ATable: Table },
      setup: () => ({
        base: { ...base, columns: [name, age], rowSelection: { onChange }, expandable: { showExpandAll: true } },
      }),
      render: compile(`
        <a-table v-bind="base">
          <template #bodyCell="{ text }"><b class="body">{{ text }}</b></template>
          <template #headerCell="{ column }"><b class="head">{{ column.title }}</b></template>
          <template #expandedRowRender="{ record }"><p class="expanded">{{ record.name }}</p></template>
        </a-table>
      `),
    } as any)
    await nextTick()
    expect(texts(wrapper, 'body')).toEqual(['John', '32', 'Jim', '42'])
    expect(texts(wrapper, 'head')).toEqual(['Name', 'Age'])
    expect(wrapper.findAll('.ant-table-thead .ant-table-row-expand-icon').length).toBe(1)
    expect(wrapper.findAll('.ant-table-thead .ant-checkbox-input').length).toBe(1)

    await wrapper.findAll('.ant-table-row .ant-checkbox-input')[1]!.setValue(true)
    expect(onChange.mock.calls[0]![0]).toEqual(['2'])
    await wrapper.find('.ant-table-row .ant-table-row-expand-icon').trigger('click')
    expect(texts(wrapper, 'expanded')).toEqual(['John'])
  })

  it('keeps the selection column out of the cell renderers of ConfigProvider', async () => {
    const render = (cls: string) => () => h('b', { class: cls })
    const wrapper = mount(() => h(ConfigProvider as any, {
      table: { bodyCell: render('body'), headerCell: render('head') },
    }, () => h(Table as any, { ...base, columns: [name], rowSelection: {} })))
    await nextTick()
    expect(wrapper.findAll('.body').length).toBe(2)
    expect(wrapper.findAll('.head').length).toBe(1)
    expect(wrapper.findAll('.ant-table-thead .ant-checkbox-input').length).toBe(1)
    expect(wrapper.findAll('.ant-table-row .ant-checkbox-input').length).toBe(2)
  })

  it('keeps the selection and expand columns out of `transformCellText`', async () => {
    const wrapper = mount(() => h(ConfigProvider as any, {
      transformCellText: ({ text }: { text: any }) => `[${text}]`,
    }, () => h(Table as any, {
      ...base,
      columns: [name],
      rowSelection: {},
      expandable: { expandedRowRender: () => 'more' },
    })))
    await nextTick()
    const rows = wrapper.findAll('.ant-table-row')
    expect(rows.length).toBe(2)
    for (const row of rows) {
      expect(row.findAll('.ant-checkbox-input').length).toBe(1)
      expect(row.findAll('.ant-table-row-expand-icon').length).toBe(1)
      expect(row.text()).toMatch(/^\[[^[\]]+\]$/)
    }
  })
})
