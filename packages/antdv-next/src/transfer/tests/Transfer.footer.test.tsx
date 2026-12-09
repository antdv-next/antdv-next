import type { TransferDirection } from '../interface'
import { describe, expect, it, vi } from 'vitest'
import Transfer from '..'
import ConfigProvider from '../../config-provider'
import { mount } from '/@tests/utils'

const dataSource = [
  { key: 'a', title: 'a' },
  { key: 'b', title: 'b' },
]

// https://github.com/ant-design/ant-design/pull/59303
describe('transfer footer direction', () => {
  it('passes direction to a single-argument footer callback', () => {
    const directions: (TransferDirection | undefined)[] = []
    const footer = vi.fn((_props: any, info?: { direction: TransferDirection }) => {
      directions.push(info?.direction)
      return info?.direction
    })

    const wrapper = mount({
      render: () => <Transfer dataSource={dataSource} targetKeys={['b']} footer={footer} />,
    })

    expect(directions).toEqual(['left', 'right'])
    const footers = wrapper.findAll('.ant-transfer-list-footer')
    expect(footers).toHaveLength(2)
    expect(footers[0]!.text()).toBe('left')
    expect(footers[1]!.text()).toBe('right')
  })

  it('passes direction through the footer slot', () => {
    const wrapper = mount({
      render: () => (
        <Transfer
          dataSource={dataSource}
          targetKeys={['b']}
          v-slots={{
            footer: ({ info }: { info?: { direction: TransferDirection } }) => info?.direction,
          }}
        />
      ),
    })

    const footers = wrapper.findAll('.ant-transfer-list-footer')
    expect(footers.map(f => f.text())).toEqual(['left', 'right'])
  })
})

// https://github.com/ant-design/ant-design/pull/60085
describe('transfer direction in RTL', () => {
  it('describes the source list as left and the target list as right', () => {
    const wrapper = mount({
      render: () => (
        <ConfigProvider direction="rtl">
          <Transfer
            dataSource={dataSource}
            targetKeys={['b']}
            footer={(_: any, info?: { direction: TransferDirection }) => info?.direction}
            v-slots={{
              default: ({ direction, filteredItems }: any) => `${direction}: ${filteredItems[0]?.key}`,
            }}
          />
        </ConfigProvider>
      ),
    })

    const [source, target] = wrapper.findAll('.ant-transfer-section')
    expect(source!.text()).toContain('left: a')
    expect(source!.find('.ant-transfer-list-footer').text()).toBe('left')
    expect(target!.text()).toContain('right: b')
    expect(target!.find('.ant-transfer-list-footer').text()).toBe('right')
  })

  it('keeps the order of notFoundContent', () => {
    const wrapper = mount({
      render: () => (
        <ConfigProvider direction="rtl">
          <Transfer dataSource={[]} locale={{ notFoundContent: ['No source', 'No target'] }} />
        </ConfigProvider>
      ),
    })

    const [source, target] = wrapper.findAll('.ant-transfer-section')
    expect(source!.text()).toContain('No source')
    expect(target!.text()).toContain('No target')
  })
})
