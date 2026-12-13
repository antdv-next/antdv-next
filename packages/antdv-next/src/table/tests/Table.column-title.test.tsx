import { describe, expect, it, vi } from 'vitest'
import { defineComponent, h, isVNode, nextTick, reactive, ref, shallowRef } from 'vue'
import Table from '..'
import ConfigProvider from '../../config-provider'
import { mount } from '/@tests/utils'

const data = [
  { key: '1', name: 'John', age: 32 },
  { key: '2', name: 'Jim', age: 42 },
]

const sorter = (a: any, b: any) => a.age - b.age
const filters = [{ text: 'J', value: 'J' }]
const onFilter = () => true

const extras = [
  ['sorter', { sorter }],
  ['filters', { filters, onFilter }],
  ['filterDropdown', { filterDropdown: () => h('div') }],
  ['sorter and filters', { sorter, filters, onFilter }],
] as const

function genColumns(extra: Record<string, any>, title: any = 'Name') {
  return [
    { title, dataIndex: 'name', key: 'name', width: 100, ...extra },
    { title: 'Age', dataIndex: 'age', key: 'age', width: 100 },
  ]
}

describe.each([false, true])('table column title in body cells (virtual: %s)', (virtual) => {
  const baseProps = { dataSource: data, pagination: false, virtual, scroll: { x: 200, y: 200 } }

  const mountTemplate = (props: Record<string, any>) => mount(defineComponent({
    components: { ATable: Table },
    setup: () => ({ props }),
    template: `
      <ATable v-bind="props">
        <template #bodyCell="{ column }"><b>{{ column.title }}</b></template>
      </ATable>
    `,
  } as any))
  const texts = (wrapper: any, selector = 'b') => wrapper.findAll(selector).map((node: any) => node.text())

  it.each(extras)('gives a template the title of a column with %s', async (_, extra) => {
    const wrapper = mountTemplate({ ...baseProps, columns: genColumns(extra) })
    await nextTick()
    expect(texts(wrapper)).toEqual(['Name', 'Age', 'Name', 'Age'])

    // The header keeps its own content
    const header = wrapper.find('.ant-table-thead th')
    expect(header.text()).toBe('Name')
    expect(header.find('.ant-table-column-sorter').exists()).toBe('sorter' in extra)
    expect(header.find('.ant-table-filter-trigger').exists()).toBe('filters' in extra || 'filterDropdown' in extra)
  })

  it.each(extras)('gives a template the title of nested columns with %s', async (_, extra) => {
    const wrapper = mountTemplate({
      ...baseProps,
      columns: [{
        title: 'Group',
        key: 'group',
        ...extra,
        children: [{ title: 'Inner', key: 'inner', children: genColumns(extra) }],
      }],
    })
    await nextTick()
    expect(texts(wrapper)).toEqual(['Name', 'Age', 'Name', 'Age'])
    expect(wrapper.find('.ant-table-thead th').text()).toBe('Group')
  })

  it.each(extras)('resolves a title function like on a plain column, with %s', async (_, extra) => {
    const title = vi.fn(({ sortOrder }: any) => `Name ${sortOrder ?? 'none'}`)
    const wrapper = mountTemplate({ ...baseProps, columns: genColumns(extra, title) })
    await nextTick()
    expect(texts(wrapper)).toEqual(['Name none', 'Age', 'Name none', 'Age'])

    if ('sorter' in extra) {
      // The second click reorders the rows, so their cells render again
      await wrapper.find('.ant-table-thead th').trigger('click')
      await wrapper.find('.ant-table-thead th').trigger('click')
      await nextTick()
      expect(texts(wrapper)).toEqual(['Name descend', 'Age', 'Name descend', 'Age'])
    }
  })

  it('passes a vnode title without the header controls', async () => {
    const seen: any[] = []
    mount(() => h(Table as any, {
      ...baseProps,
      columns: genColumns({ sorter, filters, onFilter }, h('i', 'Name')),
    }, {
      bodyCell: ({ column, text }: any) => {
        seen.push(column.title)
        return text
      },
    }))
    await nextTick()
    expect(isVNode(seen[0])).toBe(true)
    expect(seen[0].type).toBe('i')
  })

  it('passes the title to `transformCellText` and the `bodyCell` of ConfigProvider', async () => {
    const render = ({ column, text }: any) => `${column.title}: ${text}`
    for (const config of [{ transformCellText: render }, { table: { bodyCell: render } }]) {
      const wrapper = mount(() => h(ConfigProvider as any, config, () => h(Table as any, {
        ...baseProps,
        columns: genColumns({ sorter, filters, onFilter }),
      })))
      await nextTick()
      expect(texts(wrapper, '.ant-table-tbody .ant-table-cell').filter(Boolean))
        .toEqual(['Name: John', 'Age: 32', 'Name: Jim', 'Age: 42'])
    }
  })

  it('updates the title and keeps the column object on unrelated renders', async () => {
    const loading = ref(false)
    const table = shallowRef({ columns: genColumns({ sorter, filters, onFilter }), dataSource: data })
    const seen: any[] = []
    const slots = {
      bodyCell: ({ column }: any) => {
        seen.push(column)
        return h('b', column.title)
      },
    }
    const wrapper = mount(() => h(Table as any, { ...baseProps, ...table.value, loading: loading.value }, slots))
    await nextTick()
    await nextTick()
    // Both rows share the column
    expect(new Set(seen.filter(column => column.key === 'name')).size).toBe(1)
    seen.length = 0

    loading.value = true
    await nextTick()
    await nextTick()
    expect(seen).toEqual([])

    table.value = {
      columns: genColumns({ sorter, filters, onFilter }, 'Full name'),
      dataSource: data.map(item => ({ ...item })),
    }
    await nextTick()
    expect(texts(wrapper)).toEqual(['Full name', 'Age', 'Full name', 'Age'])
  })

  it('passes a column that can be copied and written to', async () => {
    let column: any
    const wrapper = mount(() => h(Table as any, { ...baseProps, columns: genColumns({ sorter, filters, onFilter }) }, {
      bodyCell: (ctx: any) => {
        if (ctx.column.key === 'name') {
          column = ctx.column
        }
        return ctx.text
      },
    }))
    await nextTick()
    expect({ ...column }).toMatchObject({ title: 'Name', dataIndex: 'name', key: 'name', width: 100 })
    // Nothing internal leaks into a copy
    expect(Object.getOwnPropertySymbols({ ...column })).toEqual([])
    // Vue unwraps what is stored in reactive state
    const state = reactive<Record<string, any>>({})
    state.column = column
    expect(state.column.title).toBe('Name')
    expect(ref(column).value.title).toBe('Name')

    column.editing = true
    expect(column.editing).toBe(true)
    column.title = 'Changed'
    expect(column.title).toBe('Changed')
    // The header is not affected by the write
    expect(wrapper.find('.ant-table-thead th').text()).toBe('Name')
  })
})

describe.each([false, true])('table column title in header cells (virtual: %s)', (virtual) => {
  const baseProps = { dataSource: data, pagination: false, virtual, scroll: { x: 200, y: 200 } }

  const mountTemplate = (props: Record<string, any>, slot = '<b>{{ column.title }}</b>') => mount(defineComponent({
    components: { ATable: Table },
    setup: () => ({ props }),
    template: `<ATable v-bind="props"><template #headerCell="{ column, text }">${slot}</template></ATable>`,
  } as any))
  const texts = (wrapper: any) => wrapper.findAll('.ant-table-thead b').map((node: any) => node.text())

  it.each(extras)('gives a template the title of columns and groups with %s', async (_, extra) => {
    const wrapper = mountTemplate({
      ...baseProps,
      columns: [{ title: 'Group', key: 'group', ...extra, children: genColumns(extra) }],
    })
    await nextTick()
    expect(texts(wrapper)).toEqual(['Group', 'Name', 'Age'])
  })

  it.each(extras)('keeps the controls of a header that is not replaced, with %s', async (_, extra) => {
    const hasControls = (wrapper: any) => {
      const header = wrapper.find('.ant-table-thead th')
      expect(header.text()).toBe('Name')
      expect(header.find('.ant-table-column-sorter').exists()).toBe('sorter' in extra)
      expect(header.find('.ant-table-filter-trigger').exists()).toBe('filters' in extra || 'filterDropdown' in extra)
    }
    const columns = genColumns(extra)
    const skipped = mountTemplate({ ...baseProps, columns }, '<b v-if="column.key === \'age\'">{{ column.title }}</b>')
    await nextTick()
    hasControls(skipped)
    expect(texts(skipped)).toEqual(['Age'])

    // `text` is the whole header content
    const wrapped = mountTemplate({ ...baseProps, columns }, '<b><component :is="() => text" /></b>')
    await nextTick()
    hasControls(wrapped)
  })

  it('updates with the columns and the sort order', async () => {
    const columns = shallowRef(genColumns({ sorter, filters, onFilter }, ({ sortOrder }: any) => `Name ${sortOrder ?? 'none'}`))
    const wrapper = mount(() => h(Table as any, { ...baseProps, columns: columns.value }, {
      headerCell: ({ column }: any) => h('b', column.title),
    }))
    await nextTick()
    expect(texts(wrapper)).toEqual(['Name none', 'Age'])

    await wrapper.find('.ant-table-thead th').trigger('click')
    await nextTick()
    expect(texts(wrapper)).toEqual(['Name ascend', 'Age'])

    columns.value = genColumns({ sorter, filters, onFilter }, 'Full name')
    await nextTick()
    expect(texts(wrapper)).toEqual(['Full name', 'Age'])
  })

  it('passes the title to the `headerCell` of ConfigProvider', async () => {
    const wrapper = mount(() => h(ConfigProvider as any, {
      table: { headerCell: ({ column }: any) => `${column.title}!` },
    }, () => h(Table as any, { ...baseProps, columns: genColumns({ sorter, filters, onFilter }) })))
    await nextTick()
    expect(wrapper.findAll('.ant-table-thead th').map((node: any) => node.text()).filter(Boolean)).toEqual(['Name!', 'Age!'])
  })
})
