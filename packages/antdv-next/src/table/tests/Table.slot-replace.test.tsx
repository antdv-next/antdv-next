import { describe, expect, it, vi } from 'vitest'
import { h, nextTick, ref } from 'vue'
import Table from '..'
import { mount } from '/@tests/utils'

const columns = [
  { title: 'Name', dataIndex: 'name', key: 'name', width: 100 },
  { title: 'Age', dataIndex: 'age', key: 'age', width: 100 },
]

const data = [
  { key: '1', name: 'John', age: 32 },
  { key: '2', name: 'Jim', age: 42 },
]

describe.each([false, true])('table slot replacement (virtual: %s)', (virtual) => {
  const props = { columns, dataSource: data, pagination: false, virtual, scroll: { x: 200, y: 200 } }

  it('renders cells with the replaced bodyCell and headerCell slots', async () => {
    const alternate = ref(false)
    // Same as `v-if` / `v-else` on two templates with the same slot name.
    const gen = (prefix: string) => ({
      bodyCell: ({ text }: any) => h('b', { class: 'body' }, `${prefix}-${text}`),
      headerCell: ({ column }: any) => h('i', { class: 'header' }, `${prefix}-${column.title}`),
    })
    const first = gen('first')
    const second = gen('second')
    const wrapper = mount(() => h(Table as any, props, alternate.value ? second : first))
    await nextTick()
    const texts = (selector: string) => wrapper.findAll(selector).map(node => node.text())
    expect(texts('.body')).toEqual(['first-John', 'first-32', 'first-Jim', 'first-42'])
    expect(texts('.header')).toEqual(['first-Name', 'first-Age'])

    alternate.value = true
    await nextTick()
    expect(texts('.body')).toEqual(['second-John', 'second-32', 'second-Jim', 'second-42'])
    expect(texts('.header')).toEqual(['second-Name', 'second-Age'])
  })

  it('does not re-render cells when the parent passes the same slot again', async () => {
    const tick = ref(0)
    const slots = { bodyCell: vi.fn(({ text }: any) => text), headerCell: vi.fn(({ column }: any) => column.title) }
    mount(() => h(Table as any, { ...props, 'data-tick': tick.value }, slots))
    await nextTick()
    await nextTick()
    slots.bodyCell.mockClear()
    slots.headerCell.mockClear()

    tick.value += 1
    await nextTick()
    expect(slots.bodyCell).not.toHaveBeenCalled()
    expect(slots.headerCell).not.toHaveBeenCalled()
  })
})

describe('table filter slots', () => {
  it('picks up filterIcon and filterDropdown slots that are added, replaced or removed later', async () => {
    const step = ref(0)
    const gen = (text: string) => ({
      filterIcon: () => h('em', { class: 'icon' }, text),
      filterDropdown: () => h('p', { class: 'dropdown' }, text),
    })
    const steps = [{}, gen('first'), gen('second'), {}]
    const filterColumns = [{ ...columns[0], filters: [{ text: 'a', value: 'a' }], onFilter: () => true, filterDropdownProps: { open: true } }]
    const wrapper = mount(
      () => h(Table as any, { columns: filterColumns, dataSource: data, pagination: false }, steps[step.value]),
      { attachTo: document.body },
    )
    const read = () => [
      wrapper.find('.icon').exists() ? wrapper.find('.icon').text() : null,
      document.querySelector('.dropdown')?.textContent ?? null,
    ]
    const results = []
    for (let i = 0; i < steps.length; i += 1) {
      step.value = i
      await nextTick()
      await nextTick()
      results.push(read())
    }
    expect(results).toEqual([[null, null], ['first', 'first'], ['second', 'second'], [null, null]])
    wrapper.unmount()
  })
})
