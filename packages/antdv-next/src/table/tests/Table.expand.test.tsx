import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { h, nextTick, ref } from 'vue'
import Table from '..'
import { resetWarned } from '../../_util/warning'
import ConfigProvider from '../../config-provider'
import { mount } from '/@tests/utils'

const columns = [
  { title: 'Name', dataIndex: 'name', key: 'name' },
  { title: 'Age', dataIndex: 'age', key: 'age' },
]

const data = [
  { key: '1', name: 'John', age: 32 },
  { key: '2', name: 'Jim', age: 42 },
  { key: '3', name: 'Joe', age: 22 },
]

describe('table expand', () => {
  beforeEach(() => {
    vi.useFakeTimers()
  })

  afterEach(() => {
    vi.clearAllTimers()
    vi.useRealTimers()
  })

  // ====================== expandedRowRender ======================
  it('should render expand icon when expandedRowRender slot is provided', () => {
    const wrapper = mount(Table, {
      props: { columns, dataSource: data, pagination: false },
      slots: {
        expandedRowRender: ({ record }: any) => h('p', `Details for ${record.name}`),
      },
    })
    expect(wrapper.findAll('.ant-table-row-expand-icon').length).toBe(3)
  })

  it('should react to an expandedRowRender slot registered after mount', async () => {
    const expanded = ref(false)
    const wrapper = mount(() => h(
      Table,
      {
        columns,
        dataSource: data,
        pagination: false,
        expandable: expanded.value ? { columnWidth: 48 } : undefined,
      },
      expanded.value
        ? { expandedRowRender: ({ record }: any) => h('p', { class: 'expanded-content' }, record.name) }
        : {},
    ))
    expect(wrapper.findAll('.ant-table-row-expand-icon').length).toBe(0)

    expanded.value = true
    await nextTick()
    expect(wrapper.findAll('.ant-table-row-expand-icon').length).toBe(3)

    await wrapper.find('.ant-table-row-expand-icon').trigger('click')
    await nextTick()
    expect(wrapper.find('.expanded-content').exists()).toBe(true)

    expanded.value = false
    await nextTick()
    expect(wrapper.findAll('.ant-table-row-expand-icon').length).toBe(0)
  })

  it('should update expanded rows when the expandedRowRender slot is replaced', async () => {
    const alternate = ref(false)
    // Same as `v-if` / `v-else` on two `#expandedRowRender` templates.
    const first = ({ record }: any) => h('p', { class: 'expanded-content' }, `first ${record.name}`)
    const second = ({ record }: any) => h('p', { class: 'expanded-content' }, `second ${record.name}`)
    const expandable = { defaultExpandedRowKeys: ['1', '2'] }
    let rowUpdates = 0
    const wrapper = mount(() => h(
      Table,
      { columns, dataSource: data, pagination: false, expandable },
      { expandedRowRender: alternate.value ? second : first },
    ), {
      global: {
        mixins: [{
          updated(this: any) {
            if (this.$options.name === 'TableBodyRow') {
              rowUpdates += 1
            }
          },
        }],
      },
    })
    const details = () => wrapper.findAll('.expanded-content').map(node => node.text())
    await nextTick()
    expect(details()).toEqual(['first John', 'first Jim'])
    rowUpdates = 0

    alternate.value = true
    await nextTick()
    expect(details()).toEqual(['second John', 'second Jim'])
    // The collapsed row doesn't depend on the slot.
    expect(rowUpdates).toBe(2)
  })

  it('should expand row when clicking expand icon', async () => {
    const wrapper = mount(Table, {
      props: { columns, dataSource: data, pagination: false },
      slots: {
        expandedRowRender: ({ record }: any) => h('p', { class: 'expanded-content' }, `Details for ${record.name}`),
      },
    })
    // Click first expand icon
    const expandIcon = wrapper.find('.ant-table-row-expand-icon')
    await expandIcon.trigger('click')
    await nextTick()
    expect(wrapper.find('.expanded-content').exists()).toBe(true)
    expect(wrapper.find('.expanded-content').text()).toBe('Details for John')
  })

  it('should toggle expand icon state on click', async () => {
    const wrapper = mount(Table, {
      props: { columns, dataSource: data, pagination: false },
      slots: {
        expandedRowRender: ({ record }: any) => h('p', { class: 'expanded-content' }, record.name),
      },
    })
    const expandIcon = wrapper.find('.ant-table-row-expand-icon')
    // Expand
    await expandIcon.trigger('click')
    await nextTick()
    expect(wrapper.find('.ant-table-row-expand-icon-expanded').exists()).toBe(true)
    // Collapse
    await wrapper.find('.ant-table-row-expand-icon-expanded').trigger('click')
    await nextTick()
    expect(wrapper.find('.ant-table-row-expand-icon-collapsed').exists()).toBe(true)
  })

  it('should support controlled expandedRowKeys', async () => {
    const expandedKeys = ref<string[]>(['1'])
    const wrapper = mount(() => (
      <Table
        columns={columns}
        dataSource={data}
        pagination={false}
        expandable={{ expandedRowKeys: expandedKeys.value }}
        v-slots={{
          expandedRowRender: ({ record }: any) => h('p', { class: 'expanded-content' }, record.name),
        }}
      />
    ))
    expect(wrapper.find('.expanded-content').exists()).toBe(true)
    expect(wrapper.find('.expanded-content').text()).toBe('John')

    // When collapsing, the expand icon state changes even if DOM is retained for animation
    expandedKeys.value = []
    await nextTick()
    // Verify the expand icon reverts to collapsed state
    expect(wrapper.find('.ant-table-row-expand-icon-expanded').exists()).toBe(false)
  })

  it('should force render expanded rows before expansion', () => {
    const wrapper = mount(Table, {
      props: {
        columns,
        dataSource: [data[0]],
        pagination: false,
        expandable: { forceRender: true },
      },
      slots: {
        expandedRowRender: ({ record }: any) => h('p', { class: 'expanded-content' }, record.name),
      },
    })

    const expandedRow = wrapper.find('.ant-table-expanded-row')
    expect(expandedRow.exists()).toBe(true)
    expect(expandedRow.element).toHaveStyle({ display: 'none' })
    expect(wrapper.find('.expanded-content').text()).toBe('John')
  })

  it('should not render expanded rows without forceRender', () => {
    const wrapper = mount(Table, {
      props: {
        columns,
        dataSource: [data[0]],
        pagination: false,
      },
      slots: {
        expandedRowRender: ({ record }: any) => h('p', { class: 'expanded-content' }, record.name),
      },
    })

    expect(wrapper.find('.ant-table-expanded-row').exists()).toBe(false)
    expect(wrapper.find('.expanded-content').exists()).toBe(false)
  })

  it('should support defaultExpandedRowKeys', () => {
    const wrapper = mount(Table, {
      props: {
        columns,
        dataSource: data,
        pagination: false,
        expandable: { defaultExpandedRowKeys: ['2'] },
      },
      slots: {
        expandedRowRender: ({ record }: any) => h('p', { class: 'expanded-content' }, record.name),
      },
    })
    expect(wrapper.find('.expanded-content').text()).toBe('Jim')
  })

  it('table-demo-expand-sticky should not include expanded rows in rowSpan hover range', async () => {
    const expandStickyColumns = [
      {
        title: 'Team',
        dataIndex: 'team',
        key: 'team',
        onCell: (_record: any, index = 0) => index % 2 === 0 ? { rowSpan: 2 } : { rowSpan: 0 },
        width: 100,
      },
      Table.EXPAND_COLUMN,
      { title: 'Name', dataIndex: 'name', key: 'name', width: 150 },
      { title: 'Age', dataIndex: 'age', key: 'age' },
      { title: 'Address', dataIndex: 'address', key: 'address' },
    ]
    const expandStickyData = [
      { key: '1', team: 'Team A', name: 'John Brown', age: 32, address: 'New York No. 1 Lake Park', description: 'John details' },
      { key: '2', team: 'Team A', name: 'Jim Green', age: 42, address: 'London No. 1 Lake Park', description: 'Jim details' },
      { key: '3', team: 'Team B', name: 'Not Expandable', age: 29, address: 'Jiangsu No. 1 Lake Park', description: 'This not expandable' },
      { key: '4', team: 'Team B', name: 'Joe Black', age: 32, address: 'Sydney No. 1 Lake Park', description: 'Joe details' },
    ]

    const wrapper = mount(Table, {
      props: {
        columns: expandStickyColumns,
        dataSource: expandStickyData,
        bordered: true,
        pagination: false,
        expandable: { defaultExpandedRowKeys: ['1'], expandedRowOffset: 3 },
      },
      slots: {
        expandedRowRender: ({ record }: any) => h('div', { class: 'expanded-content' }, record.description),
      },
    })

    expect(wrapper.find('.expanded-content').text()).toBe('John details')

    const firstRow = wrapper.find('tbody tr[data-row-key="1"]')
    const secondRow = wrapper.find('tbody tr[data-row-key="2"]')
    const thirdRow = wrapper.find('tbody tr[data-row-key="3"]')
    const teamACell = firstRow.findAll('td').find(cell => cell.text() === 'Team A')

    expect(teamACell).toBeTruthy()
    expect(teamACell!.attributes('rowspan')).toBe('3')

    await teamACell!.trigger('mouseenter')
    await nextTick()

    expect(firstRow.findAll('td').some(cell => cell.classes().includes('ant-table-cell-row-hover'))).toBe(true)
    expect(secondRow.findAll('td').some(cell => cell.classes().includes('ant-table-cell-row-hover'))).toBe(true)
    expect(thirdRow.findAll('td').some(cell => cell.classes().includes('ant-table-cell-row-hover'))).toBe(false)
  })

  it('should not hover previous offset cells when moving into the next grouped row', async () => {
    const hoverColumns = [
      {
        title: 'Team',
        dataIndex: 'team',
        key: 'team',
        onCell: (_record: any, index = 0) => index % 2 === 0 ? { rowSpan: 2 } : { rowSpan: 0 },
      },
      Table.EXPAND_COLUMN,
      { title: 'Name', dataIndex: 'name', key: 'name' },
      { title: 'Age', dataIndex: 'age', key: 'age' },
      { title: 'Address', dataIndex: 'address', key: 'address' },
    ]
    const hoverData = [
      { key: '1', team: 'Team A', name: 'John Brown', age: 32, address: 'New York No. 1 Lake Park', description: 'John details' },
      { key: '2', team: 'Team A', name: 'Jim Green', age: 42, address: 'London No. 1 Lake Park', description: 'Jim details' },
      { key: '3', team: 'Team B', name: 'Not Expandable', age: 29, address: 'Jiangsu No. 1 Lake Park', description: 'This not expandable' },
      { key: '4', team: 'Team B', name: 'Joe Black', age: 32, address: 'Sydney No. 1 Lake Park', description: 'Joe details' },
    ]

    const wrapper = mount(Table, {
      props: {
        columns: hoverColumns,
        dataSource: hoverData,
        pagination: false,
        expandable: { defaultExpandedRowKeys: ['1', '2', '3', '4'], expandedRowOffset: 3 },
      },
      slots: {
        expandedRowRender: ({ record }: any) => h('div', { class: 'expanded-content' }, record.description),
      },
    })

    const allBodyCells = wrapper.findAll('tbody td')
    const teamACell = allBodyCells.find(cell => cell.text() === 'Team A')
    const jimNameCell = allBodyCells.find(cell => cell.text() === 'Jim Green')
    const notExpandableAgeCell = allBodyCells.find(cell => cell.text() === '29')

    expect(teamACell).toBeTruthy()
    expect(jimNameCell).toBeTruthy()
    expect(notExpandableAgeCell).toBeTruthy()

    await notExpandableAgeCell!.trigger('mouseenter')
    await nextTick()

    expect(notExpandableAgeCell!.classes()).toContain('ant-table-cell-row-hover')
    expect(teamACell!.classes()).not.toContain('ant-table-cell-row-hover')
    expect(jimNameCell!.classes()).not.toContain('ant-table-cell-row-hover')
  })

  it('should support defaultExpandAllRows', () => {
    const wrapper = mount(Table, {
      props: {
        columns,
        dataSource: data,
        pagination: false,
        expandable: { defaultExpandAllRows: true },
      },
      slots: {
        expandedRowRender: ({ record }: any) => h('p', { class: 'expanded-content' }, record.name),
      },
    })
    expect(wrapper.findAll('.expanded-content')).toHaveLength(3)
  })

  it('should have correct aria labels on expand icon', () => {
    const wrapper = mount(Table, {
      props: { columns, dataSource: data, pagination: false },
      slots: {
        expandedRowRender: ({ record }: any) => h('p', record.name),
      },
    })
    const icon = wrapper.find('.ant-table-row-expand-icon')
    expect(icon.attributes('aria-expanded')).toBe('false')
    expect(icon.attributes('aria-label')).toBeDefined()
  })

  it('should mark expand icon as spaced when row is not expandable', () => {
    const wrapper = mount(Table, {
      props: {
        columns,
        dataSource: data,
        pagination: false,
        expandable: {
          rowExpandable: (record: any) => record.name === 'John',
        },
      },
      slots: {
        expandedRowRender: ({ record }: any) => h('p', record.name),
      },
    })
    // John is expandable, others have spaced icon
    const spacedIcons = wrapper.findAll('.ant-table-row-expand-icon-spaced')
    expect(spacedIcons.length).toBe(2)
  })

  // ====================== Tree Data ======================
  it('should support tree data (children)', () => {
    const treeData = [
      {
        key: '1',
        name: 'John',
        age: 32,
        children: [
          { key: '1-1', name: 'John Jr', age: 5 },
        ],
      },
      { key: '2', name: 'Jim', age: 42 },
    ]
    const wrapper = mount(Table, {
      props: { columns, dataSource: treeData, pagination: false },
    })
    // Should auto detect nest expand type and show expand icons
    expect(wrapper.find('.ant-table-row-expand-icon').exists()).toBe(true)
  })

  it('should expand tree data on click', async () => {
    const treeData = [
      {
        key: '1',
        name: 'John',
        age: 32,
        children: [
          { key: '1-1', name: 'John Jr', age: 5 },
        ],
      },
    ]
    const wrapper = mount(Table, {
      props: { columns, dataSource: treeData, pagination: false },
    })
    expect(wrapper.findAll('tbody tr')).toHaveLength(1)
    await wrapper.find('.ant-table-row-expand-icon').trigger('click')
    await nextTick()
    expect(wrapper.findAll('tbody tr')).toHaveLength(2)
  })

  it('should support custom childrenColumnName', async () => {
    const treeData = [
      {
        key: '1',
        name: 'John',
        age: 32,
        subItems: [
          { key: '1-1', name: 'John Jr', age: 5 },
        ],
      },
    ]
    const wrapper = mount(Table, {
      props: {
        columns,
        dataSource: treeData,
        pagination: false,
        expandable: { childrenColumnName: 'subItems' },
      },
    })
    expect(wrapper.find('.ant-table-row-expand-icon').exists()).toBe(true)
    await wrapper.find('.ant-table-row-expand-icon').trigger('click')
    await nextTick()
    expect(wrapper.findAll('tbody tr')).toHaveLength(2)
  })

  // ====================== Custom Expand Icon ======================
  it('should support custom expandIcon slot', () => {
    const wrapper = mount(Table, {
      props: { columns, dataSource: data, pagination: false },
      slots: {
        expandedRowRender: ({ record }: any) => h('p', record.name),
        expandIcon: ({ expanded, onExpand, record }: any) =>
          h('span', {
            class: 'custom-expand-icon',
            onClick: (e: MouseEvent) => onExpand(record, e),
          }, expanded ? '-' : '+'),
      },
    })
    expect(wrapper.find('.custom-expand-icon').exists()).toBe(true)
    expect(wrapper.find('.custom-expand-icon').text()).toBe('+')
  })

  // ====================== showExpandColumn ======================
  it('should hide expand column when showExpandColumn=false', () => {
    const wrapper = mount(Table, {
      props: {
        columns,
        dataSource: data,
        pagination: false,
        expandable: { showExpandColumn: false },
      },
      slots: {
        expandedRowRender: ({ record }: any) => h('p', record.name),
      },
    })
    expect(wrapper.find('.ant-table-row-expand-icon').exists()).toBe(false)
  })

  // ====================== indentSize ======================
  it('should support custom indentSize for tree data', async () => {
    const treeData = [
      {
        key: '1',
        name: 'John',
        age: 32,
        children: [
          { key: '1-1', name: 'John Jr', age: 5 },
        ],
      },
    ]
    const wrapper = mount(Table, {
      props: {
        columns,
        dataSource: treeData,
        pagination: false,
        indentSize: 30,
        expandable: { defaultExpandAllRows: true },
      },
    })
    // With defaultExpandAllRows, child row should be visible
    expect(wrapper.findAll('tbody tr')).toHaveLength(2)
    // The child row (indent level 1) should have padding-left = 1 * indentSize = 30px
    const rows = wrapper.findAll('tbody tr')
    const childRow = rows[1]!
    const indentCell = childRow.find('.ant-table-row-indent')
    if (indentCell.exists()) {
      expect(indentCell.attributes('style')).toContain('padding-left: 30px')
    }
  })

  // ====================== expandedRowClassName ======================
  it('should support expandedRowClassName', async () => {
    const wrapper = mount(Table, {
      props: {
        columns,
        dataSource: data,
        pagination: false,
        expandable: { defaultExpandedRowKeys: ['1'], expandedRowClassName: () => 'custom-expanded-row' },
      },
      slots: {
        expandedRowRender: ({ record }: any) => h('p', record.name),
      },
    })
    expect(wrapper.find('.custom-expanded-row').exists()).toBe(true)
  })

  // ====================== Emit update:expandedRowKeys ======================
  it('should emit update:expandedRowKeys when expanding', async () => {
    const onUpdate = vi.fn()
    const wrapper = mount(Table, {
      props: {
        'columns': columns,
        'dataSource': data,
        'pagination': false,
        'onUpdate:expandedRowKeys': onUpdate,
      },
      slots: {
        expandedRowRender: ({ record }: any) => h('p', record.name),
      },
    })
    await wrapper.find('.ant-table-row-expand-icon').trigger('click')
    await nextTick()
    expect(onUpdate).toHaveBeenCalled()
  })

  // ====================== Expand all ======================
  describe('expand all', () => {
    const expandedRowRender = () => h('div', 'Expanded content')
    const deprecatedWarning = 'Warning: [antd: Table] `expandable.expandIcon` is deprecated. Please use `components.ExpandIcon` instead.'
    let errSpy: ReturnType<typeof vi.spyOn>

    beforeEach(() => {
      resetWarned()
      errSpy = vi.spyOn(console, 'error').mockImplementation(() => {})
    })

    afterEach(() => {
      errSpy.mockRestore()
    })

    it('expands and collapses all tree levels without sorting the column', async () => {
      const onChange = vi.fn()
      const wrapper = mount(() => (
        <Table
          columns={[{ title: 'Name', dataIndex: 'name', sorter: true }]}
          dataSource={[{
            key: 'root',
            name: 'Root',
            children: [{ key: 'parent', name: 'Parent', children: data }],
          }]}
          classes={{ header: { cell: 'tree-header' } }}
          expandable={{ showExpandAll: true }}
          onChange={onChange}
        />
      ))

      const header = wrapper.find('thead th')
      const getExpandAll = () => header.find('button.ant-table-row-expand-icon')
      expect(header.classes()).toContain('tree-header')
      expect(getExpandAll().attributes('aria-label')).toBe('Expand all rows')
      expect(getExpandAll().element).toBe(header.element.firstElementChild)

      await getExpandAll().trigger('keydown', { key: 'Enter', keyCode: 13 })
      await getExpandAll().trigger('click')
      expect(wrapper.find('tbody').text()).toContain('Jim')

      expect(getExpandAll().attributes('aria-label')).toBe('Collapse all rows')
      await getExpandAll().trigger('click')
      expect(wrapper.find('tbody').text()).not.toContain('Jim')
      expect(onChange).not.toHaveBeenCalled()

      // The cell itself and the sorter area still sort
      await header.trigger('keydown', { key: 'Enter', keyCode: 13 })
      expect(onChange).toHaveBeenCalledTimes(1)
      await header.find('.ant-table-column-sorters').trigger('keydown', { key: 'Enter', keyCode: 13 })
      expect(onChange).toHaveBeenCalledTimes(2)
      await header.find('.ant-table-column-title').trigger('click')
      expect(onChange).toHaveBeenCalledTimes(3)
    })

    it('expands and collapses all rows on the current page', async () => {
      const onExpandAll = vi.fn()
      const onExpandedRowsChange = vi.fn()
      const columnTitle = vi.fn(({ expandIcon }: any) => (
        <div class="expand-column-title">
          {expandIcon}
          <span>Details</span>
        </div>
      ))
      const wrapper = mount(() => (
        <Table
          columns={columns}
          dataSource={data}
          locale={{ collapseAll: 'Collapse current page', expandAll: 'Expand current page' }}
          pagination={{ pageSize: 2 }}
          expandable={{
            columnTitle,
            expandedRowRender,
            onExpandAll,
            onExpandedRowsChange,
            showExpandAll: true,
          }}
        />
      ))

      const getExpandAllIcon = () => wrapper.find('thead .ant-table-row-expand-icon')
      expect(columnTitle).toHaveBeenCalledWith({ expandIcon: expect.anything() })
      expect(wrapper.find('.expand-column-title').text()).toContain('Details')
      expect(getExpandAllIcon().attributes('aria-label')).toBe('Expand current page')
      expect(getExpandAllIcon().attributes('aria-expanded')).toBe('false')
      expect(getExpandAllIcon().classes()).toContain('ant-table-row-expand-icon-collapsed')

      await getExpandAllIcon().trigger('click')
      expect(getExpandAllIcon().attributes('aria-label')).toBe('Collapse current page')
      expect(getExpandAllIcon().attributes('aria-expanded')).toBe('true')
      expect(getExpandAllIcon().classes()).toContain('ant-table-row-expand-icon-expanded')
      expect(wrapper.findAll('.ant-table-expanded-row')).toHaveLength(2)
      expect(onExpandAll).toHaveBeenLastCalledWith(true)
      expect(onExpandedRowsChange).toHaveBeenLastCalledWith(['1', '2'])

      await getExpandAllIcon().trigger('click')
      expect(getExpandAllIcon().attributes('aria-expanded')).toBe('false')
      expect(onExpandAll).toHaveBeenLastCalledWith(false)
      expect(onExpandedRowsChange).toHaveBeenLastCalledWith([])
      expect(errSpy).not.toHaveBeenCalled()
    })

    it.each([false, true])('uses components.ExpandIcon with legacy icon: %s', async (withLegacyIcon) => {
      const CustomExpandIcon = ({ type, record, expanded, expandable, onClick }: any) => (
        <button
          type="button"
          class={type === 'all' ? 'custom-expand-all-icon' : 'custom-expand-row-icon'}
          data-record-key={type === 'row' ? record.key : undefined}
          aria-expanded={expanded}
          disabled={!expandable}
          onClick={onClick}
        />
      )
      const wrapper = mount(() => (
        <Table
          columns={columns}
          dataSource={data.slice(0, 2)}
          pagination={false}
          components={{ ExpandIcon: CustomExpandIcon }}
          expandable={{
            expandedRowRender,
            expandIcon: withLegacyIcon ? () => <span class="legacy-expand-icon" /> : undefined,
            showExpandAll: true,
          }}
        />
      ))

      expect(wrapper.find('thead .custom-expand-all-icon').exists()).toBe(true)
      expect(wrapper.findAll('tbody .custom-expand-row-icon')).toHaveLength(2)
      expect(wrapper.find('.legacy-expand-icon').exists()).toBe(false)

      await wrapper.find('.custom-expand-all-icon').trigger('click')
      expect(wrapper.findAll('.ant-table-expanded-row')).toHaveLength(2)

      if (withLegacyIcon) {
        expect(errSpy).toHaveBeenCalledWith(deprecatedWarning)
      }
      else {
        expect(errSpy).not.toHaveBeenCalled()
      }
    })

    it('keeps expandable.expandIcon as a row-only fallback', async () => {
      const wrapper = mount(() => (
        <Table
          columns={columns}
          dataSource={data.slice(0, 2)}
          pagination={false}
          expandable={{
            expandedRowRender,
            expandIcon: ({ onExpand, record }: any) => (
              <button
                type="button"
                class="legacy-expand-icon"
                onClick={(event: MouseEvent) => onExpand(record, event)}
              />
            ),
            showExpandAll: true,
          }}
        />
      ))

      expect(wrapper.find('thead .ant-table-row-expand-icon').exists()).toBe(true)
      expect(wrapper.find('thead .legacy-expand-icon').exists()).toBe(false)
      expect(wrapper.findAll('tbody .legacy-expand-icon')).toHaveLength(2)
      expect(errSpy).toHaveBeenCalledWith(deprecatedWarning)

      await wrapper.find('tbody .legacy-expand-icon').trigger('click')
      expect(wrapper.findAll('.ant-table-expanded-row')).toHaveLength(1)
    })

    it('uses ConfigProvider expandable.expandIcon for rows', async () => {
      const wrapper = mount(() => (
        <ConfigProvider
          table={{
            expandable: {
              expandIcon: ({ onExpand, record }: any) => (
                <button type="button" class="config-expand-icon" onClick={(e: MouseEvent) => onExpand(record, e)} />
              ),
            },
          }}
        >
          <Table columns={columns} dataSource={data.slice(0, 2)} pagination={false} expandable={{ expandedRowRender }} />
        </ConfigProvider>
      ))

      expect(wrapper.findAll('tbody .config-expand-icon')).toHaveLength(2)
      await wrapper.find('tbody .config-expand-icon').trigger('click')
      expect(wrapper.findAll('.ant-table-expanded-row')).toHaveLength(1)
      expect(errSpy).not.toHaveBeenCalled()
    })

    it('keeps expand-all icon when aria props re-apply the scroll header table', () => {
      const wrapper = mount(() => (
        <Table
          aria-label="Users"
          columns={columns}
          dataSource={data}
          pagination={false}
          scroll={{ y: 100 }}
          expandable={{ expandedRowRender, showExpandAll: true }}
        />
      ))

      expect(wrapper.find('.ant-table-header table').attributes('aria-label')).toBe('Users')
      expect(wrapper.find('thead .ant-table-row-expand-icon').attributes('aria-label')).toBe('Expand all rows')
    })

    it('renders a spaced header icon when no rows are expandable', () => {
      const wrapper = mount(() => (
        <Table
          columns={columns}
          dataSource={data.slice(0, 1)}
          expandable={{
            expandedRowRender,
            rowExpandable: () => false,
            showExpandAll: true,
          }}
        />
      ))

      expect(
        wrapper.find('thead span.ant-table-row-expand-icon.ant-table-row-expand-icon-spaced').exists(),
      ).toBe(true)
      expect(wrapper.find('thead button.ant-table-row-expand-icon').exists()).toBe(false)
    })
  })
})
