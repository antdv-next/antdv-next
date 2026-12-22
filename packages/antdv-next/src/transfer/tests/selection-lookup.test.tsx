import type { KeyWiseTransferItem, TransferListProps } from '..'
import { describe, expect, it, vi } from 'vitest'
import Transfer from '..'
import Section from '../Section'
import { mountComponent } from '/@tests/utils'

const noop = vi.fn()

const baseProps = {
  prefixCls: 'ant-transfer',
  classes: {},
  styles: {},
  direction: 'left',
  handleFilter: noop,
  handleClear: noop,
  onItemSelect: noop,
  onItemSelectAll: noop,
  onScroll: noop,
  showSelectAll: true,
  itemUnit: 'item',
  itemsUnit: 'items',
  searchPlaceholder: '',
} as unknown as TransferListProps<KeyWiseTransferItem>

describe('transfer selection lookup', () => {
  it.each([false, { pageSize: 10 }] as const)(
    'reads selected keys a linear number of times (pagination=%j)',
    (pagination) => {
      const count = 600
      const dataSource = Array.from({ length: count }, (_, i) => ({ key: `item-${i}` }))
      let reads = 0
      const checkedKeys = new Proxy(
        dataSource.map(item => item.key),
        {
          get(target, property, receiver) {
            if (typeof property === 'string' && /^\d+$/.test(property)) {
              reads += 1
            }
            return Reflect.get(target, property, receiver)
          },
        },
      )
      const wrapper = mountComponent(Section, {
        props: {
          ...baseProps,
          dataSource,
          checkedKeys,
          pagination,
        },
      })
      expect(wrapper.findAll('.ant-transfer-list-content-item')).toHaveLength(
        pagination ? 10 : count,
      )
      expect(wrapper.find('.ant-transfer-list-header-selected').text()).toContain('600/600')
      // Allow bounded re-renders without relying on execution time.
      expect(reads).toBeLessThan(count * 20)
    },
  )

  it.each([false, { pageSize: 10 }] as const)(
    'reads selected keys a linear number of times for action buttons (pagination=%j)',
    (pagination) => {
      const count = 600
      const dataSource = Array.from({ length: count }, (_, i) => ({ key: `item-${i}` }))
      let reads = 0
      // Keep the first movable item near the end so the action button must scan the list.
      const selectedKeys = new Proxy(
        dataSource.slice(400).map(item => item.key),
        {
          get(target, property, receiver) {
            if (typeof property === 'string' && /^\d+$/.test(property)) {
              reads += 1
            }
            return Reflect.get(target, property, receiver)
          },
        },
      )
      const wrapper = mountComponent(Transfer, {
        props: { dataSource, selectedKeys, pagination },
      })
      expect(wrapper.findAll('.ant-transfer-list-content-item')).toHaveLength(
        pagination ? 10 : count,
      )
      expect(wrapper.find('.ant-transfer-list-header-selected').text()).toContain('200/600')
      expect(wrapper.find<HTMLButtonElement>('.ant-transfer-actions button').element.disabled).toBe(false)
      // Allow bounded re-renders without relying on execution time.
      expect(reads).toBeLessThan(count * 20)
    },
  )

  it('updates checked items and click behavior when controlled keys change', async () => {
    const onItemSelect = vi.fn()
    const dataSource = [{ key: 'a' }, { key: 1 }, { key: 'disabled', disabled: true }]
    const wrapper = mountComponent(Section, {
      props: {
        ...baseProps,
        dataSource,
        onItemSelect,
        checkedKeys: ['a', '1', 'disabled'],
      },
    })
    const getItems = () => wrapper.findAll('.ant-transfer-list-content-item')
    const isChecked = (index: number) =>
      getItems()[index]!.find<HTMLInputElement>('input').element.checked

    expect(isChecked(0)).toBe(true)
    expect(isChecked(1)).toBe(false)
    expect(wrapper.find('.ant-transfer-list-header-selected').text()).toContain('1/3')
    await getItems()[0]!.trigger('click')
    expect(onItemSelect).toHaveBeenLastCalledWith('a', false, expect.anything(), dataSource)

    await wrapper.setProps({ checkedKeys: [1, 'disabled'] })
    expect(isChecked(0)).toBe(false)
    expect(isChecked(1)).toBe(true)
    await getItems()[1]!.trigger('click')
    expect(onItemSelect).toHaveBeenLastCalledWith(1, false, expect.anything(), dataSource)
    await getItems()[0]!.trigger('click')
    expect(onItemSelect).toHaveBeenLastCalledWith('a', true, expect.anything(), dataSource)
    expect(wrapper.find('.ant-transfer-list-header-selected').text()).toContain('1/3')
  })
})
