import { describe, expect, it, vi } from 'vitest'
import { createSSRApp, defineComponent, h, nextTick, ref, withCtx } from 'vue'
import { renderToString } from 'vue/server-renderer'
import Listy from '..'
import ConfigProvider from '../../config-provider'
import rtlTest from '/@tests/shared/rtlTest'
import { mount } from '/@tests/utils'

interface DataItem {
  id: number
  title: string
}

const items: DataItem[] = Array.from({ length: 20 }, (_, index) => ({
  id: index,
  title: `Item ${index}`,
}))

function renderListy(props = {}) {
  return (
    <Listy
      height={200}
      items={items}
      rowKey={item => item.id}
      itemRender={item => item.title}
      {...props}
    />
  )
}

describe('Listy', () => {
  mount(() => renderListy())
  rtlTest(() => renderListy())

  it('renders the root element', () => {
    const wrapper = mount(() => renderListy())
    expect(wrapper.find('.ant-listy').exists()).toBe(true)
  })

  // https://github.com/ant-design/ant-design/pull/59273
  it('supports rowHoverable', () => {
    const wrapper = mount(() => renderListy())
    expect(wrapper.find('.ant-listy').classes()).toContain('ant-listy-hoverable')

    const disabled = mount(() => renderListy({ rowHoverable: false }))
    expect(disabled.find('.ant-listy').classes()).not.toContain('ant-listy-hoverable')
  })

  it('exposes scrollTo via ref', () => {
    const listyRef = ref() as any
    mount(() => (
      <Listy
        ref={listyRef}
        height={200}
        items={items}
        rowKey="id"
        itemRender={(item: DataItem) => item.title}
      />
    ))

    expect(typeof listyRef.value.scrollTo).toBe('function')
    expect(() => listyRef.value.scrollTo({ key: 5, align: 'top' } as any)).not.toThrow()
  })

  it('disables virtual scrolling when ConfigProvider virtual is false', () => {
    const wrapper = mount(() => (
      <ConfigProvider virtual={false}>
        {renderListy()}
      </ConfigProvider>
    ))
    expect(wrapper.find('.ant-listy-holder').exists()).toBe(false)
    expect(wrapper.findAll('.ant-listy-item').length).toBe(items.length)
  })

  it('lets component virtual override ConfigProvider virtual', () => {
    const wrapper = mount(() => (
      <ConfigProvider virtual={false}>
        {renderListy({ virtual: true })}
      </ConfigProvider>
    ))
    expect(wrapper.find('.ant-listy-holder').exists()).toBe(true)
  })

  it('applies semantic classes and styles', () => {
    const wrapper = mount(() =>
      renderListy({
        classes: { root: 'custom-root', item: 'custom-item' },
        styles: { root: { background: 'rgb(255, 0, 0)' } },
      }),
    )
    const root = wrapper.find('.ant-listy')
    expect(root.classes()).toContain('custom-root')
    expect(root.attributes('style')).toContain('background: rgb(255, 0, 0)')
    expect(wrapper.find('.custom-item').exists()).toBe(true)
  })

  it('wraps each itemRender result in a single item element', () => {
    const wrapper = mount(() =>
      renderListy({
        itemRender: (item: DataItem) => <span class="custom-content">{item.title}</span>,
      }),
    )
    const renderedItems = wrapper.findAll('.ant-listy-item')
    expect(renderedItems.length).toBe(items.length)
    renderedItems.forEach((item) => {
      expect(item.element.children.length).toBe(1)
      const child = item.element.firstElementChild!
      expect(child.classList.contains('custom-content')).toBe(true)
      expect(child.parentElement).toBe(item.element)
    })
  })

  it.each([false, true])('renders an itemRender slot compiled for SSR, virtual: %s', async (virtual) => {
    // What `@vue/compiler-ssr` emits for `<template #itemRender="item"><b>{{ item.title }}</b></template>`
    const App = defineComponent(() => () => h(Listy, { items: items.slice(0, 3), rowKey: 'id', height: 200, virtual }, {
      itemRender: withCtx((item: DataItem, push?: (html: string) => void) => {
        if (push) {
          push(`<b>${item.title}</b>`)
        }
        else {
          return [h('b', item.title)]
        }
      }),
    }))
    const html = await renderToString(createSSRApp(App))
    expect(html.match(/<b>.*?<\/b>/g)).toEqual(['<b>Item 0</b>', '<b>Item 1</b>', '<b>Item 2</b>'])
  })

  it('updates when the itemRender slot changes', async () => {
    const prefix = ref('a')
    const wrapper = mount(() => {
      const text = prefix.value
      return h(Listy, { items: items.slice(0, 2), rowKey: 'id' }, { itemRender: (item: DataItem) => `${text} ${item.id}` })
    })
    const getText = () => wrapper.findAll('.ant-listy-item').map(node => node.text())
    expect(getText()).toEqual(['a 0', 'a 1'])

    prefix.value = 'b'
    await nextTick()
    expect(getText()).toEqual(['b 0', 'b 1'])
  })

  it('prefers the itemRender slot over the itemRender prop when both are given', () => {
    const wrapper = mount(() =>
      h(
        Listy,
        {
          items: items.slice(0, 2),
          rowKey: 'id',
          height: 200,
          itemRender: (item: DataItem) => `prop ${item.id}`,
        },
        { itemRender: (item: DataItem) => `slot ${item.id}` },
      ),
    )
    const getText = () => wrapper.findAll('.ant-listy-item').map(node => node.text())
    expect(getText()).toEqual(['slot 0', 'slot 1'])
  })

  it.each([false, true])('renders items without itemRender prop or slot, virtual: %s', (virtual) => {
    const wrapper = mount(() => (
      <Listy height={200} items={['A', 'B', 'C']} rowKey={item => item} virtual={virtual} />
    ))
    const renderedItems = wrapper.findAll('.ant-listy-item')
    expect(renderedItems.length).toBe(3)
    expect(renderedItems[0]!.text()).toBe('A')
    expect(renderedItems[2]!.text()).toBe('C')
  })

  it('emits scroll exactly once', () => {
    const onScroll = vi.fn()
    const wrapper = mount(() => renderListy({ onScroll } as any))
    wrapper.find('.ant-listy').element.dispatchEvent(new Event('scroll'))
    expect(onScroll).toHaveBeenCalledTimes(1)
    expect(onScroll).toHaveBeenCalledWith(expect.any(Event))
  })

  // https://github.com/ant-design/ant-design/pull/59197
  it('supports scrollWidth in virtual mode', () => {
    const wrapper = mount(() => renderListy({ virtual: true, scrollWidth: 1000 }))
    const renderedItems = wrapper.findAll<HTMLElement>('.ant-listy-item')
    expect(renderedItems.length).toBeGreaterThan(0)
    renderedItems.forEach((item) => {
      expect(item.element.style.width).toBe('1000px')
    })
  })

  // https://github.com/ant-design/ant-design/pull/59347
  it('passes index to rowKey getter', () => {
    const rowKey = vi.fn((item: DataItem, index: number) => `${item.id}-${index}`)
    mount(() => renderListy({ rowKey }))
    expect(rowKey).toHaveBeenCalledWith(items[3], 3)
  })

  it('does not declare onScroll as a runtime prop', () => {
    expect((Listy as any).props).not.toHaveProperty('onScroll')
    expect((Listy as any).emits).toContain('scroll')
  })
})
