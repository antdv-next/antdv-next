import { describe, expect, it } from 'vitest'
import { nextTick, reactive, ref } from 'vue'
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
