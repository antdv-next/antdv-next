import { describe, expect, it, vi } from 'vitest'
import { defineComponent, h, nextTick, shallowRef } from 'vue'
import Tree from '..'
import { mount } from '/@tests/utils'

describe('tree render count', () => {
  it('does not render the nodes again when the tree renders with the same inputs', async () => {
    const titleRender = vi.fn((node: any) => node.title)
    const treeData = [{ key: 'p', title: 'parent', children: [{ key: 'c', title: 'child' }] }]
    const count = shallowRef(0)
    const switcher = shallowRef('first')
    const switcherIcon = () => h('i', { class: 'switcher' }, switcher.value)
    const icon = shallowRef<any>(switcherIcon)
    const wrapper = mount(defineComponent({
      setup: () => () => (
        <Tree
          checkable
          defaultExpandAll
          treeData={treeData}
          titleRender={titleRender}
          switcherIcon={icon.value}
          data-count={count.value}
        />
      ),
    }))
    await nextTick()
    const rendered = titleRender.mock.calls.length
    expect(rendered).toBeGreaterThan(0)
    expect(wrapper.findAll('.ant-tree-checkbox-inner')).toHaveLength(wrapper.findAll('.ant-tree-checkbox').length)

    count.value += 1
    await nextTick()
    expect(wrapper.find('[data-count="1"]').exists()).toBe(true)
    expect(titleRender).toHaveBeenCalledTimes(rendered)

    // A new icon still reaches the nodes
    icon.value = () => h('i', { class: 'switcher' }, 'second')
    await nextTick()
    expect(wrapper.find('.switcher').text()).toBe('second')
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
