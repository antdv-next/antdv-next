/**
 * Handlers and objects that are created once must follow what the parent passes later.
 *
 * Every test replaces a listener, a slot, a class or a style after mount and checks that the
 * new one is used and the old one is not.
 */
import dayjs from 'dayjs'
import { describe, expect, it, vi } from 'vitest'
import { h, nextTick, shallowRef } from 'vue'
import { Alert, Button, Checkbox, DatePicker, Descriptions, Radio, Rate, Switch, Tag, Transfer } from '../../src'
import { mount } from '/@tests/utils'

/** Mounts `render(current)` and returns a function that switches from the first to the second value. */
function mountSwitching<T>(first: T, second: T, render: (current: T) => any) {
  const current = shallowRef(first)
  const wrapper = mount(() => render(current.value), { attachTo: document.body })
  return {
    wrapper,
    change: async () => {
      current.value = second
      await nextTick()
      await nextTick()
    },
  }
}

describe('listeners replaced after mount', () => {
  const cases: Record<string, [(fn: any) => any, string, string]> = {
    'button click': [fn => h(Button, { onClick: fn }, () => 'text'), 'button', 'click'],
    'checkbox change': [fn => h(Checkbox, { onChange: fn }), 'input', 'change'],
    'checkbox focus': [fn => h(Checkbox, { onFocus: fn }), 'input', 'focus'],
    'radio change': [fn => h(Radio, { onChange: fn }), 'input', 'change'],
    'switch click': [fn => h(Switch, { onClick: fn }), 'button', 'click'],
    'switch change': [fn => h(Switch, { onChange: fn }), 'button', 'click'],
    'rate change': [fn => h(Rate, { onChange: fn }), '.ant-rate-star > div', 'click'],
    'tag close': [fn => h(Tag, { closable: true, onClose: fn }, () => 'text'), '.ant-tag-close-icon', 'click'],
    'alert close': [fn => h(Alert, { closable: true, title: 'text', onClose: fn }), '.ant-alert-close-icon', 'click'],
    'date picker focus': [fn => h(DatePicker, { onFocus: fn }), 'input', 'focus'],
  }

  for (const [name, [render, selector, event]] of Object.entries(cases)) {
    it(name, async () => {
      const before = vi.fn()
      const after = vi.fn()
      const { wrapper, change } = mountSwitching(before, after, render)
      await change()
      await wrapper.find(selector).trigger(event)
      expect(before).not.toHaveBeenCalled()
      expect(after).toHaveBeenCalledTimes(1)
      wrapper.unmount()
    })
  }

  it('transfer move and item selection', async () => {
    const before = vi.fn()
    const after = vi.fn()
    const { wrapper, change } = mountSwitching(before, after, fn => h(Transfer, {
      dataSource: [{ key: 'a', title: 'a' }, { key: 'b', title: 'b' }],
      selectedKeys: ['a'],
      render: (item: any) => item.title,
      onSelectChange: fn,
      onChange: fn,
    }))
    await change()
    await wrapper.findAll('.ant-transfer-list-content-item')[1]!.trigger('click')
    expect(after).toHaveBeenLastCalledWith(['a', 'b'], [])
    await wrapper.find('.ant-transfer-actions button:not([disabled])').trigger('click')
    expect(after).toHaveBeenLastCalledWith(['a'], 'right', ['a'])
    expect(before).not.toHaveBeenCalled()
    wrapper.unmount()
  })
})

describe('content replaced after mount', () => {
  const cases: Record<string, (text: string) => any> = {
    'button': text => h(Button, null, () => text),
    'checkbox': text => h(Checkbox, null, () => text),
    'radio': text => h(Radio, null, () => text),
    'switch': text => h(Switch, { checked: true }, { checkedChildren: () => text }),
    'tag': text => h(Tag, { closable: true }, () => text),
    'alert': text => h(Alert, { showIcon: true }, { title: () => text }),
    'descriptions': text => h(Descriptions, { items: [{ key: 'a', label: 'a', content: () => text }] }),
    'transfer item': text => h(Transfer, { dataSource: [{ key: 'a', title: 'a' }], render: () => text }),
    'transfer title': text => h(Transfer, { dataSource: [], titles: [text, ''] }),
    'date picker placeholder': text => h('div', [h(DatePicker, { placeholder: text })]),
    'date picker suffix': text => h(DatePicker, null, { suffixIcon: () => h('i', text) }),
  }

  for (const [name, render] of Object.entries(cases)) {
    it(name, async () => {
      const { wrapper, change } = mountSwitching('before', 'after', render)
      expect(wrapper.html()).toContain('before')
      await change()
      expect(wrapper.html()).toContain('after')
      expect(wrapper.html()).not.toContain('before')
      wrapper.unmount()
    })
  }

  it('date picker value', async () => {
    const { wrapper, change } = mountSwitching(dayjs('2024-01-01'), dayjs('2024-02-03'), value => h(DatePicker, { value }))
    expect((wrapper.find('input').element as HTMLInputElement).value).toBe('2024-01-01')
    await change()
    expect((wrapper.find('input').element as HTMLInputElement).value).toBe('2024-02-03')
    wrapper.unmount()
  })
})

describe('class and style replaced after mount', () => {
  const components: Record<string, (props: any) => any> = {
    'button': props => h(Button, props, () => 'text'),
    'checkbox': props => h(Checkbox, props),
    'radio': props => h(Radio, props),
    'switch': props => h(Switch, props),
    'rate': props => h(Rate, props),
    'tag': props => h(Tag, props, () => 'text'),
    'alert': props => h(Alert, { ...props, title: 'text' }),
    'date picker': props => h(DatePicker, props),
  }

  for (const [name, render] of Object.entries(components)) {
    it(name, async () => {
      const { wrapper, change } = mountSwitching(
        { class: 'before', style: { color: 'red' } },
        { class: 'after', style: { width: '10px' } },
        render,
      )
      expect(wrapper.find('.before').attributes('style')).toContain('color: red')
      await change()
      expect(wrapper.find('.before').exists()).toBe(false)
      const style = wrapper.find('.after').attributes('style')
      expect(style).toContain('width: 10px')
      expect(style).not.toContain('color: red')
      wrapper.unmount()
    })
  }
})
