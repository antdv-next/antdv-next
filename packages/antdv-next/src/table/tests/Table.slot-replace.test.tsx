import { describe, expect, it, vi } from 'vitest'
import { defineComponent, h, nextTick, onUpdated, ref, shallowRef, watch } from 'vue'
import Table from '..'
import Card from '../../card'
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

  // Each render of a template passes new slot functions, Vue keeps the stable ones
  it.each(['div', 'ACard'])('does not re-render cells of a template slot when only other props change, inside %s', async (container) => {
    const loading = ref(false)
    const hit = vi.fn((text: any) => text)
    const wrapper = mount(defineComponent({
      components: { ATable: Table, ACard: Card },
      setup: () => ({ props, loading, hit }),
      template: `
        <${container}><ATable v-bind="props" :loading="loading">
          <template #bodyCell="{ text }"><b>{{ hit(text) }}</b></template>
          <template #headerCell="{ column }"><i>{{ hit(column.title) }}</i></template>
        </ATable></${container}>
      `,
    } as any))
    await nextTick()
    await nextTick()
    expect(hit).toHaveBeenCalled()
    hit.mockClear()

    loading.value = true
    await nextTick()
    await nextTick()
    expect(wrapper.find('.ant-spin').exists()).toBe(true)
    expect(hit).not.toHaveBeenCalled()
  })

  it('renders each cell once when a conditional slot and the data change together', async () => {
    const list = shallowRef(data)
    const hit = vi.fn((text: any) => text)
    const wrapper = mount(defineComponent({
      components: { ATable: Table },
      setup: () => ({ props, list, hit }),
      template: `
        <ATable v-bind="props" :data-source="list">
          <template v-if="true" #bodyCell="{ text }"><b>{{ hit(text) }}</b></template>
        </ATable>
      `,
    } as any))
    await nextTick()
    await nextTick()
    hit.mockClear()

    list.value = data.map(item => ({ ...item, name: `${item.name}-next` }))
    await nextTick()
    await nextTick()
    expect(wrapper.find('b').text()).toBe('John-next')
    expect(hit).toHaveBeenCalledTimes(4)
  })

  it('has the new content in the `updated` hook and post watchers of the parent', async () => {
    const second = ref(false)
    const seen: string[][] = []
    const wrapper = mount(defineComponent({
      components: { ATable: Table },
      setup() {
        // Needs the `@v-c/table` after 1.3.10 for the expanded content of virtual rows
        const selectors = virtual ? ['.head', '.body'] : ['.head', '.body', '.expanded']
        const read = () => selectors.map(selector => document.querySelector(selector)?.textContent ?? '')
        onUpdated(() => seen.push(read()))
        watch(second, () => seen.push(read()), { flush: 'post' })
        return { props, data, second, expandable: { defaultExpandedRowKeys: ['1'] } }
      },
      template: `
        <div>
          <ATable v-bind="props" :expandable="expandable">
            <template v-if="!second" #headerCell><i class="head">a</i></template>
            <template v-else #headerCell><i class="head">b</i></template>
            <template v-if="!second" #bodyCell><i class="body">a</i></template>
            <template v-else #bodyCell><i class="body">b</i></template>
            <template v-if="!second" #expandedRowRender><i class="expanded">a</i></template>
            <template v-else #expandedRowRender><i class="expanded">b</i></template>
          </ATable>
        </div>
      `,
    } as any), { attachTo: document.body })
    await nextTick()

    for (const [value, text] of [[true, 'b'], [false, 'a'], [true, 'b']] as const) {
      seen.length = 0
      second.value = value
      await nextTick()
      const expected = virtual ? [text, text] : [text, text, text]
      expect(seen).toEqual([expected, expected])
    }
    wrapper.unmount()
  })

  it('refreshes template slots that read a `v-for` item or switch with `v-if`', async () => {
    const list = shallowRef([{ id: 1, status: 'first' }])
    const wrapper = mount(defineComponent({
      components: { ATable: Table },
      setup: () => ({ props, list }),
      template: `
        <div>
          <ATable v-for="item in list" :key="item.id" v-bind="props">
            <template v-if="item.status === 'first'" #headerCell><i>if</i></template>
            <template v-else #headerCell><i>else</i></template>
            <template #bodyCell><b>{{ item.status }}</b></template>
          </ATable>
        </div>
      `,
    } as any))
    await nextTick()
    const read = () => [wrapper.find('i').text(), wrapper.find('b').text()]
    expect(read()).toEqual(['if', 'first'])

    list.value = [{ id: 1, status: 'second' }]
    await nextTick()
    await nextTick()
    expect(read()).toEqual(['else', 'second'])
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
