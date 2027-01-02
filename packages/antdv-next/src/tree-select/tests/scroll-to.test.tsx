import { afterEach, describe, expect, it } from 'vitest'
import { nextTick, ref } from 'vue'
import TreeSelect from '..'
import { mount } from '/@tests/utils'

const treeData = [{ value: 'a', title: 'Alpha' }, { value: 'b', title: 'Beta' }]

describe('tree-select scrollTo', () => {
  afterEach(() => {
    document.body.innerHTML = ''
  })

  // The docs state that `scrollTo` has no effect when no tree node is rendered.
  // https://github.com/ant-design/ant-design/pull/60288
  it.each([
    ['closed popup', { open: false, treeData }],
    ['empty treeData', { open: true, treeData: [] }],
    ['empty filter result', { open: true, treeData, showSearch: true, searchValue: 'zzz' }],
    ['rendered nodes', { open: true, treeData }],
  ])('should not throw with %s', async (_, props) => {
    const treeSelectRef = ref<InstanceType<typeof TreeSelect>>()
    const wrapper = mount(() => <TreeSelect ref={treeSelectRef} {...props} />, { attachTo: document.body })
    await nextTick()

    const hasNodes = props.open && props.treeData.length > 0 && !('searchValue' in props)
    expect(document.querySelectorAll('.ant-select-tree-treenode:not([aria-hidden])').length > 0).toBe(hasNodes)

    expect(() => treeSelectRef.value!.scrollTo(120)).not.toThrow()
    expect(() => treeSelectRef.value!.scrollTo({ key: 'a', align: 'top' })).not.toThrow()
    expect(() => treeSelectRef.value!.scrollTo(undefined)).not.toThrow()
    wrapper.unmount()
  })
})
