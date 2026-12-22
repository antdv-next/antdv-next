import { describe, expect, it } from 'vitest'
import { h, nextTick, reactive, ref, shallowRef } from 'vue'
import Table from '..'
import { mount } from '/@tests/utils'

const columns = [
  { title: 'Name', dataIndex: 'name', key: 'name', sorter: (a: any, b: any) => a.age - b.age },
  { title: 'Age', dataIndex: 'age', key: 'age' },
]
const dataSource = Array.from({ length: 5 }, (_, index) => ({ key: index, name: `name ${index}`, age: index }))

async function setup(getProps: () => any, slots: any = {}) {
  const tick = ref(0)
  const updates = { rows: 0, headerCells: 0 }
  const wrapper = mount(() => h(Table, { columns, dataSource, 'pagination': false, 'data-tick': tick.value, ...getProps() }, slots), {
    global: {
      mixins: [{
        updated(this: any) {
          const name = this.$options.name
          if (name === 'TableBodyRow') {
            updates.rows += 1
          }
          else if (name === 'TableCell' && this.$props.rowType === 'header') {
            updates.headerCells += 1
          }
        },
      }],
    },
  })
  await nextTick()
  await nextTick()
  Object.assign(updates, { rows: 0, headerCells: 0 })
  return {
    wrapper,
    updates,
    renderParent: () => {
      tick.value += 1
      return nextTick()
    },
  }
}

describe('table props that are created again by the parent', () => {
  it.each<[string, () => any]>([
    ['locale', () => ({ locale: { emptyText: 'Nothing', triggerAsc: 'Sort' } })],
    ['classes', () => ({ classes: { root: 'root', body: { cell: 'cell' }, header: { cell: 'cell' } } })],
    ['classes function', () => ({ classes: () => ({ body: { cell: 'cell' } }) })],
    ['styles', () => ({ styles: { root: { color: 'red' }, body: { cell: { color: 'red' } } } })],
    ['showSorterTooltip', () => ({ showSorterTooltip: { target: 'sorter-icon' } })],
  ])('does not render rows or header cells for an equal %s', async (_, getProps) => {
    const { updates, renderParent } = await setup(getProps)
    await renderParent()
    expect(updates).toEqual({ rows: 0, headerCells: 0 })
  })

  it('applies changed values', async () => {
    let color = 'red'
    const { wrapper, renderParent } = await setup(() => ({
      classes: { body: { cell: `cell-${color}` } },
      styles: { body: { cell: { color } } },
      locale: { selectionAll: color, triggerAsc: color },
      rowSelection: { },
    }))
    color = 'blue'
    await renderParent()
    const cell = wrapper.find('tbody td')
    expect(cell.classes()).toContain('cell-blue')
    expect(cell.attributes('style')).toContain('blue')
  })

  it('applies styles changed in place', async () => {
    const cell = reactive({ color: 'red' })
    const plainCell = { color: 'red' }
    const first = await setup(() => ({ styles: { body: { cell } } }))
    const second = await setup(() => ({ styles: { body: { cell: plainCell } } }))
    cell.color = 'blue'
    await nextTick()
    expect(first.wrapper.find('tbody td').attributes('style')).toContain('blue')

    plainCell.color = 'blue'
    await second.renderParent()
    expect(second.wrapper.find('tbody td').attributes('style')).toContain('blue')
  })

  it.each<[string, (text: () => string) => any, ((text: () => string) => any)?]>([
    ['expandedRowRender', text => ({ expandable: { defaultExpandAllRows: true, expandedRowRender: text } })],
    ['onCell', text => ({ columns: [{ ...columns[0], onCell: () => ({ title: text() }) }] })],
    ['#headerCell', () => ({}), text => ({ headerCell: text })],
  ])('runs %s again, which may read plain state', async (_, getProps, getSlots) => {
    let count = 1
    const text = () => `count ${count}`
    const props = getProps(text)
    const { wrapper, renderParent } = await setup(() => ({ ...props, locale: {}, classes: { body: {} } }), getSlots?.(text))
    count = 2
    await renderParent()
    expect(wrapper.html()).toContain('count 2')
    expect(wrapper.html()).not.toContain('count 1')
  })

  it.each<[string, (records: any[]) => any]>([
    ['plain', shallowRef],
    ['reactive', ref],
  ])('does not render the other rows when a row is added to %s tree data', async (_, createData) => {
    const data = createData(dataSource.map(record => ({ ...record, children: [{ ...record, key: `child-${record.key}` }] })))
    const { wrapper, updates } = await setup(() => ({ dataSource: data.value }))
    data.value = [...data.value, { key: 5, name: 'name 5', age: 5 }]
    await nextTick()
    expect(wrapper.findAll('tbody tr').length).toBe(6)
    expect(updates).toEqual({ rows: 0, headerCells: 0 })
  })

  // Columns and records are often plain constants, and the parent render that follows a change
  // in place is all that tells about it
  describe.each<[string, () => any]>([
    ['rowSelection', () => ({ rowSelection: { selectedRowKeys: [1] } })],
    ['locale', () => ({ locale: { triggerAsc: 'Sort' } })],
    ['classes', () => ({ classes: { root: 'root' } })],
    ['styles', () => ({ styles: { root: { color: 'red' } } })],
    ['showSorterTooltip', () => ({ showSorterTooltip: { target: 'sorter-icon' } })],
  ])('with an equal %s', (_, getProps) => {
    it('shows columns that were changed in place', async () => {
      const plainColumns: any[] = columns.map(column => ({ ...column }))
      const { wrapper, renderParent } = await setup(() => ({ columns: plainColumns, ...getProps() }))
      plainColumns[0].title = 'Changed'
      plainColumns[1].className = 'changed'
      await renderParent()
      expect(wrapper.find('thead').text()).toContain('Changed')
      expect(wrapper.findAll('.changed').length).toBe(6)
    })

    it('shows the expand icon of a record that was given children', async () => {
      const records: any[] = dataSource.map(record => ({ ...record }))
      records[0].children = [{ key: 'first', name: 'first' }]
      const { wrapper, renderParent } = await setup(() => ({ dataSource: records, ...getProps() }))
      const icons = () => wrapper.findAll('.ant-table-row-expand-icon-collapsed').length
      expect(icons()).toBe(1)
      records[1].children = [{ key: 'second', name: 'second' }]
      await renderParent()
      expect(icons()).toBe(2)
    })
  })
})
