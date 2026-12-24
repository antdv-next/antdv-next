import { afterEach, describe, expect, it, vi } from 'vitest'
import { h, nextTick, shallowRef } from 'vue'
import Button from '..'
import { mount } from '/@tests/utils'

const showWave = vi.hoisted(() => vi.fn())
vi.mock('../../_util/wave/useWave', () => ({ default: () => showWave }))

describe('button wave', () => {
  afterEach(() => showWave.mockClear())

  async function clickAfter(first: any, second: any = first) {
    const props = shallowRef(first)
    const wrapper = mount(() => h(Button, props.value, () => 'text'), { attachTo: document.body })
    await nextTick()
    props.value = second
    await nextTick()
    await nextTick()
    const node = wrapper.find('.ant-btn')
    Object.defineProperty(node.element, 'offsetWidth', { value: 10 })
    await node.trigger('click')
    wrapper.unmount()
    return showWave.mock.calls.length
  }

  it('shows for a bordered button', async () => {
    expect(await clickAfter({ type: 'default' })).toBe(1)
  })

  it.each(['text', 'link'])('does not show for a %s button', async (type) => {
    expect(await clickAfter({ type })).toBe(0)
  })

  it('stops when the button becomes a text button', async () => {
    expect(await clickAfter({ type: 'default' }, { type: 'text' })).toBe(0)
  })

  it('starts when a text button becomes a bordered one', async () => {
    expect(await clickAfter({ type: 'text' }, { type: 'default' })).toBe(1)
  })

  it('does not show while loading', async () => {
    expect(await clickAfter({ type: 'default' }, { type: 'default', loading: true })).toBe(0)
    showWave.mockClear()
    expect(await clickAfter({ type: 'default', loading: true }, { type: 'default' })).toBe(1)
  })

  it('does not show for a link element', async () => {
    expect(await clickAfter({ href: '#' })).toBe(0)
  })
  it('does not show when a button becomes a link element', async () => {
    expect(await clickAfter({ type: 'default' }, { type: 'default', href: '#' })).toBe(0)
  })
  it('shows when a link element becomes a button', async () => {
    expect(await clickAfter({ type: 'default', href: '#' }, { type: 'default' })).toBe(1)
  })
})
