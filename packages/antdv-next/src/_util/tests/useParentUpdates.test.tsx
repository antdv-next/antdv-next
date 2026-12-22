import { mount } from '@vue/test-utils'
import { expect, it, vi } from 'vitest'
import { defineComponent, nextTick, ref } from 'vue'
import { useParentUpdates } from '../hooks/useParentUpdates'

it('counts the updates from the parent only, without an extra render', async () => {
  const own = ref(0)
  const extra = ref(0)
  const render = vi.fn()
  const Host = defineComponent({
    props: ['extra'],
    setup(props) {
      const parentUpdates = useParentUpdates()
      return () => {
        render()
        return <div>{[own.value, props.extra, parentUpdates.value].join()}</div>
      }
    },
  })
  const wrapper = mount(() => <Host extra={extra.value} />)
  expect(wrapper.text()).toBe('0,0,0')
  own.value = 1
  await nextTick()
  expect(wrapper.text()).toBe('1,0,0')
  extra.value = 1
  await nextTick()
  expect(wrapper.text()).toBe('1,1,1')
  own.value = 2
  await nextTick()
  expect(wrapper.text()).toBe('2,1,1')
  expect(render).toHaveBeenCalledTimes(4)
})

it('counts `$forceUpdate` of the component, without an extra render', async () => {
  const host = ref()
  const render = vi.fn()
  const Host = defineComponent(() => {
    const parentUpdates = useParentUpdates()
    return () => {
      render()
      return <div>{parentUpdates.value}</div>
    }
  })
  const wrapper = mount(() => <Host ref={host} />)
  for (let i = 1; i <= 2; i += 1) {
    host.value.$forceUpdate()
    await nextTick()
    expect(wrapper.text()).toBe(String(i))
    expect(render).toHaveBeenCalledTimes(1 + i)
  }
})
