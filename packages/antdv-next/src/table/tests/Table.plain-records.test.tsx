import { describe, expect, it } from 'vitest'
import { h, nextTick, shallowRef } from 'vue'
import Table from '..'
import { mount } from '/@tests/utils'

// Plain records (e.g. `shallowRef` data) changed in place before the data array is replaced,
// as when loading tree children lazily: the rows must still update.

const columns = [{ title: 'Name', dataIndex: 'name', key: 'name' }]

function setup(records: Record<string, any>[], props: Record<string, any> = {}, slots: Record<string, any> = {}) {
  const dataSource = shallowRef(records)
  const wrapper = mount(() => h(Table, { columns, dataSource: dataSource.value, pagination: false, ...props }, slots))
  const replaceData = async () => {
    dataSource.value = [...dataSource.value]
    await nextTick()
  }
  return { wrapper, replaceData }
}

describe('table with plain records changed in place', () => {
  it('shows the expand icon of a row that was given children', async () => {
    const john: Record<string, any> = { key: '1', name: 'John' }
    const records = [john, { key: '2', name: 'Jim', children: [{ key: '2-1', name: 'Child' }] }]
    const { wrapper, replaceData } = setup(records)
    const expandIcons = () => wrapper.findAll('.ant-table-row-expand-icon:not(.ant-table-row-expand-icon-spaced)').length
    expect(expandIcons()).toBe(1)

    john.children = [{ key: '1-1', name: 'Loaded' }]
    await replaceData()
    expect(expandIcons()).toBe(2)
  })

  it('updates the content of an expanded row', async () => {
    const john: Record<string, any> = { key: '1', name: 'John' }
    const { wrapper, replaceData } = setup(
      [john, { key: '2', name: 'Jim' }],
      { expandable: { defaultExpandAllRows: true } },
      { expandedRowRender: ({ record }: any) => h('span', { class: 'detail' }, record.name) },
    )
    expect(wrapper.findAll('.detail').map(node => node.text())).toEqual(['John', 'Jim'])

    john.name = 'Changed'
    await replaceData()
    expect(wrapper.findAll('.detail').map(node => node.text())).toEqual(['Changed', 'Jim'])
  })

  it('evaluates rowExpandable again', async () => {
    const john: Record<string, any> = { key: '1', name: 'John' }
    const { wrapper, replaceData } = setup([john, { key: '2', name: 'Jim' }], {
      expandable: {
        rowExpandable: (record: any) => !record.locked,
        expandedRowRender: (record: any) => record.name,
      },
    })
    expect(wrapper.findAll('.ant-table-row-expand-icon-spaced').length).toBe(0)

    john.locked = true
    await replaceData()
    expect(wrapper.findAll('.ant-table-row-expand-icon-spaced').length).toBe(1)
  })

  it('updates the class of an expanded row', async () => {
    const john: Record<string, any> = { key: '1', name: 'John' }
    const { wrapper, replaceData } = setup([john, { key: '2', name: 'Jim' }], {
      expandable: {
        defaultExpandAllRows: true,
        expandedRowRender: (record: any) => record.name,
        expandedRowClassName: (record: any) => (record.highlight ? 'highlight-row' : ''),
      },
    })
    expect(wrapper.findAll('.ant-table-expanded-row.highlight-row').length).toBe(0)

    john.highlight = true
    await replaceData()
    expect(wrapper.findAll('.ant-table-expanded-row.highlight-row').length).toBe(1)
  })
})
