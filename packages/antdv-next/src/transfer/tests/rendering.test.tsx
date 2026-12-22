import { describe, expect, it } from 'vitest'
import { nextTick, reactive } from 'vue'
import Transfer from '..'
import { mount } from '/@tests/utils'

function createItems(count: number): { key: string, title: string, disabled?: boolean }[] {
  return Array.from({ length: count }, (_, i) => ({ key: `${i}`, title: `item-${i}` }))
}

describe('transfer item rendering', () => {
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
