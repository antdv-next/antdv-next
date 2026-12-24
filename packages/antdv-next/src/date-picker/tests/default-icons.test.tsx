import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { createApp, createSSRApp, defineComponent, h, nextTick, reactive } from 'vue'
import { DatePicker, DateRangePicker, TimePicker } from '../../index'

// In an app of `createSSRApp`, a component vnode that still has the `el` of an earlier mount
// takes over that element instead of creating a new one. The default icons are kept between
// renders, so they must not be such a vnode.
describe.each([['createApp', createApp], ['createSSRApp', createSSRApp]])('default picker icons in %s', (_, create) => {
  let app: ReturnType<typeof createApp>
  let container: HTMLElement
  const onError = vi.fn()

  beforeEach(() => {
    // Hydrating an empty container is a full mount with a warning
    vi.spyOn(console, 'warn').mockImplementation(() => {})
    container = document.createElement('div')
    document.body.appendChild(container)
  })

  afterEach(() => {
    app.unmount()
    container.remove()
    onError.mockClear()
    vi.restoreAllMocks()
  })

  function render(Comp: any) {
    const props = reactive<Record<string, any>>({})
    app = create(defineComponent(() => () => h(Comp, { ...props })))
    app.config.errorHandler = onError
    app.mount(container)
    return props
  }

  it.each([
    ['DatePicker', DatePicker, 'suffixIcon', '.ant-picker-suffix'],
    ['TimePicker', TimePicker, 'suffixIcon', '.ant-picker-suffix'],
    ['RangePicker', DateRangePicker, 'suffixIcon', '.ant-picker-suffix'],
    ['RangePicker', DateRangePicker, 'separator', '.ant-picker-range-separator'],
  ])('%s shows the default $2 again after custom content', async (_name, Comp, prop, selector) => {
    const props = render(Comp)
    await nextTick()
    const getContent = () => container.querySelector(selector)?.innerHTML
    const getIcon = () => container.querySelector(`${selector} .anticon`)?.outerHTML
    const initial = getIcon()
    expect(initial).toBeDefined()

    for (let i = 0; i < 2; i += 1) {
      props[prop] = h('b', 'custom')
      await nextTick()
      expect(getContent()).toContain('<b>custom</b>')

      props[prop] = undefined
      await nextTick()
      expect(getIcon()).toBe(initial)
      expect(getContent()).not.toContain('custom')
    }

    // Later updates still work
    props.disabled = true
    await nextTick()
    expect(container.querySelector('input')!.disabled).toBe(true)
    expect(onError).not.toHaveBeenCalled()
  })
})
