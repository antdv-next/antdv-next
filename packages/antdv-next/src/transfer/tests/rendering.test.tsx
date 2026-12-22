import { describe, expect, it } from 'vitest'
import { defineComponent, nextTick, reactive, ref } from 'vue'
import Transfer from '..'
import { mount } from '/@tests/utils'

function createItems(count: number): { key: string, title: string, disabled?: boolean }[] {
  return Array.from({ length: count }, (_, i) => ({ key: `${i}`, title: `item-${i}` }))
}

const getItems = (wrapper: ReturnType<typeof mount>) => wrapper.findAll('.ant-transfer-list-content-item')

function disabledTitles(wrapper: ReturnType<typeof mount>) {
  return wrapper.findAll('.ant-transfer-list-content-item-disabled').map(item => item.attributes('title'))
}

describe('transfer item rendering', () => {
  it.each([false, true])('updates only the item that was toggled (controlled=%s)', async (controlled) => {
    let updates = 0
    const mixin = {
      updated(this: any) {
        if (this.$options.name === 'ATransferListItem') {
          updates += 1
        }
      },
    }
    const dataSource = createItems(20)
    const targetKeys = dataSource.slice(10).map(item => item.key)
    const classes = { item: 'custom-item' }
    const styles: any = { source: { item: { width: '1px' } }, target: { item: { width: '2px' } } }
    const selectedKeys = ref<any[]>(['12'])
    const onUpdate = (keys: any[]) => {
      selectedKeys.value = keys
    }
    const wrapper = mount(() => (
      <Transfer
        dataSource={dataSource}
        targetKeys={targetKeys}
        classes={classes}
        styles={styles}
        selectedKeys={controlled ? selectedKeys.value : undefined}
        onUpdate:selectedKeys={onUpdate}
      />
    ), { global: { mixins: [mixin] } } as any)
    expect(wrapper.findAll('.custom-item')).toHaveLength(20)
    expect(getItems(wrapper).map(item => item.attributes('style')))
      .toEqual(dataSource.map((_, i) => i < 10 ? 'width: 1px;' : 'width: 2px;'))

    updates = 0
    await getItems(wrapper)[3]!.trigger('click')
    await nextTick()
    expect(getItems(wrapper)[3]!.classes()).toContain('ant-transfer-list-content-item-checked')
    expect(updates).toBe(1)
  })

  it.each([
    ['none', undefined],
    ['shared', { item: 'custom-item' }],
    ['per side', { source: { item: 'custom-item' }, target: { item: 'custom-item' } }],
  ])('keeps the items when the parent renders equal inline styles (classes: %s)', async (_, classes) => {
    let updates = 0
    const mixin = {
      updated(this: any) {
        if (this.$options.name === 'ATransferListItem') {
          updates += 1
        }
      },
    }
    const dataSource = createItems(20)
    const targetKeys = dataSource.slice(10).map(item => item.key)
    const id = ref('one')
    const wrapper = mount(() => (
      <Transfer
        dataSource={dataSource}
        targetKeys={targetKeys}
        data-id={id.value}
        classes={classes}
        styles={{ item: { height: '9px' }, source: { item: { width: '1px' } } }}
      />
    ), { global: { mixins: [mixin] } } as any)

    updates = 0
    id.value = 'two'
    await nextTick()
    expect(wrapper.find('.ant-transfer').attributes('data-id')).toBe('two')
    expect(updates).toBe(0)
  })

  it('follows classes and styles that change', async () => {
    const dataSource = createItems(2)
    const name = ref('a')
    const wrapper = mount(() => (
      <Transfer
        dataSource={dataSource}
        targetKeys={['1']}
        classes={({ props }: any) => ({ item: `${name.value}-${props.selectedKeys?.length ?? 0}` })}
        styles={{ source: { item: { width: `${name.value.length}px` } } } as any}
        selectedKeys={name.value === 'a' ? [] : ['0']}
      />
    ))
    expect(wrapper.findAll('.a-0')).toHaveLength(2)
    name.value = 'bb'
    await nextTick()
    expect(wrapper.findAll('.bb-1')).toHaveLength(2)
    expect(getItems(wrapper)[0]!.attributes('style')).toContain('width: 2px')
  })

  it('refreshes plain side styles that are changed in place when the parent renders', async () => {
    const styles: any = { source: { item: { width: '1px' } }, target: { item: { width: '2px' } } }
    const titles = ref(['a', 'b'])
    const wrapper = mount(() => (
      <Transfer dataSource={createItems(2)} targetKeys={['1']} styles={styles} titles={titles.value} />
    ))
    const getStyles = () => getItems(wrapper).map(item => item.attributes('style'))
    expect(getStyles()).toEqual(['width: 1px;', 'width: 2px;'])

    styles.source.item.width = '3px'
    styles.target.item.width = '4px'
    titles.value = ['c', 'd']
    await nextTick()
    expect(getStyles()).toEqual(['width: 3px;', 'width: 4px;'])
  })

  it.each(['component', 'nested', 'array'])('refreshes the slots of components in labels when the parent renders: %s', async (type) => {
    let plain = 'a'
    const Tag = defineComponent((_, { slots }) => () => <i>{slots.default?.()}</i>)
    const label = () => <Tag>{{ default: () => plain }}</Tag>
    const labelRender = { component: label, nested: () => <b>{label()}</b>, array: () => [label(), '!'] }[type]
    const dataSource = createItems(2)
    const id = ref('one')
    const wrapper = mount(() => <Transfer dataSource={dataSource} data-id={id.value} labelRender={labelRender} />)
    const getLabels = () => wrapper.findAll('i').map(node => node.text())
    expect(getLabels()).toEqual(['a', 'a'])
    plain = 'b'
    id.value = 'two'
    await nextTick()
    expect(getLabels()).toEqual(['b', 'b'])
  })

  it('refreshes plain values read by stable render functions when the parent renders', async () => {
    let plain = 'a'
    const id = ref('one')
    const dataSource = createItems(2)
    const listStyle = { width: '100px' }
    const footer = () => <u>{plain}</u>
    const selectAllLabels = [() => `label-${plain}`, () => 'right']
    const slots = { default: () => <s>{plain}</s> }
    const wrapper = mount(() => (
      <div>
        <Transfer
          dataSource={dataSource}
          data-id={id.value}
          listStyle={listStyle}
          footer={footer}
          selectAllLabels={selectAllLabels}
        />
        <Transfer dataSource={dataSource} data-id={id.value} listStyle={listStyle} v-slots={slots} />
      </div>
    ))
    plain = 'b'
    dataSource[0]!.disabled = true
    id.value = 'two'
    await nextTick()
    expect(wrapper.findAll('u').map(node => node.text())).toEqual(['b', 'b'])
    expect(wrapper.findAll('s').map(node => node.text())).toEqual(['b', 'b'])
    expect(wrapper.find('.ant-transfer-list-header-selected').text()).toBe('label-b')
    expect(disabledTitles(wrapper)).toEqual(['item-0'])
  })

  it('follows items that are disabled in place', async () => {
    const reactiveSource = reactive(createItems(3))
    const plainSource = createItems(3)
    const titles = ref(['a', 'b'])
    const reactiveWrapper = mount(() => <Transfer dataSource={reactiveSource} />)
    const plainWrapper = mount(() => <Transfer dataSource={plainSource} titles={titles.value} />)

    reactiveSource[1]!.disabled = true
    await nextTick()
    expect(disabledTitles(reactiveWrapper)).toEqual(['item-1'])

    // Not reactive, picked up by the next render of the parent
    plainSource[1]!.disabled = true
    titles.value = ['c', 'd']
    await nextTick()
    expect(disabledTitles(plainWrapper)).toEqual(['item-1'])
  })

  it('looks up selected keys once per list for the move buttons', async () => {
    const count = 200
    const dataSource = createItems(count)
    dataSource[0]!.disabled = true
    let reads = 0
    const selectedKeys = new Proxy(dataSource.map(item => item.key), {
      get(target, property, receiver) {
        if (typeof property === 'string' && /^\d+$/.test(property)) {
          reads += 1
        }
        return Reflect.get(target, property, receiver)
      },
    })
    const wrapper = mount(() => <Transfer dataSource={dataSource} selectedKeys={selectedKeys} />)
    expect(wrapper.findAll('.ant-transfer-actions button').map(button => button.attributes('disabled'))).toEqual([undefined, ''])
    expect(reads).toBeLessThan(count * 20)
  })

  it('keeps the move buttons disabled while only disabled items are selected', async () => {
    const dataSource = reactive(createItems(3))
    dataSource[0]!.disabled = true
    const selectedKeys = reactive(['0'])
    const wrapper = mount(() => <Transfer dataSource={dataSource} selectedKeys={selectedKeys} />)
    const toRight = () => wrapper.findAll('.ant-transfer-actions button')[0]!.attributes('disabled')
    expect(toRight()).toBe('')
    selectedKeys.push('2')
    await nextTick()
    expect(toRight()).toBeUndefined()
    selectedKeys.pop()
    await nextTick()
    expect(toRight()).toBe('')
    dataSource[0]!.disabled = false
    await nextTick()
    expect(toRight()).toBeUndefined()
  })
})
