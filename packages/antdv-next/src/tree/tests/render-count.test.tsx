import VcTree from '@v-c/tree'
import { describe, expect, it } from 'vitest'
import { h, nextTick, shallowRef } from 'vue'
import Tree from '..'
import { mount } from '/@tests/utils'

describe('tree render count', () => {
  it('passes the same switcher icon and checkbox to the nodes while the inputs are the same', async () => {
    const treeData = [{ key: 'p', title: 'parent', children: [{ key: 'c', title: 'child' }] }]
    const count = shallowRef(0)
    const icon = shallowRef<any>()
    const wrapper = mount(() => (
      <Tree checkable defaultExpandAll treeData={treeData} switcherIcon={icon.value} data-count={count.value} />
    ))
    const getVcProps = () => {
      const { switcherIcon, checkable } = wrapper.findComponent(VcTree as any).props() as any
      return { switcherIcon, checkable }
    }
    await nextTick()
    const before = getVcProps()
    // `@v-c/tree` only skips the nodes when the function is marked as pure
    expect(before.switcherIcon.pure).toBe(true)
    expect(wrapper.findAll('.ant-tree-checkbox-inner')).toHaveLength(2)

    count.value += 1
    await nextTick()
    expect(wrapper.find('[data-count="1"]').exists()).toBe(true)
    const after = getVcProps()
    // Compared outside of `toBe`, which would print the whole vnode on a failure
    expect(after.switcherIcon === before.switcherIcon).toBe(true)
    expect(after.checkable === before.checkable).toBe(true)

    // A new icon still reaches the nodes
    icon.value = h('i', { class: 'switcher' }, 'new')
    await nextTick()
    expect(getVcProps().switcherIcon === before.switcherIcon).toBe(false)
    expect(wrapper.find('.switcher').text()).toBe('new')
    wrapper.unmount()
  })

  it('renders a switcher icon that reads plain state again with the tree', async () => {
    let text = 'first'
    const showLine = { showLeafIcon: true }
    const switcherIcon = () => h('i', { class: 'switcher' }, text)
    const treeData = [{ key: 'p', title: 'parent', children: [{ key: 'c', title: 'child' }] }]
    const count = shallowRef(0)
    const wrapper = mount(() => [
      <Tree class="icon" defaultExpandAll treeData={treeData} switcherIcon={switcherIcon} data-count={count.value} />,
      <Tree class="line" defaultExpandAll treeData={treeData} showLine={showLine} data-count={count.value} />,
    ])
    await nextTick()
    expect(wrapper.find('.icon .switcher').text()).toBe('first')
    expect(wrapper.find('.line .anticon-file').exists()).toBe(true)

    text = 'second'
    showLine.showLeafIcon = false
    count.value += 1
    await nextTick()
    expect(wrapper.find('.icon .switcher').text()).toBe('second')
    expect(wrapper.find('.line .anticon-file').exists()).toBe(false)
    wrapper.unmount()
  })
})
