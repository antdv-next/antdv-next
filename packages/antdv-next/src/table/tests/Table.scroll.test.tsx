import { describe, expect, it, vi } from 'vitest'
import Table from '..'
import { mount } from '/@tests/utils'

const columns = [
  { title: 'Name', dataIndex: 'name', key: 'name' },
  { title: 'Age', dataIndex: 'age', key: 'age' },
]
const dataSource = Array.from({ length: 40 }, (_, index) => ({
  key: `${index}`,
  name: `Name ${index}`,
  age: 20 + index,
}))

describe('table scroll event', () => {
  it('emits `scroll` once when the fixed-header body scrolls', async () => {
    const onScroll = vi.fn()
    const wrapper = mount(Table, {
      props: { columns, dataSource, pagination: false, scroll: { y: 80 }, onScroll },
      attachTo: document.body,
    })

    const body = wrapper.find('.ant-table-body')
    expect(body.exists()).toBe(true)
    await body.trigger('scroll')

    expect(onScroll).toHaveBeenCalledTimes(1)
    expect(onScroll).toHaveBeenCalledWith(expect.any(Event))
    expect(wrapper.emitted('scroll')).toHaveLength(1)
    wrapper.unmount()
  })

  it('emits `scroll` when the content container scrolls without a fixed header', async () => {
    const onScroll = vi.fn()
    const wrapper = mount(Table, {
      props: { columns, dataSource, pagination: false, scroll: { x: 600 }, onScroll },
      attachTo: document.body,
    })

    const content = wrapper.find('.ant-table-content')
    expect(content.exists()).toBe(true)
    await content.trigger('scroll')

    expect(onScroll).toHaveBeenCalledTimes(1)
    expect(wrapper.emitted('scroll')).toHaveLength(1)
    wrapper.unmount()
  })

  it('emits `scroll` once for a virtual table without double dispatch', async () => {
    const onScroll = vi.fn()
    const wrapper = mount(Table, {
      props: { columns, dataSource, pagination: false, virtual: true, scroll: { x: 400, y: 200 }, onScroll },
      attachTo: document.body,
    })

    const holder = wrapper.find('.ant-table-tbody-virtual-holder')
    expect(holder.exists()).toBe(true)
    await holder.trigger('scroll')

    expect(onScroll).toHaveBeenCalledTimes(1)
    expect(wrapper.emitted('scroll')).toHaveLength(1)
    wrapper.unmount()
  })
})
