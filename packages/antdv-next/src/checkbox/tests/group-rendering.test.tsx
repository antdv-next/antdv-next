import { mount } from '@vue/test-utils'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { nextTick, reactive, ref, shallowRef } from 'vue'
import Checkbox, { CheckboxGroup } from '..'

const updates: Record<string, number> = {}
const options = {
  global: {
    mixins: [{
      updated(this: any) {
        const name = this.$options.name
        updates[name] = (updates[name] ?? 0) + 1
      },
    }],
  },
} as any

function getChecked(wrapper: ReturnType<typeof mount>) {
  return wrapper.findAll('input').map(input => (input.element as HTMLInputElement).checked)
}

describe('checkboxGroup rendering', () => {
  beforeEach(() => {
    Object.keys(updates).forEach(name => delete updates[name])
  })

  it.each([false, true])('updates only the checkbox that was toggled (controlled=%s)', async (controlled) => {
    const values = Array.from({ length: 20 }, (_, i) => `v${i}`)
    const selected = ref<any[]>(values.slice(10))
    const wrapper = mount(() => (
      controlled
        ? <CheckboxGroup v-model:value={selected.value} options={values} />
        : <CheckboxGroup defaultValue={values.slice(10)} options={values} />
    ), options)
    await wrapper.findAll('input')[3]!.setValue(true)
    expect(getChecked(wrapper)).toEqual(values.map((_, i) => i === 3 || i >= 10))
    expect(updates.ACheckbox).toBe(1)
  })

  it('copies the checked values a fixed number of times', async () => {
    const values = Array.from({ length: 50 }, (_, i) => `v${i}`)
    let copies = 0
    const checked = new Proxy([...values], {
      get(target, property, receiver) {
        if (property === Symbol.iterator) {
          copies += 1
        }
        return Reflect.get(target, property, receiver)
      },
    })
    const wrapper = mount(() => (
      <CheckboxGroup value={checked}>
        {values.map(value => <Checkbox key={value} value={value}>{value}</Checkbox>)}
      </CheckboxGroup>
    ))
    expect(getChecked(wrapper)).toEqual(values.map(() => true))
    expect(copies).toBeLessThan(5)
  })

  it('sorts the emitted values with one pass over the options', async () => {
    let reads = 0
    const values = Array.from({ length: 50 }, (_, i) => i)
    const items = values.map(value => ({
      label: `${value}`,
      get value() {
        reads += 1
        return value
      },
    }))
    // Only the reads of the toggle, not of the render that follows
    let toggleReads = 0
    const onChange = vi.fn(() => {
      toggleReads = reads
    })
    const wrapper = mount(() => (
      <CheckboxGroup defaultValue={values.slice(1).reverse()} options={items} onChange={onChange} />
    ))
    reads = 0
    await wrapper.findAll('input')[0]!.setValue(true)
    expect(onChange).toHaveBeenLastCalledWith(values)
    expect(toggleReads).toBeLessThan(values.length * 2)
    expect(getChecked(wrapper)).toEqual(values.map(() => true))
  })

  it('follows options that change', async () => {
    const items = reactive<any[]>([
      { label: 'A', value: 'a' },
      { label: 'B', value: 'b' },
    ])
    const disabled = ref(false)
    const wrapper = mount(() => <CheckboxGroup options={items} disabled={disabled.value} />)
    const getLabels = () => wrapper.findAll('label')

    items[0].label = 'A2'
    items[1].title = 'title'
    items[1].class = 'custom'
    items[1].style = { color: 'red' }
    await nextTick()
    expect(getLabels()[0]!.text()).toBe('A2')
    expect(getLabels()[1]!.classes()).toContain('custom')
    expect(getLabels()[1]!.attributes('style')).toContain('red')
    expect(getLabels()[1]!.find('.ant-checkbox').attributes('title')).toBe('title')

    items[1].style.color = 'blue'
    items[0].disabled = true
    await nextTick()
    expect(getLabels()[1]!.attributes('style')).toContain('blue')
    expect(wrapper.findAll('input').map(input => input.element.disabled)).toEqual([true, false])

    items[0].disabled = false
    disabled.value = true
    await nextTick()
    expect(wrapper.findAll('input').map(input => input.element.disabled)).toEqual([false, true])

    items.push({ label: 'C', value: 'c' })
    await nextTick()
    expect(getLabels().map(label => label.text())).toEqual(['A2', 'B', 'C'])
  })

  it('refreshes plain options and custom labels when the parent renders', async () => {
    let plain = 'a'
    const labelNode = <b>node</b>
    const items: any[] = [
      { label: 'A', value: 'a', style: { color: 'red' } },
      { label: () => <i>{plain}</i>, value: 'b' },
      { label: labelNode, value: 'c' },
    ]
    const id = shallowRef('one')
    const custom = ref(false)
    const wrapper = mount(() => (
      <CheckboxGroup
        data-id={id.value}
        options={items}
        labelRender={custom.value ? ({ item }: any) => <u>{`${item.value}-${plain}`}</u> : undefined}
      />
    ))
    const getLabels = () => wrapper.findAll('.ant-checkbox-label').map(label => label.text())
    expect(getLabels()).toEqual(['A', 'a', 'node'])

    plain = 'b'
    items[0].label = 'A2'
    items[0].style.color = 'blue'
    id.value = 'two'
    await nextTick()
    expect(getLabels()).toEqual(['A2', 'b', 'node'])
    expect(wrapper.find('label').attributes('style')).toContain('blue')

    custom.value = true
    await nextTick()
    expect(getLabels()).toEqual(['a-b', 'b-b', 'c-b'])
    plain = 'c'
    id.value = 'three'
    await nextTick()
    expect(getLabels()).toEqual(['a-c', 'b-c', 'c-c'])
  })

  it('calls the listener an option has at the time of the change', async () => {
    const first = vi.fn()
    const second = vi.fn()
    const items = shallowRef([{ label: 'A', value: 'a', onChange: first }])
    const wrapper = mount(() => <CheckboxGroup options={items.value} />)
    await wrapper.find('input').setValue(true)
    items.value = [{ label: 'A', value: 'a', onChange: second }]
    await nextTick()
    await wrapper.find('input').setValue(false)
    expect(first).toHaveBeenCalledTimes(1)
    expect(second).toHaveBeenCalledTimes(1)
  })
})
