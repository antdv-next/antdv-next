import { describe, expect, it, vi } from 'vitest'
import { nextTick, reactive, ref, shallowRef, triggerRef } from 'vue'
import Checkbox, { CheckboxGroup } from '..'
import { mount } from '/@tests/utils'

describe('checkboxGroup registration', () => {
  describe.each(['options', 'slots'] as const)('%s', (source) => {
    it.each([false, true])('excludes removed values from the next change (controlled: %s)', async (controlled) => {
      const showFirst = ref(true)
      const selected = ref(['A'])
      const onChange = vi.fn()
      const onUpdateValue = vi.fn((value: string[]) => {
        selected.value = value
      })
      const wrapper = mount(() => (
        <CheckboxGroup
          defaultValue={['A']}
          value={controlled ? selected.value : undefined}
          options={source === 'options' ? (showFirst.value ? ['A', 'B'] : ['B']) : undefined}
          onChange={onChange}
          {...{ 'onUpdate:value': onUpdateValue }}
        >
          {source === 'slots' && (
            <>
              {showFirst.value && <Checkbox value="A">A</Checkbox>}
              <Checkbox value="B">B</Checkbox>
            </>
          )}
        </CheckboxGroup>
      ))

      expect(wrapper.findAll('input')).toHaveLength(2)
      showFirst.value = false
      await nextTick()
      expect(wrapper.findAll('input')).toHaveLength(1)
      expect(onChange).not.toHaveBeenCalled()
      expect(onUpdateValue).not.toHaveBeenCalled()

      await wrapper.get('input').setValue(true)
      expect(onChange).toHaveBeenLastCalledWith(['B'])
      expect(onUpdateValue).toHaveBeenLastCalledWith(['B'])
      expect(selected.value).toEqual(['B'])
      wrapper.unmount()
    })
  })

  it('replaces the registered value when a checkbox value changes', async () => {
    const value = ref('A')
    const showFirst = ref(true)
    const onChange = vi.fn()
    const wrapper = mount(() => (
      <CheckboxGroup defaultValue={['A']} onChange={onChange}>
        {showFirst.value && <Checkbox value={value.value}>{value.value}</Checkbox>}
        <Checkbox value="B">B</Checkbox>
      </CheckboxGroup>
    ))

    value.value = 'C'
    await nextTick()
    await wrapper.findAll('input')[0]!.setValue(true)
    expect(onChange).toHaveBeenLastCalledWith(['C'])

    await wrapper.findAll('input')[1]!.setValue(true)
    expect(onChange).toHaveBeenLastCalledWith(['C', 'B'])

    showFirst.value = false
    await nextTick()
    await wrapper.get('input').setValue(false)
    expect(onChange).toHaveBeenLastCalledWith([])
    wrapper.unmount()
  })

  it.each([false, true])('respects skipGroup on mount and after toggling (initial: %s)', async (initialSkipGroup) => {
    const skipGroup = ref(initialSkipGroup)
    const onChange = vi.fn()
    const wrapper = mount(() => (
      <CheckboxGroup value={['A']} onChange={onChange}>
        <Checkbox value="A" skipGroup={skipGroup.value}>A</Checkbox>
        <Checkbox value="B">B</Checkbox>
      </CheckboxGroup>
    ))

    for (const skip of [initialSkipGroup, !initialSkipGroup, initialSkipGroup]) {
      skipGroup.value = skip
      await nextTick()
      await wrapper.findAll('input')[1]!.trigger('change')
      expect(onChange).toHaveBeenLastCalledWith(skip ? ['B'] : ['A', 'B'])
    }
    wrapper.unmount()
  })

  // https://github.com/ant-design/ant-design/pull/59988
  it('keeps a checked value registered until its last matching option unmounts', async () => {
    const showFirst = ref(true)
    const showSecond = ref(true)
    const onChange = vi.fn()
    const wrapper = mount(() => (
      <CheckboxGroup defaultValue={['shared']} onChange={onChange}>
        {showFirst.value && <Checkbox value="shared">First</Checkbox>}
        {showSecond.value && <Checkbox value="shared">Second</Checkbox>}
        <Checkbox value="other">Other</Checkbox>
        <Checkbox value="last">Last</Checkbox>
      </CheckboxGroup>
    ))

    showFirst.value = false
    await nextTick()
    const inputs = () => wrapper.findAll('input')
    expect((inputs()[0]!.element as HTMLInputElement).checked).toBe(true)
    await inputs()[1]!.setValue(true)
    expect(onChange).toHaveBeenLastCalledWith(['shared', 'other'])

    showSecond.value = false
    await nextTick()
    await inputs()[1]!.setValue(true)
    expect(onChange).toHaveBeenLastCalledWith(['other', 'last'])
    wrapper.unmount()
  })

  it('registers an option again when it is remounted', async () => {
    const showFirst = ref(true)
    const onChange = vi.fn()
    const wrapper = mount(() => (
      <CheckboxGroup defaultValue={['A']} onChange={onChange}>
        {showFirst.value && <Checkbox value="A">A</Checkbox>}
        <Checkbox value="B">B</Checkbox>
      </CheckboxGroup>
    ))

    showFirst.value = false
    await nextTick()
    showFirst.value = true
    await nextTick()
    await wrapper.findAll('input')[1]!.setValue(true)
    expect(onChange).toHaveBeenLastCalledWith(['A', 'B'])
    wrapper.unmount()
  })

  it('removes options whose number and string values have the same text', async () => {
    const options = ref<{ value: string | number, label: string }[]>([
      { value: 1, label: 'Number one' },
      { value: '1', label: 'String one' },
      { value: 'other', label: 'Other' },
    ])
    const onChange = vi.fn()
    const wrapper = mount(() => (
      <CheckboxGroup defaultValue={[1, '1']} options={options.value} onChange={onChange} />
    ))

    options.value = [
      { value: 'new', label: 'New' },
      { value: 'other', label: 'Other' },
    ]
    await nextTick()

    expect(wrapper.text()).not.toContain('Number one')
    expect(wrapper.text()).not.toContain('String one')
    expect(wrapper.findAll('input')).toHaveLength(2)
    await wrapper.findAll('input')[0]!.setValue(true)
    expect(onChange).toHaveBeenLastCalledWith(['new'])
    wrapper.unmount()
  })

  it('does not leave stale options when number and string values share the same text', async () => {
    const options = ref<{ value: string | number, label: string }[]>([
      { value: 1, label: 'Number one' },
      { value: '1', label: 'String one' },
      { value: 'other', label: 'Other' },
    ])
    const wrapper = mount(() => <CheckboxGroup options={options.value} />)

    options.value = [
      { value: 'other', label: 'Other' },
      { value: '1', label: 'String one' },
    ]
    await nextTick()

    expect(wrapper.findAll('input')).toHaveLength(2)
    expect(wrapper.findAll('label').map(label => label.text())).toEqual(['Other', 'String one'])
    wrapper.unmount()
  })

  describe.each(['options', 'slots'] as const)('object values from %s', (source) => {
    it.each([
      ['ref', 'plain'],
      ['shallowRef', 'plain'],
      ['ref', 'reactive'],
      ['shallowRef', 'reactive'],
    ])('accumulates selections (v-model: %s, options: %s)', async (model, optionType) => {
      const rawOptions = [
        { label: 'o1', value: { id: 1 } },
        { label: 'o2', value: { id: 2 } },
        { label: 'o3', value: { id: 3 } },
      ]
      const options = optionType === 'reactive' ? reactive(rawOptions) : rawOptions
      const selected = model === 'ref' ? ref<any[]>([]) : shallowRef<any[]>([])
      const onChange = vi.fn()
      const wrapper = mount(() => (
        <CheckboxGroup
          v-model:value={selected.value}
          options={source === 'options' ? options : undefined}
          onChange={onChange}
        >
          {source === 'slots' && options.map(item => <Checkbox key={item.label} value={item.value}>{item.label}</Checkbox>)}
        </CheckboxGroup>
      ))
      const inputs = wrapper.findAll('input')
      const getChecked = () => inputs.map(input => (input.element as HTMLInputElement).checked)

      await inputs[0]!.setValue(true)
      await inputs[1]!.setValue(true)
      await inputs[2]!.setValue(true)
      expect(getChecked()).toEqual([true, true, true])
      expect(onChange.mock.calls.map(([val]) => val.map((item: any) => item.id))).toEqual([[1], [1, 2], [1, 2, 3]])
      // The emitted values are the ones given by the options
      onChange.mock.lastCall![0].forEach((val: any, index: number) => {
        expect(val).toBe(options[index]!.value)
      })

      await inputs[1]!.setValue(false)
      expect(getChecked()).toEqual([true, false, true])
      expect(selected.value.map(item => item.id)).toEqual([1, 3])
      wrapper.unmount()
    })
  })

  it('drops an unmounted object value and follows in-place changes of the bound array', async () => {
    const options = shallowRef([{ id: 1 }, { id: 2 }, { id: 3 }].map(value => ({ label: `o${value.id}`, value })))
    const [first, second, third] = options.value
    const selected = ref<any[]>([first!.value])
    const wrapper = mount(() => <CheckboxGroup v-model:value={selected.value} options={options.value} />)
    const getChecked = () => wrapper.findAll('input').map(input => (input.element as HTMLInputElement).checked)

    selected.value.push(second!.value)
    await nextTick()
    expect(getChecked()).toEqual([true, true, false])

    options.value = [second!, third!]
    await nextTick()
    await wrapper.findAll('input')[1]!.setValue(true)
    expect(selected.value.map(item => item.id)).toEqual([2, 3])
    wrapper.unmount()
  })

  it.each(['options', 'slots'] as const)('toggles on top of in-place changes of a shallowRef (%s)', async (source) => {
    const selected = shallowRef(['A', 'B'])
    const onChange = vi.fn()
    const wrapper = mount(() => (
      <CheckboxGroup
        value={selected.value}
        options={source === 'options' ? ['A', 'B', 'C', 'D'] : undefined}
        onChange={onChange}
      >
        {source === 'slots' && ['A', 'B', 'C', 'D'].map(item => <Checkbox key={item} value={item}>{item}</Checkbox>)}
      </CheckboxGroup>
    ))
    const inputs = wrapper.findAll('input')

    selected.value.pop()
    selected.value.push('C')
    triggerRef(selected)
    await nextTick()
    await inputs[3]!.trigger('change')
    expect(onChange).toHaveBeenLastCalledWith(['A', 'C', 'D'])
    wrapper.unmount()
  })

  it.each(['options', 'slots'] as const)('shows in-place changes of a shallowRef once `disabled` changes (%s)', async (source) => {
    const selected = shallowRef(['A'])
    const loading = ref(false)
    const wrapper = mount(() => (
      <CheckboxGroup
        value={selected.value}
        disabled={loading.value}
        options={source === 'options' ? ['A', 'B', 'C'] : undefined}
      >
        {source === 'slots' && ['A', 'B', 'C'].map(item => <Checkbox key={item} value={item}>{item}</Checkbox>)}
      </CheckboxGroup>
    ))
    const getChecked = () => wrapper.findAll('input').map(input => (input.element as HTMLInputElement).checked)

    for (const [change, expected] of [
      [() => selected.value.push('B'), [true, true, false]],
      [() => selected.value.shift(), [false, true, false]],
    ] as const) {
      loading.value = true
      await nextTick()
      change()
      triggerRef(selected)
      loading.value = false
      await nextTick()
      expect(getChecked()).toEqual(expected)
    }
    wrapper.unmount()
  })

  it.each(['options', 'slots'] as const)('checks a checkbox that mounts after its value was added in place (%s)', async (source) => {
    const selected = shallowRef(['A'])
    const items = ref(['A', 'B'])
    const onChange = vi.fn()
    const wrapper = mount(() => (
      <CheckboxGroup
        value={selected.value}
        options={source === 'options' ? items.value : undefined}
        onChange={onChange}
      >
        {source === 'slots' && items.value.map(item => <Checkbox key={item} value={item}>{item}</Checkbox>)}
      </CheckboxGroup>
    ))

    selected.value.push('C')
    items.value = ['A', 'B', 'C']
    await nextTick()
    const inputs = wrapper.findAll('input')
    expect(inputs.map(input => (input.element as HTMLInputElement).checked)).toEqual([true, false, true])
    await inputs[2]!.trigger('change')
    expect(onChange).toHaveBeenLastCalledWith(['A'])
    wrapper.unmount()
  })
})
