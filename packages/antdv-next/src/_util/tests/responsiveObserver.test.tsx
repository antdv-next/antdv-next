import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { nextTick, reactive, ref } from 'vue'
import Avatar from '../../avatar'
import ConfigProvider from '../../config-provider'
import Row from '../../grid/row'
import theme from '../../theme'
import { mount } from '/@tests/utils'

class MockMediaQueryList {
  listeners = new Set<(event: { matches: boolean }) => void>()
  query: string
  getWidth: () => number

  constructor(query: string, getWidth: () => number) {
    this.query = query
    this.getWidth = getWidth
  }

  get matches() {
    const [, type, size] = this.query.match(/(min|max)-width: ([\d.]+)px/)!
    return type === 'min' ? this.getWidth() >= Number(size) : this.getWidth() <= Number(size)
  }

  addEventListener(_: string, listener: any) {
    this.listeners.add(listener)
  }

  removeEventListener(_: string, listener: any) {
    this.listeners.delete(listener)
  }
}

describe('responsiveObserver', () => {
  let width = 1000
  let lists: MockMediaQueryList[] = []
  const countListeners = () => lists.reduce((count, list) => count + list.listeners.size, 0)
  const resize = async (nextWidth: number) => {
    const before = lists.map(list => list.matches)
    width = nextWidth
    lists.forEach((list, index) => {
      if (list.matches !== before[index])
        list.listeners.forEach(listener => listener({ matches: list.matches }))
    })
    await nextTick()
  }
  const flush = async () => {
    await nextTick()
    await nextTick()
  }

  beforeEach(() => {
    width = 1000
    lists = []
    vi.spyOn(window, 'matchMedia').mockImplementation((query) => {
      const list = new MockMediaQueryList(query, () => width)
      lists.push(list)
      return list as any
    })
  })

  afterEach(() => {
    vi.restoreAllMocks()
  })

  const getSizes = (wrapper: any) =>
    wrapper.findAll('.ant-avatar').map((avatar: any) => avatar.element.style.width)

  it.each([1, 20])('registers every media query once for %i instances mounted together', async (count) => {
    const wrapper = mount(() => Array.from({ length: count }, (_, i) => <Row key={i} gutter={{ xs: 8 }} />))
    await flush()
    expect(window.matchMedia).toHaveBeenCalledTimes(7)
    expect(countListeners()).toBe(7)

    wrapper.unmount()
    expect(countListeners()).toBe(0)
  })

  it('keeps the other rows up to date while rows start and stop using breakpoints', async () => {
    const responsive = { xs: 'top', md: 'middle', xl: 'bottom' } as const
    const aligns = ref<any[]>([responsive, 'top', 'top'])
    const wrapper = mount(() => aligns.value.map((align, i) => <Row key={i} align={align} />))
    const getAligns = () => wrapper.findAll('.ant-row').map(row => row.classes().find(cls => /top|middle|bottom/.test(cls)))
    await flush()
    expect(getAligns()).toEqual(['ant-row-middle', 'ant-row-top', 'ant-row-top'])
    expect(countListeners()).toBe(7)

    // The first row goes on observing, the others join and leave
    await resize(1300)
    aligns.value = [responsive, responsive, responsive]
    await nextTick()
    expect(getAligns()).toEqual(['ant-row-bottom', 'ant-row-bottom', 'ant-row-bottom'])
    await resize(800)
    expect(getAligns()).toEqual(['ant-row-middle', 'ant-row-middle', 'ant-row-middle'])
    aligns.value = [responsive, 'top', 'top']
    await flush()
    await resize(1300)
    expect(getAligns()).toEqual(['ant-row-bottom', 'ant-row-top', 'ant-row-top'])

    // Nobody observes while the screen changes, then two rows start again
    aligns.value = ['top', 'top', 'top']
    await flush()
    expect(countListeners()).toBe(0)
    await resize(800)
    aligns.value = ['top', responsive, responsive]
    await nextTick()
    expect(getAligns()).toEqual(['ant-row-top', 'ant-row-middle', 'ant-row-middle'])

    wrapper.unmount()
    expect(countListeners()).toBe(0)
  })

  it('updates every instance, including one mounted later, until it unmounts', async () => {
    const size = { xs: 10, sm: 20, md: 30, lg: 40, xl: 50 }
    const count = ref(2)
    const wrapper = mount(() => Array.from({ length: count.value }, (_, i) => <Avatar key={i} size={size}>A</Avatar>))
    await flush()
    expect(getSizes(wrapper)).toEqual(['40px', '40px'])

    await resize(800)
    expect(getSizes(wrapper)).toEqual(['30px', '30px'])

    count.value = 3
    await flush()
    expect(getSizes(wrapper)).toEqual(['30px', '30px', '30px'])
    expect(countListeners()).toBe(14)

    count.value = 1
    await flush()
    await resize(1300)
    expect(getSizes(wrapper)).toEqual(['50px'])
    expect(countListeners()).toBe(7)

    wrapper.unmount()
    expect(countListeners()).toBe(0)
  })

  it('registers again after the last instance is gone', async () => {
    const render = () => <Avatar size={{ xs: 10, md: 30, xl: 50 }}>A</Avatar>
    const first = mount(render)
    await flush()
    expect(getSizes(first)).toEqual(['30px'])
    first.unmount()

    width = 1300
    const second = mount(render)
    await flush()
    expect(getSizes(second)).toEqual(['50px'])
    expect(countListeners()).toBe(7)
    second.unmount()
  })

  it('queries the screen again for a component mounted later', async () => {
    const render = () => <Avatar size={{ xs: 10, md: 30, xl: 50 }}>A</Avatar>
    const first = mount(render)
    await flush()
    // Changed without an event, as tests that replace `matchMedia` do
    width = 1300
    const second = mount(render)
    await flush()
    expect(getSizes(second)).toEqual(['50px'])
    first.unmount()
    second.unmount()
    expect(countListeners()).toBe(0)
  })

  it('subscribes again only when the breakpoints of the theme change', async () => {
    const themeConfig = reactive<any>({ algorithm: theme.defaultAlgorithm, token: {} })
    const wrapper = mount(() => (
      <ConfigProvider theme={themeConfig}>
        <Avatar size={{ md: 30, xl: 50 }}>A</Avatar>
      </ConfigProvider>
    ))
    await flush()
    expect(getSizes(wrapper)).toEqual(['30px'])
    expect(window.matchMedia).toHaveBeenCalledTimes(7)

    themeConfig.algorithm = theme.darkAlgorithm
    await flush()
    expect(window.matchMedia).toHaveBeenCalledTimes(7)

    themeConfig.token = { screenXL: 995, screenXLMin: 995, screenLGMax: 994 }
    await flush()
    expect(getSizes(wrapper)).toEqual(['50px'])
    expect(window.matchMedia).toHaveBeenCalledTimes(14)
    expect(countListeners()).toBe(7)

    wrapper.unmount()
    expect(countListeners()).toBe(0)
  })
})
