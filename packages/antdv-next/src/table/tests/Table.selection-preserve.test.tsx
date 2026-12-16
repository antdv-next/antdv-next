import { afterEach, describe, expect, it, vi } from 'vitest'
import { nextTick } from 'vue'
import Table from '..'
import { mount } from '/@tests/utils'

const columns = [{ title: 'Name', dataIndex: 'name' }]
const firstPage = [{ key: '1', name: 'Order 1', amount: 100 }]
const secondPage = [{ key: '2', name: 'Order 2', amount: 200 }]

describe('table preserved selection records', () => {
  describe.each(['selectedRowKeys', 'defaultSelectedRowKeys'] as const)('%s', (keyProp) => {
    it.each([false, true])('preserves initial records when data is loaded later: %s', async (loadLater) => {
      const onChange = vi.fn()
      const wrapper = mount(Table, {
        props: {
          columns,
          dataSource: loadLater ? [] : firstPage,
          pagination: false,
          rowSelection: {
            [keyProp]: ['1'],
            preserveSelectedRowKeys: true,
            onChange,
          },
        },
      })
      if (loadLater) {
        await wrapper.setProps({ dataSource: firstPage })
      }
      expect(wrapper.findAll('tbody tr.ant-table-row-selected')).toHaveLength(1)

      await wrapper.setProps({ dataSource: secondPage })
      expect(onChange).not.toHaveBeenCalled()
      await wrapper.get('tbody input[type="checkbox"]').setValue(true)

      expect(onChange).toHaveBeenLastCalledWith(
        ['1', '2'],
        [firstPage[0], secondPage[0]],
        { type: 'single' },
      )
      wrapper.unmount()
    })

    it('preserves initial records when selecting all on another page', async () => {
      const onChange = vi.fn()
      const wrapper = mount(Table, {
        props: {
          columns,
          dataSource: firstPage,
          pagination: false,
          rowSelection: {
            [keyProp]: ['1'],
            preserveSelectedRowKeys: true,
            onChange,
          },
        },
      })
      await wrapper.setProps({ dataSource: secondPage })
      await wrapper.get('thead input[type="checkbox"]').setValue(true)

      expect(onChange).toHaveBeenLastCalledWith(
        ['1', '2'],
        [firstPage[0], secondPage[0]],
        { type: 'all' },
      )
      wrapper.unmount()
    })
  })

  it('caches existing selections when preservation is enabled', async () => {
    const onChange = vi.fn()
    const rowSelection = { selectedRowKeys: ['1'], preserveSelectedRowKeys: false, onChange }
    const wrapper = mount(Table, {
      props: { columns, dataSource: firstPage, pagination: false, rowSelection },
    })
    await wrapper.setProps({ rowSelection: { ...rowSelection, preserveSelectedRowKeys: true } })
    await wrapper.setProps({ dataSource: secondPage })
    await wrapper.get('tbody input[type="checkbox"]').setValue(true)

    expect(onChange).toHaveBeenLastCalledWith(
      ['1', '2'],
      [firstPage[0], secondPage[0]],
      { type: 'single' },
    )
    wrapper.unmount()
  })

  it('keeps the latest loaded record before it leaves the current page', async () => {
    const onChange = vi.fn()
    const refreshedOrder = { ...firstPage[0], amount: 150 }
    const wrapper = mount(Table, {
      props: {
        columns,
        dataSource: firstPage,
        pagination: false,
        rowSelection: { preserveSelectedRowKeys: true, onChange },
      },
    })
    await wrapper.get('tbody input[type="checkbox"]').setValue(true)
    await wrapper.setProps({ dataSource: [refreshedOrder] })
    await wrapper.setProps({ dataSource: secondPage })
    await wrapper.get('tbody input[type="checkbox"]').setValue(true)

    expect(onChange).toHaveBeenLastCalledWith(
      ['1', '2'],
      [refreshedOrder, secondPage[0]],
      { type: 'single' },
    )
    wrapper.unmount()
  })

  it('keeps records selected by clicking before changing pages', async () => {
    const onChange = vi.fn()
    const wrapper = mount(Table, {
      props: {
        columns,
        dataSource: firstPage,
        pagination: false,
        rowSelection: { preserveSelectedRowKeys: true, onChange },
      },
    })
    await wrapper.get('tbody input[type="checkbox"]').setValue(true)
    await wrapper.setProps({ dataSource: secondPage })
    await wrapper.get('tbody input[type="checkbox"]').setValue(true)

    expect(onChange).toHaveBeenLastCalledWith(
      ['1', '2'],
      [firstPage[0], secondPage[0]],
      { type: 'single' },
    )
    wrapper.unmount()
  })

  it('does not preserve missing records when preservation is disabled', async () => {
    const onChange = vi.fn()
    const wrapper = mount(Table, {
      props: {
        columns,
        dataSource: firstPage,
        pagination: false,
        rowSelection: { defaultSelectedRowKeys: ['1'], preserveSelectedRowKeys: false, onChange },
      },
    })
    await wrapper.setProps({ dataSource: secondPage })
    await wrapper.get('tbody input[type="checkbox"]').setValue(true)

    expect(onChange).toHaveBeenLastCalledWith(['2'], secondPage, { type: 'single' })
    wrapper.unmount()
  })

  it('does not restore records that have been deselected', async () => {
    const onChange = vi.fn()
    const wrapper = mount(Table, {
      props: {
        columns,
        dataSource: firstPage,
        pagination: false,
        rowSelection: { defaultSelectedRowKeys: ['1'], preserveSelectedRowKeys: true, onChange },
      },
    })
    await wrapper.get('tbody input[type="checkbox"]').setValue(false)
    await wrapper.setProps({ dataSource: secondPage })
    await wrapper.get('tbody input[type="checkbox"]').setValue(true)

    expect(onChange).toHaveBeenLastCalledWith(['2'], secondPage, { type: 'single' })
    wrapper.unmount()
  })

  it('supports initially selected tree rows before the data has loaded', async () => {
    const onChange = vi.fn()
    const wrapper = mount(Table, {
      props: {
        columns,
        dataSource: [],
        pagination: false,
        rowSelection: {
          selectedRowKeys: ['1'],
          checkStrictly: false,
          preserveSelectedRowKeys: true,
          onChange,
        },
      },
    })
    await wrapper.setProps({ dataSource: firstPage })
    expect(wrapper.findAll('tbody tr.ant-table-row-selected')).toHaveLength(1)
    await wrapper.setProps({ dataSource: secondPage })
    await wrapper.get('tbody input[type="checkbox"]').setValue(true)

    expect(onChange).toHaveBeenLastCalledWith(
      ['1', '2'],
      [firstPage[0], secondPage[0]],
      { type: 'single' },
    )
    wrapper.unmount()
  })

  it('passes preserved records to select callbacks', async () => {
    const onSelect = vi.fn()
    const onSelectMultiple = vi.fn()
    const onSelectAll = vi.fn()
    const rowSelection = {
      onSelect,
      onSelectMultiple,
      onSelectAll,
      preserveSelectedRowKeys: true,
    }
    const wrapper = mount(Table, {
      props: {
        columns,
        dataSource: [{ name: 'light' }, { name: 'bamboo' }],
        pagination: false,
        rowSelection,
        rowKey: 'name',
      },
      attachTo: document.body,
    })

    await wrapper.get('tbody input[type="checkbox"]').setValue(true)

    await wrapper.setProps({ dataSource: [{ name: 'bamboo' }, { name: 'moon' }] })
    await wrapper.findAll('tbody input[type="checkbox"]')[0]!.setValue(true)
    expect(onSelect).toHaveBeenLastCalledWith(
      { name: 'bamboo' },
      true,
      [{ name: 'light' }, { name: 'bamboo' }],
      expect.anything(),
    )

    await wrapper.findAll('tbody input[type="checkbox"]')[1]!.trigger('click', { shiftKey: true })
    expect(onSelectMultiple).toHaveBeenCalledWith(
      true,
      [{ name: 'light' }, { name: 'bamboo' }, { name: 'moon' }],
      [{ name: 'moon' }],
    )

    await wrapper.get('thead input[type="checkbox"]').setValue(false)
    expect(onSelectAll).toHaveBeenCalledWith(
      false,
      [{ name: 'light' }],
      [{ name: 'bamboo' }, { name: 'moon' }],
    )
    wrapper.unmount()
  })

  describe('unloaded preserved keys', () => {
    const data = [
      { key: 0, name: 'Jack' },
      { key: 1, name: 'Lucy' },
      { key: 2, name: 'Tom' },
      { key: 3, name: 'Jerry' },
    ]

    function getSelections(wrapper: any) {
      return wrapper
        .findAll('tbody tr.ant-table-row')
        .filter((row: any) => (row.find('input').element as HTMLInputElement).checked)
        .map((row: any) => Number(row.attributes('data-row-key')))
    }

    afterEach(() => {
      vi.useRealTimers()
      document.body.innerHTML = ''
    })

    it('preserves unloaded keys on invert but drops them on explicit clear', async () => {
      vi.useFakeTimers()
      const onChange = vi.fn()
      const onSelectInvert = vi.fn()
      const wrapper = mount(Table, {
        props: {
          columns,
          dataSource: [data[1]],
          rowSelection: {
            selectedRowKeys: [0],
            preserveSelectedRowKeys: true,
            checkStrictly: false,
            selections: [Table.SELECTION_INVERT, Table.SELECTION_NONE],
            onSelectInvert,
            onChange,
          },
        },
        attachTo: document.body,
      })
      const select = async (index: number) => {
        await wrapper.find('.ant-table-selection .ant-dropdown-trigger').trigger('mouseenter')
        vi.runAllTimers()
        await nextTick()
        document.body.querySelectorAll<HTMLElement>('li.ant-dropdown-menu-item')[index]!.click()
        await nextTick()
      }

      await select(0)
      expect(onSelectInvert).toHaveBeenCalledWith([0, 1])
      expect(onChange).toHaveBeenLastCalledWith([0, 1], [data[1]], { type: 'invert' })
      await select(1)
      expect(onChange).toHaveBeenLastCalledWith([], [], { type: 'none' })
      wrapper.unmount()
    })

    it.each(['selectedRowKeys', 'defaultSelectedRowKeys'] as const)(
      'does not add unloaded %s records to the selection tree',
      async (selectionProp) => {
        const onChange = vi.fn()
        const rowSelection = {
          [selectionProp]: ['unloaded'],
          preserveSelectedRowKeys: true,
          checkStrictly: false,
          onChange,
        }
        const wrapper = mount(Table, {
          props: { columns, dataSource: [], rowSelection },
        })

        await wrapper.setProps({ dataSource: [{ key: 'loaded' }] })
        expect((wrapper.get('tbody input').element as HTMLInputElement).checked).toBe(false)

        await wrapper.setProps({ dataSource: [{ key: 'loaded' }, { key: 'unloaded' }] })
        expect(
          (wrapper.get('[data-row-key="unloaded"] input').element as HTMLInputElement).checked,
        ).toBe(true)
        expect(onChange).not.toHaveBeenCalled()
        wrapper.unmount()
      },
    )

    it('keeps unloaded keys when selecting a row without emitting missing records', async () => {
      const onChange = vi.fn()
      const rowSelection = {
        defaultSelectedRowKeys: [0],
        preserveSelectedRowKeys: true,
        checkStrictly: false,
        onChange,
      }
      const wrapper = mount(Table, {
        props: { columns, dataSource: [], rowSelection },
      })
      await wrapper.setProps({ dataSource: [data[1]] })
      await wrapper.get('tbody input').setValue(true)
      expect(onChange).toHaveBeenLastCalledWith([0, 1], [data[1]], { type: 'single' })

      await wrapper.setProps({ dataSource: data })
      expect(getSelections(wrapper)).toEqual([0, 1])
      await wrapper.get('tbody input').setValue(false)
      expect(onChange).toHaveBeenLastCalledWith([1], [data[1]], { type: 'single' })
      wrapper.unmount()
    })

    it.each(['single', 'all'] as const)(
      'includes filtered records but skips unloaded records on %s selection',
      async (type) => {
        const onChange = vi.fn()
        const onSelect = vi.fn()
        const onSelectAll = vi.fn()
        const wrapper = mount(Table, {
          props: {
            columns: [
              {
                dataIndex: 'name',
                defaultFilteredValue: ['Lucy'],
                onFilter: (value: any, record: any) => record.name === value,
              },
            ],
            dataSource: data,
            rowSelection: {
              defaultSelectedRowKeys: [0, 99],
              preserveSelectedRowKeys: true,
              checkStrictly: false,
              onChange,
              onSelect,
              onSelectAll,
            },
          },
        })

        await wrapper.get(type === 'single' ? 'tbody input' : 'thead input').setValue(true)
        const rows = [data[0], data[1]]
        // The filtered record 0 is already cached in the selection tree, so only
        // the never-loaded key 99 is kept as an extra key ahead of the tree keys.
        expect(onChange).toHaveBeenCalledWith([99, 0, 1], rows, { type })
        if (type === 'single') {
          expect(onSelect).toHaveBeenCalledWith(data[1], true, rows, expect.anything())
        }
        else {
          expect(onSelectAll).toHaveBeenCalledWith(true, rows, [data[1]])
        }
        wrapper.unmount()
      },
    )
  })
})
