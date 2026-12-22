import type { PanelProps } from '../interface'
import { afterAll, afterEach, beforeAll, describe, expect, it, vi } from 'vitest'
import { defineComponent, h, nextTick, reactive, ref, shallowRef } from 'vue'
import Splitter, { SplitterPanel } from '..'
import { mount, triggerResize } from '/@tests/utils'

function dispatchMouseEvent(target: EventTarget, type: string, pageX: number) {
  const event = new MouseEvent(type, { bubbles: true, cancelable: true })
  Object.defineProperty(event, 'pageX', { value: pageX })
  Object.defineProperty(event, 'pageY', { value: 0 })
  target.dispatchEvent(event)
}

async function dragSteps(steps: number) {
  dispatchMouseEvent(document.querySelector('.ant-splitter-bar-dragger')!, 'mousedown', 0)
  await nextTick()
  for (let i = 1; i <= steps; i += 1) {
    dispatchMouseEvent(window, 'mousemove', i)
    await nextTick()
  }
  dispatchMouseEvent(window, 'mouseup', steps)
  await nextTick()
}

const basis = () => [...document.querySelectorAll<HTMLElement>('.ant-splitter-panel')].map(node => node.style.flexBasis)

describe('splitter panel content rendering', () => {
  const originOffsetWidth = Object.getOwnPropertyDescriptor(HTMLElement.prototype, 'offsetWidth')!
  let wrapper: ReturnType<typeof mount> | undefined

  beforeAll(() => {
    Object.defineProperty(HTMLElement.prototype, 'offsetWidth', { configurable: true, get: () => 100 })
  })

  afterEach(() => {
    wrapper?.unmount()
    document.body.innerHTML = ''
  })

  afterAll(() => {
    Object.defineProperty(HTMLElement.prototype, 'offsetWidth', originOffsetWidth)
  })

  const mountSplitter = async (render: () => any) => {
    wrapper = mount(render, { attachTo: document.body })
    triggerResize(document.querySelector('.ant-splitter') as HTMLElement)
    // The size observer reports on the next frame
    await new Promise(resolve => setTimeout(resolve, 30))
    return wrapper
  }

  it('does not render the panel content while dragging', async () => {
    const slot = vi.fn()
    const childRender = vi.fn()
    const Child = defineComponent((_, { slots }) => () => {
      childRender()
      return <i>{slots.default?.()}</i>
    })
    const count = ref(0)
    await mountSplitter(() => (
      <Splitter>
        <SplitterPanel>
          {{
            default: () => {
              slot()
              return (
                <Child>
                  {{ default: () => count.value }}
                </Child>
              )
            },
          }}
        </SplitterPanel>
        <SplitterPanel>
          {{
            default: () => {
              slot()
              return <Child>{{ default: () => 'second' }}</Child>
            },
          }}
        </SplitterPanel>
      </Splitter>
    ))
    expect(basis()).toEqual(['50px', '50px'])
    slot.mockClear()
    childRender.mockClear()

    await dragSteps(10)
    expect(basis()).toEqual(['60px', '40px'])
    expect(slot).not.toHaveBeenCalled()
    expect(childRender).not.toHaveBeenCalled()

    count.value = 1
    await nextTick()
    expect(document.querySelector('i')!.textContent).toBe('1')
  })

  it('renders only the panel whose reactive content changed', async () => {
    const text = ref('a')
    const list = reactive(['x'])
    const second = vi.fn(() => list.join())
    await mountSplitter(() => (
      <Splitter>
        <SplitterPanel>{{ default: () => text.value }}</SplitterPanel>
        <SplitterPanel>{{ default: second }}</SplitterPanel>
      </Splitter>
    ))
    second.mockClear()
    text.value = 'b'
    await nextTick()
    expect(wrapper!.text()).toBe('bx')
    expect(second).not.toHaveBeenCalled()
    list.push('y')
    await nextTick()
    expect(wrapper!.text()).toBe('bx,y')
  })

  it.each([
    ['plain slot functions', 0],
    ['slots compiled as stable', 1],
    ['slots compiled as dynamic', 2],
  ])('refreshes non-reactive content when the parent renders: %s', async (_, flag) => {
    let plain = 'a'
    const lazy = ref(false)
    const withFlag = (slots: Record<string, any>) => flag ? { ...slots, _: flag } : slots
    await mountSplitter(() => h(Splitter, { lazy: lazy.value }, withFlag({
      default: () => [h(SplitterPanel, null, withFlag({ default: () => plain }))],
    })))
    expect(wrapper!.text()).toBe('a')
    plain = 'b'
    lazy.value = true
    await nextTick()
    expect(wrapper!.text()).toBe('b')
  })

  it('refreshes non-reactive content of a shared slot object when the parent renders', async () => {
    let plain = 'a'
    const lazy = ref(false)
    const slots = { default: () => plain }
    await mountSplitter(() => <Splitter lazy={lazy.value}><SplitterPanel v-slots={slots} /></Splitter>)
    plain = 'b'
    lazy.value = true
    await nextTick()
    expect(wrapper!.text()).toBe('b')
  })

  it('refreshes non-reactive content on `$forceUpdate`', async () => {
    let text = 'first'
    const splitter = ref()
    const slots = { $stable: true, default: () => [<SplitterPanel>{{ default: () => text }}</SplitterPanel>, <SplitterPanel>b</SplitterPanel>] }
    await mountSplitter(() => <Splitter ref={splitter} v-slots={slots} />)
    text = 'second'
    splitter.value.$forceUpdate()
    await nextTick()
    expect(document.querySelector('.ant-splitter-panel')!.textContent).toBe('second')
  })

  it('follows panels that are added, resized or removed', async () => {
    const panels = shallowRef<(PanelProps & { text: string })[]>([{ text: 'a' }, { text: 'b' }])
    await mountSplitter(() => (
      <Splitter>
        {panels.value.map(({ text, ...rest }) => <SplitterPanel {...rest}>{{ default: () => text }}</SplitterPanel>)}
      </Splitter>
    ))
    panels.value = [{ text: 'c', size: 20 }, { text: 'd' }]
    await nextTick()
    expect(wrapper!.text()).toBe('cd')
    expect(basis()).toEqual(['20px', '80px'])
    panels.value = [{ text: 'c', size: 20 }, { text: 'd', size: 30 }, { text: 'e' }]
    await nextTick()
    expect(wrapper!.text()).toBe('cde')
    expect(basis()).toEqual(['20px', '30px', '50px'])
    panels.value = [{ text: 'e' }]
    await nextTick()
    expect(wrapper!.text()).toBe('e')
  })
})
