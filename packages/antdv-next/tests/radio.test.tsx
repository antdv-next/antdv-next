import { mount } from '@vue/test-utils'
import { describe, expect, it, vi } from 'vitest'
import { nextTick } from 'vue'
import { Radio, RadioButton } from '../src'

describe('radio', () => {
  describe.each([
    ['Radio', Radio],
    ['RadioButton', RadioButton],
  ] as const)('%s keyboard events', (_, Component) => {
    it.each(['keydown', 'keypress'] as const)('should forward %s from the input exactly once', async (eventName) => {
      const onKeyEvent = vi.fn((event: KeyboardEvent) => event.preventDefault())
      const listenerName = eventName === 'keydown' ? 'onKeydown' : 'onKeypress'
      const wrapper = mount(Component, {
        props: { [listenerName]: onKeyEvent },
        slots: { default: () => 'Radio' },
      })
      const input = wrapper.get('input[type="radio"]')
      const event = new KeyboardEvent(eventName, { key: ' ', bubbles: true, cancelable: true })

      input.element.dispatchEvent(event)

      expect(onKeyEvent).toHaveBeenCalledTimes(1)
      expect(onKeyEvent).toHaveBeenCalledWith(event)
      expect(event.target).toBe(input.element)
      expect(event.defaultPrevented).toBe(true)
      expect(wrapper.emitted(eventName)).toEqual([[event]])

      const updatedListener = vi.fn()
      await wrapper.setProps({ [listenerName]: updatedListener })
      await input.trigger(eventName, { key: 'Enter' })

      expect(onKeyEvent).toHaveBeenCalledTimes(1)
      expect(updatedListener).toHaveBeenCalledTimes(1)
      expect(updatedListener.mock.calls[0]?.[0]).toBeInstanceOf(KeyboardEvent)
      wrapper.unmount()
    })
  })

  it('should support uncontrolled checked state', async () => {
    const onChange = vi.fn()
    const wrapper = mount(Radio, {
      props: { onChange },
      slots: { default: () => 'Radio' },
    })

    const input = wrapper.find('input[type="radio"]')
    expect((input.element as HTMLInputElement).checked).toBe(false)

    // Simulate a user check (radio input fires `change`)
    ;(input.element as HTMLInputElement).checked = true
    await input.trigger('change')
    await nextTick()

    expect(onChange).toHaveBeenCalledTimes(1)
    // Uncontrolled: the inner state should retain the checked value
    expect((input.element as HTMLInputElement).checked).toBe(true)
  })
})
