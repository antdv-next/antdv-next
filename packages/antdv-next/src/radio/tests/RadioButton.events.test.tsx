import { afterEach, describe, expect, it, vi } from 'vitest'
import { nextTick, ref } from 'vue'
import Radio, { RadioButton, RadioGroup } from '..'
import { mount } from '/@tests/utils'

function createListeners() {
  return {
    'onChange': vi.fn(),
    'onUpdate:checked': vi.fn(),
    'onUpdate:value': vi.fn(),
    'onMouseenter': vi.fn(),
    'onMouseleave': vi.fn(),
    'onKeypress': vi.fn(),
    'onKeydown': vi.fn(),
    'onFocus': vi.fn(),
    'onBlur': vi.fn(),
    'onClick': vi.fn(),
  }
}

type Listeners = ReturnType<typeof createListeners>

/** Names of the listeners with their number of calls, without those never called. */
function takeCalls(listeners: Listeners) {
  const calls: Record<string, number> = {}
  Object.entries(listeners).forEach(([name, fn]) => {
    if (fn.mock.calls.length)
      calls[name] = fn.mock.calls.length
    fn.mockClear()
  })
  return calls
}

describe('radio button events', () => {
  let wrapper: ReturnType<typeof mount> | undefined

  afterEach(() => {
    wrapper?.unmount()
    wrapper = undefined
  })

  const containers = {
    'standalone': (listeners: Listeners) => () => <RadioButton value="A" {...listeners}>A</RadioButton>,
    'inside RadioGroup': (listeners: Listeners) => () => (
      <RadioGroup>
        <RadioButton value="A" {...listeners}>A</RadioButton>
      </RadioGroup>
    ),
  }

  Object.entries(containers).forEach(([name, render]) => {
    describe(name, () => {
      it('should emit every DOM event once', async () => {
        const listeners = createListeners()
        wrapper = mount(render(listeners), { attachTo: document.body })
        const label = wrapper.find('label')
        const input = wrapper.find('input')

        await label.trigger('mouseenter')
        expect(takeCalls(listeners)).toEqual({ onMouseenter: 1 })

        await label.trigger('mouseleave')
        expect(takeCalls(listeners)).toEqual({ onMouseleave: 1 })

        await input.trigger('keydown')
        expect(takeCalls(listeners)).toEqual({ onKeydown: 1 })

        await input.trigger('keypress')
        expect(takeCalls(listeners)).toEqual({ onKeypress: 1 })

        input.element.focus()
        expect(takeCalls(listeners)).toEqual({ onFocus: 1 })

        input.element.blur()
        expect(takeCalls(listeners)).toEqual({ onBlur: 1 })
      })

      it.each(['input', 'label'] as const)('should emit click, change and update:checked once for a click on the %s', async (target) => {
        const listeners = createListeners()
        wrapper = mount(render(listeners), { attachTo: document.body })

        wrapper.find(target).element.click()
        await nextTick()

        expect(listeners.onClick.mock.calls[0]?.[0]).toBeInstanceOf(MouseEvent)
        expect(listeners.onChange.mock.calls[0]?.[0].target).toMatchObject({ value: 'A', checked: true })
        expect(listeners['onUpdate:checked'].mock.calls[0]).toEqual([true])
        expect(takeCalls(listeners)).toEqual({ 'onClick': 1, 'onChange': 1, 'onUpdate:checked': 1 })
      })
    })
  })

  it('should forward update:value of the inner radio', () => {
    const listeners = createListeners()
    wrapper = mount(containers.standalone(listeners))
    wrapper.findComponent(Radio).vm.$emit('update:value', 'B')
    expect(listeners['onUpdate:value'].mock.calls).toEqual([['B']])
  })

  it('should support v-model:checked', async () => {
    const checked = ref(false)
    wrapper = mount(() => <RadioButton v-model:checked={checked.value}>A</RadioButton>, { attachTo: document.body })

    wrapper.find('input').element.click()
    await nextTick()

    expect(checked.value).toBe(true)
    expect(wrapper.find('label').classes()).toContain('ant-radio-button-wrapper-checked')
  })

  it('should emit change of the group once', async () => {
    const onGroupChange = vi.fn()
    const onUpdateValue = vi.fn()
    const onChangeA = vi.fn()
    const onChangeB = vi.fn()
    wrapper = mount(() => (
      <RadioGroup defaultValue="A" onChange={onGroupChange} onUpdate:value={onUpdateValue}>
        <RadioButton value="A" onChange={onChangeA}>A</RadioButton>
        <RadioButton value="B" onChange={onChangeB}>B</RadioButton>
      </RadioGroup>
    ), { attachTo: document.body })

    wrapper.findAll('label')[1]!.element.click()
    await nextTick()

    expect(onChangeA).not.toHaveBeenCalled()
    expect(onChangeB).toHaveBeenCalledTimes(1)
    expect(onGroupChange).toHaveBeenCalledTimes(1)
    expect(onGroupChange.mock.calls[0]![0].target.value).toBe('B')
    expect(onUpdateValue.mock.calls).toEqual([['B']])
  })

  it('should not emit when disabled', async () => {
    const listeners = createListeners()
    wrapper = mount(() => <RadioButton value="A" disabled {...listeners}>A</RadioButton>, { attachTo: document.body })

    wrapper.find('input').element.click()
    wrapper.find('label').element.click()
    await nextTick()

    expect(takeCalls(listeners)).toEqual({})
  })
})
