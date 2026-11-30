import { describe, expect, it, vi } from 'vitest'
import { nextTick } from 'vue'
import Select from '..'
import { mount } from '/@tests/utils'

const options = [{ value: 'jack', label: 'Jack' }, { value: 'lucy', label: 'Lucy' }]

describe('uncontrolled Select value', () => {
  it.each([
    { name: 'single defaultValue', props: { defaultValue: 'jack' }, expected: ['Lucy'] },
    { name: 'multiple defaultValue', props: { mode: 'multiple' as const, defaultValue: ['jack'] }, expected: ['Jack', 'Lucy'] },
    { name: 'no defaultValue', props: {}, expected: ['Lucy'] },
  ])('updates $name after selecting an option', async ({ props, expected }) => {
    const onChange = vi.fn()
    const onUpdate = vi.fn()
    const wrapper = mount(Select, { props: { options, ...props, open: true, virtual: false, onChange, 'onUpdate:value': onUpdate }, attachTo: document.body })
    try {
      await nextTick()
      ;(document.querySelector('.ant-select-item-option[title="Lucy"]') as HTMLElement).click()
      await nextTick()
      const selector = 'mode' in props ? '.ant-select-selection-item' : '.ant-select-content-has-value'
      expect(wrapper.findAll(selector).map(node => node.text())).toEqual(expected)
      expect(onChange).toHaveBeenCalledTimes(1)
      expect(onUpdate).toHaveBeenCalledTimes(1)
      expect(onUpdate.mock.calls[0]![0]).toEqual(onChange.mock.calls[0]![0])
    }
    finally {
      wrapper.unmount()
    }
  })

  it('clears an uncontrolled defaultValue', async () => {
    const onChange = vi.fn()
    const wrapper = mount(Select, { props: { options, defaultValue: 'jack', allowClear: true, onChange }, attachTo: document.body })
    try {
      await wrapper.find('.ant-select-clear').trigger('click')
      await nextTick()
      expect(onChange).toHaveBeenCalledWith(undefined, undefined)
      expect(wrapper.find('.ant-select-content-has-value').exists()).toBe(false)
    }
    finally {
      wrapper.unmount()
    }
  })
})
