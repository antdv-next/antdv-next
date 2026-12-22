import { describe, expect, it, vi } from 'vitest'
import { nextTick, shallowRef } from 'vue'
import Checkbox, { CheckboxGroup } from '..'
import { mount } from '/@tests/utils'

describe('checkboxGroup value order', () => {
  it('orders checked values without repeatedly scanning the options', async () => {
    const values = Array.from({ length: 64 }, (_, index) => index)
    let reads = 0
    const options = values.map(value => ({
      label: `Option ${value}`,
      get value() {
        reads += 1
        return value
      },
    }))
    const onChange = vi.fn()
    const wrapper = mount(() => (
      <CheckboxGroup
        options={options}
        defaultValue={values.slice(1).reverse()}
        onChange={onChange}
      />
    ))

    reads = 0
    await wrapper.findAll('input')[0]!.setValue(true)
    expect(onChange).toHaveBeenCalledWith(values)
    // Allow re-renders without relying on wall-clock timing.
    expect(reads).toBeLessThan(values.length * 20)
  })

  it('uses the latest option order and distinguishes numeric and string values', async () => {
    const onChange = vi.fn()
    const options = shallowRef<(string | number)[]>([1, '1', 'other'])
    const wrapper = mount(() => (
      <CheckboxGroup options={options.value} value={[1, '1']} onChange={onChange} />
    ))
    await wrapper.findAll('input')[2]!.setValue(true)
    expect(onChange).toHaveBeenLastCalledWith([1, '1', 'other'])

    options.value = ['1', 'other', 1]
    await nextTick()
    await wrapper.findAll('input')[1]!.trigger('change')
    expect(onChange).toHaveBeenLastCalledWith(['1', 'other', 1])
  })

  it('keeps the checked order for groups using slots', async () => {
    const onChange = vi.fn()
    const wrapper = mount(() => (
      <CheckboxGroup defaultValue={['C', 'B']} onChange={onChange}>
        <Checkbox value="A">A</Checkbox>
        <Checkbox value="B">B</Checkbox>
        <Checkbox value="C">C</Checkbox>
      </CheckboxGroup>
    ))
    await wrapper.findAll('input')[0]!.setValue(true)
    expect(onChange).toHaveBeenLastCalledWith(['C', 'B', 'A'])
  })
})
