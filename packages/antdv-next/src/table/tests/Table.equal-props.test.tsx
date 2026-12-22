import { describe, expect, it } from 'vitest'
import { h, nextTick, reactive, ref } from 'vue'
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
})
