import { mount } from '@vue/test-utils'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { computed, defineComponent, h, nextTick, ref } from 'vue'
import {
  BackTop,
  Badge,
  Breadcrumb,
  Collapse,
  CollapsePanel,
  Descriptions,
  DescriptionsItem,
  Drawer,
  Image,
  InputNumber,
  Listy,
  Menu,
  MenuItem,
  Modal,
  Segmented,
  Table,
  TableColumn,
  TabPane,
  Tabs,
  Tag,
  Timeline,
  TimelineItem,
  Transfer,
  TreeSelect,
} from '../../index'
import { useTrackedSlots } from '../hooks/useTrackedSlots'

async function flush() {
  await nextTick()
  await nextTick()
}

function createHost() {
  const evaluate = vi.fn()
  const render = vi.fn()
  const Host = defineComponent({
    props: ['extra'],
    setup(props, { slots }) {
      const tracked = useTrackedSlots(slots)
      const content = computed(() => {
        evaluate()
        return tracked.default?.()
      })
      return () => {
        render()
        return <div title={String(props.extra)}>{content.value}</div>
      }
    },
  })
  return { Host, evaluate, render }
}

describe('useTrackedSlots', () => {
  it('evaluates again when the slot is replaced, without an extra render', async () => {
    const { Host, evaluate, render } = createHost()
    const name = ref('a')
    const wrapper = mount(() => {
      const text = name.value
      return <Host>{{ default: () => text }}</Host>
    })
    name.value = 'b'
    await flush()
    expect(wrapper.text()).toBe('b')
    expect(evaluate).toHaveBeenCalledTimes(2)
    expect(render).toHaveBeenCalledTimes(2)
  })

  it('does not evaluate again for a slot the template marks as unchanged', async () => {
    const { Host, evaluate, render } = createHost()
    const extra = ref(0)
    const name = ref('a')
    // What a compiled template passes: a new function each time, flagged as stable
    const wrapper = mount(() => h(Host, { extra: extra.value }, { default: () => name.value, _: 1 }))
    extra.value = 1
    await flush()
    expect(render).toHaveBeenCalledTimes(2)
    expect(evaluate).toHaveBeenCalledTimes(1)
    name.value = 'b'
    await flush()
    expect(wrapper.text()).toBe('b')
  })
})

type Slot = (text: string) => Record<string, any>
const slot = (name: string): Slot => text => ({ [name]: () => <i>{text}</i> })
const transferProps = { dataSource: [{ key: '1', title: 'one' }] }

const cases: [string, (slots: Record<string, any>) => any, Slot][] = [
  ['Badge default', slots => <Badge count={1} v-slots={slots} />, slot('default')],
  ['Badge count', slots => <Badge v-slots={slots} />, slot('count')],
  ['Badge text', slots => <Badge status="success" v-slots={slots} />, slot('text')],
  ['Breadcrumb separator', slots => <Breadcrumb items={[{ title: 'a' }, { title: 'b' }]} v-slots={slots} />, slot('separator')],
  ['BackTop icon', slots => <BackTop visibilityHeight={0} v-slots={slots} />, slot('icon')],
  ['Modal closeIcon', slots => <Modal open getContainer={false} v-slots={slots} />, slot('closeIcon')],
  ['Modal modalRender', slots => <Modal open getContainer={false} v-slots={slots} />, slot('modalRender')],
  ['Drawer closeIcon', slots => <Drawer open getContainer={false} v-slots={slots} />, slot('closeIcon')],
  ['Segmented iconRender', slots => <Segmented options={[{ value: 'a', label: 'a' }]} v-slots={slots} />, slot('iconRender')],
  ['Tag closeIcon', slots => <Tag closable v-slots={slots} />, slot('closeIcon')],
  ['InputNumber addonBefore', slots => <InputNumber v-slots={slots} />, slot('addonBefore')],
  ['Image actionsRender', slots => <Image src="a.png" preview={{ open: true }} v-slots={slots} />, slot('actionsRender')],
  ['MenuItem extra', slots => <Menu><MenuItem key="1" v-slots={{ default: () => 'label', ...slots }} /></Menu>, slot('extra')],
  ['Table expandIcon', slots => (
    <Table
      columns={[{ title: 't', dataIndex: 'a' }]}
      dataSource={[{ key: 1, a: 1, children: [{ key: 2, a: 2 }] }]}
      v-slots={slots}
    />
  ), slot('expandIcon')],
  ...['dotRender', 'labelRender', 'contentRender', 'pending'].map(name =>
    [`Timeline ${name}`, (slots: any) => <Timeline items={[{ label: 'l', content: 'c' }]} v-slots={slots} />, slot(name)] as any),
  ['Timeline pendingDot', slots => <Timeline pending="p" items={[]} v-slots={slots} />, slot('pendingDot')],
  ...['actions', 'labelRender', 'selectionsIcon', 'default', 'render', 'footer'].map(name =>
    [`Transfer ${name}`, (slots: any) => <Transfer {...transferProps} v-slots={slots} />, slot(name)] as any),
  ['Transfer titles', slots => <Transfer {...transferProps} v-slots={slots} />, text => ({ titles: () => [<i>{text}</i>, <i>{text}</i>] })],
  ['Descriptions items', slots => <Descriptions v-slots={slots} />, text => ({
    default: () => <DescriptionsItem label="l"><i>{text}</i></DescriptionsItem>,
  })],
  ['Collapse panels', slots => <Collapse defaultActiveKey="1" v-slots={slots} />, text => ({
    default: () => <CollapsePanel key="1" header="h"><i>{text}</i></CollapsePanel>,
  })],
  ['Timeline items', slots => <Timeline v-slots={slots} />, text => ({
    default: () => <TimelineItem><i>{text}</i></TimelineItem>,
  })],
  ['Tabs panes', slots => <Tabs v-slots={slots} />, text => ({
    default: () => <TabPane key="1" tab="t"><i>{text}</i></TabPane>,
  })],
  ['Table columns', slots => <Table dataSource={[]} v-slots={slots} />, text => ({
    default: () => <TableColumn title={<i>{text}</i>} dataIndex="a" />,
  })],
]

describe('components follow their slots', () => {
  afterEach(() => {
    document.body.innerHTML = ''
  })

  it.each(cases)('%s', async (_, render, createSlots) => {
    const text = ref<string | null>(null)
    const wrapper = mount(() => {
      const current = text.value
      return render(current ? createSlots(current) : {})
    }, { attachTo: document.body })
    // Only the marked nodes, icons may render `<i>` as well
    const texts = () => new Set([...document.querySelectorAll('i')].map(node => node.textContent).filter(Boolean))
    await flush()
    expect(texts()).toEqual(new Set())
    text.value = 'first'
    await flush()
    expect(texts()).toEqual(new Set(['first']))
    text.value = 'second'
    await flush()
    expect(texts()).toEqual(new Set(['second']))
    text.value = null
    await flush()
    expect(texts()).toEqual(new Set())
    wrapper.unmount()
  })
})

it('Table keeps equal column children, and follows a changed one', async () => {
  const tick = ref(0)
  const align = ref<'left' | 'right'>('left')
  const bodyCell = vi.fn(({ text }: any) => text)
  const dataSource = [{ key: 1, a: 1 }]
  const wrapper = mount(() => (
    <div title={String(tick.value)}>
      <Table dataSource={dataSource} bodyCell={bodyCell}>
        <TableColumn title="A" dataIndex={['a']} align={align.value} />
      </Table>
    </div>
  ))
  await flush()
  const count = bodyCell.mock.calls.length
  tick.value += 1
  await flush()
  expect(bodyCell).toHaveBeenCalledTimes(count)
  align.value = 'right'
  await flush()
  expect(wrapper.find('tbody td').attributes('style')).toContain('right')
})

it('Listy follows a replaced itemRender slot', async () => {
  const text = ref('first')
  const wrapper = mount(() => {
    const current = text.value
    return <Listy items={[{ key: 'a' }]} rowKey="key" height={100} v-slots={{ itemRender: () => <i>{current}</i> }} />
  })
  await flush()
  expect(wrapper.text()).toBe('first')
  text.value = 'second'
  await flush()
  expect(wrapper.text()).toBe('second')
})

it('TreeSelect renders the nodes passed as children', async () => {
  const wrapper = mount(() => (
    <TreeSelect open>
      <TreeSelect.TreeNode key="1" value="1" title="one" />
    </TreeSelect>
  ), { attachTo: document.body })
  await flush()
  expect(document.querySelector('.ant-select-tree-title')?.textContent).toBe('one')
  wrapper.unmount()
})
