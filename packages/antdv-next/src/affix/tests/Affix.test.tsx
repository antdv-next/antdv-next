import type { CSSProperties } from 'vue'
import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest'
import { defineComponent, h, nextTick, onMounted, shallowRef } from 'vue'
import Affix from '..'
import Button from '../../button'
import ConfigProvider from '../../config-provider'
import rtlTest from '/@tests/shared/rtlTest'
import { mount, triggerResize, waitFakeTimer } from '/@tests/utils'

const events: Partial<Record<keyof HTMLElementEventMap, (ev: Partial<Event>) => void>> = {}

interface AffixMounterProps {
  offsetTop?: number
  offsetBottom?: number
  style?: CSSProperties
  onChange?: (affixed: boolean) => void
}

const AffixMounter = defineComponent<AffixMounterProps>(
  (props) => {
    const container = shallowRef<HTMLDivElement>()

    onMounted(() => {
      if (container.value) {
        container.value.addEventListener = vi
          .fn()
          .mockImplementation((event: keyof HTMLElementEventMap, cb: (ev: Event) => void) => {
            (events as any)[event] = cb
          }) as any
      }
    })

    return () => (
      <div ref={container} class="container">
        <Affix
          class="placeholder"
          target={() => container.value ?? null}
          offsetTop={props.offsetTop}
          offsetBottom={props.offsetBottom}
          onChange={props.onChange}
          style={props.style}
        >
          <Button type="primary">Fixed at the top of container</Button>
        </Affix>
      </div>
    )
  },
  {
    name: 'AffixMounter',
    inheritAttrs: false,
  },
)

describe('affix content without a root element', () => {
  const Fragment2 = defineComponent(() => () => [h('b', 'a'), h('i', 'b')])

  it.each([
    ['text', () => 'plain text'],
    ['a component with several roots', () => h(Fragment2)],
  ])('only observes elements when the content is %s', async (_, content) => {
    const observed: unknown[] = []
    const spy = vi.spyOn(window.ResizeObserver.prototype, 'observe').mockImplementation((el) => {
      observed.push(el)
    })
    const wrapper = mount(Affix, { slots: { default: content } })
    await nextTick()
    await nextTick()

    expect(observed.length).toBeGreaterThan(0)
    expect(observed.every(el => el instanceof Element)).toBe(true)
    wrapper.unmount()
    spy.mockRestore()
  })
})

describe('affix Render', () => {
  rtlTest(() => h(Affix, null, { default: () => 'test' }))

  const domMock = vi.spyOn(HTMLElement.prototype, 'getBoundingClientRect')

  const classRect: Record<string, DOMRect> = { container: { top: 0, bottom: 100 } as DOMRect }

  beforeAll(() => {
    domMock.mockImplementation(function fn(this: HTMLElement) {
      return classRect[this.className] || ({ top: 0, bottom: 0 } as DOMRect)
    })
  })

  beforeEach(() => {
    vi.useFakeTimers()
  })

  afterEach(() => {
    vi.useRealTimers()
    vi.clearAllTimers()
  })

  afterAll(() => {
    domMock.mockRestore()
  })

  const movePlaceholder = async (top: number) => {
    classRect.placeholder = { top, bottom: top } as DOMRect
    if (events.scroll == null) {
      throw new Error('scroll should be set')
    }
    events.scroll({ type: 'scroll' })
    await waitFakeTimer()
  }

  it('bindnder render perfectly', async () => {
    const wrapper = mount(AffixMounter, { attachTo: document.body })
    await waitFakeTimer()

    await movePlaceholder(0)
    expect(wrapper.element.querySelector('.ant-affix')).toBeFalsy()

    await movePlaceholder(-100)
    expect(wrapper.element.querySelector('.ant-affix')).toBeTruthy()

    await movePlaceholder(0)
    expect(wrapper.element.querySelector('.ant-affix')).toBeFalsy()

    wrapper.unmount()
  })

  it('re-measures on every scroll and emits change once per transition', async () => {
    const onChange = vi.fn()
    const wrapper = mount(AffixMounter, {
      props: { onChange },
      attachTo: document.body,
    })
    await waitFakeTimer()
    onChange.mockClear()

    await movePlaceholder(-100)
    await movePlaceholder(-120)
    expect(wrapper.element.querySelector('.ant-affix')).toBeTruthy()

    await movePlaceholder(0)
    await movePlaceholder(10)
    expect(wrapper.element.querySelector('.ant-affix')).toBeFalsy()

    await movePlaceholder(-50)
    expect(wrapper.element.querySelector('.ant-affix')).toBeTruthy()

    expect(onChange.mock.calls.map(([affixed]) => affixed)).toEqual([true, false, true])

    wrapper.unmount()
  })

  it('bindnder correct render when target is null', async () => {
    const wrapper = mount(
      () => h(Affix, { target: () => null }, { default: () => 'test' }),
      { attachTo: document.body },
    )
    await waitFakeTimer()
    wrapper.unmount()
  })

  it('support offsetBottom', async () => {
    const wrapper = mount(AffixMounter, {
      props: { offsetBottom: 0 },
      attachTo: document.body,
    })

    await waitFakeTimer()

    await movePlaceholder(300)
    expect(wrapper.element.querySelector('.ant-affix')).toBeTruthy()

    await movePlaceholder(0)
    expect(wrapper.element.querySelector('.ant-affix')).toBeFalsy()

    await movePlaceholder(300)
    expect(wrapper.element.querySelector('.ant-affix')).toBeTruthy()

    wrapper.unmount()
  })

  it('updatePosition when offsetTop changed', async () => {
    const onChange = vi.fn()

    const wrapper = mount(AffixMounter, {
      props: { offsetTop: 0, onChange },
      attachTo: document.body,
    })
    await waitFakeTimer()

    await movePlaceholder(-100)
    expect(onChange).toHaveBeenLastCalledWith(true)
    expect(wrapper.element.querySelector('.ant-affix')).toHaveStyle({ top: '0px' })

    await movePlaceholder(100)
    expect(onChange).toHaveBeenLastCalledWith(false)

    await movePlaceholder(-100)
    expect(onChange).toHaveBeenLastCalledWith(true)

    await wrapper.setProps({ offsetTop: 10 })
    await waitFakeTimer()
    expect(wrapper.element.querySelector('.ant-affix')).toHaveStyle({ top: '10px' })

    wrapper.unmount()
  })

  describe('updatePosition when target changed', () => {
    it('function change', async () => {
      document.body.innerHTML = '<div id="mounter" />'
      const target = document.getElementById('mounter')
      const getTarget = () => target

      const wrapper = mount(Affix, {
        props: { target: getTarget },
        slots: { default: () => null },
        attachTo: document.getElementById('mounter')!,
      })

      await wrapper.setProps({ target: () => null })

      expect(wrapper.element.querySelector('div[aria-hidden="true"]')).toBeNull()
      expect(wrapper.element.querySelector('.ant-affix')?.getAttribute('style')).toBeUndefined()

      wrapper.unmount()
    })

    it('rebinds listeners when the resolved target changes through the same function', async () => {
      const target = shallowRef<HTMLElement | null>(null)
      const getTarget = () => target.value

      const wrapper = mount(
        () => (
          <Affix class="placeholder" target={getTarget} offsetTop={0}>
            <Button type="primary">target</Button>
          </Affix>
        ),
        { attachTo: document.body },
      )
      await waitFakeTimer()

      const first = document.createElement('div')
      first.className = 'container'
      const firstEvents: Record<string, EventListener> = {}
      first.addEventListener = vi.fn().mockImplementation((event: string, listener: EventListener) => {
        firstEvents[event] = listener
      }) as any
      const firstRemove = vi.fn()
      first.removeEventListener = firstRemove as any

      target.value = first
      await waitFakeTimer()
      expect(firstEvents.scroll).toBeTypeOf('function')

      target.value = null
      await waitFakeTimer()
      expect(firstRemove.mock.calls.some(([eventName]) => eventName === 'scroll')).toBe(true)

      const second = document.createElement('div')
      second.className = 'container'
      const secondEvents: Record<string, EventListener> = {}
      second.addEventListener = vi.fn().mockImplementation((event: string, listener: EventListener) => {
        secondEvents[event] = listener
      }) as any

      target.value = second
      await waitFakeTimer()
      expect(secondEvents.scroll).toBeTypeOf('function')

      classRect.placeholder = { top: -100, bottom: -100 } as DOMRect
      secondEvents.scroll!({ type: 'scroll' } as Event)
      await waitFakeTimer()
      expect(wrapper.element.querySelector('.ant-affix')).toBeTruthy()

      wrapper.unmount()
    })

    it('check position change before measure', async () => {
      const wrapper = mount(
        () => (
          <>
            <Affix offsetTop={10}>
              <Button>top</Button>
            </Affix>
            <Affix offsetBottom={10}>
              <Button>bottom</Button>
            </Affix>
          </>
        ),
        { attachTo: document.body },
      )

      await waitFakeTimer()

      // This test doesn't use AffixMounter, so Affix listens on window directly.
      // Trigger scroll on window instead of using movePlaceholder.
      classRect.placeholder = { top: 1000, bottom: 1000 } as DOMRect
      window.dispatchEvent(new Event('scroll'))
      await waitFakeTimer()

      expect(wrapper.element.querySelector('.ant-affix')).toBeTruthy()

      wrapper.unmount()
    })

    it('do not measure when hidden', async () => {
      const wrapper = mount(AffixMounter, {
        props: { offsetBottom: 0 },
        attachTo: document.body,
      })
      await waitFakeTimer()

      const affixStyleEle = wrapper.element.querySelector('.ant-affix')
      const firstAffixStyle = affixStyleEle ? affixStyleEle.getAttribute('style') : null

      await wrapper.setProps({ style: { display: 'none' } })
      await waitFakeTimer()
      const secondAffixStyle = affixStyleEle ? affixStyleEle.getAttribute('style') : null

      expect(firstAffixStyle).toEqual(secondAffixStyle)

      wrapper.unmount()
    })
  })

  describe('updatePosition when size changed', () => {
    it('add class automatically', async () => {
      document.body.innerHTML = '<div id="mounter" />'

      const wrapper = mount(AffixMounter, {
        props: { offsetBottom: 0 },
        attachTo: document.getElementById('mounter')!,
      })

      await waitFakeTimer()
      await movePlaceholder(300)
      expect(wrapper.element.querySelector('div[aria-hidden="true"]')).toBeTruthy()
      expect(wrapper.element.querySelector('.ant-affix')?.getAttribute('style')).toBeTruthy()

      wrapper.unmount()
    })

    // Trigger inner and outer element for the two <ResizeObserver>s.
    ;['.ant-btn', '.placeholder'].forEach((selector) => {
      it(`trigger listener when size change: ${selector}`, async () => {
        document.body.innerHTML = '<div id="mounter" />'
        const wrapper = mount(AffixMounter, {
          props: { offsetBottom: 0 },
          attachTo: document.getElementById('mounter')!,
        })

        await waitFakeTimer()

        const el = wrapper.element.querySelector(selector)
        if (el) {
          triggerResize(el)
          await waitFakeTimer()
        }

        // After resize, Affix should have recalculated its position
        expect(wrapper.element.querySelector('.ant-affix')).toBeDefined()

        wrapper.unmount()
      })
    })
  })

  it('keeps placeholder size stable when root border exists with offsetBottom', async () => {
    const defaultRectMock = domMock.getMockImplementation()
    if (!defaultRectMock) {
      throw new Error('default rect mock should exist')
    }

    domMock.mockImplementation(function borderedAffixRect(this: HTMLElement) {
      if (this.classList.contains('container')) {
        return { top: 0, bottom: 100, left: 0, width: 100, height: 100 } as DOMRect
      }

      if (this.classList.contains('placeholder')) {
        const placeholder = this.querySelector('div[aria-hidden="true"]') as HTMLDivElement | null
        const placeholderHeight = placeholder?.style.height
          ? Number.parseFloat(placeholder.style.height)
          : 30
        const height = placeholder ? placeholderHeight + 1 : 31

        return {
          top: 300,
          bottom: 300 + height,
          left: 0,
          width: 100,
          height,
        } as DOMRect
      }

      if (this.className.includes('ant-affix')) {
        const height = this.style.height ? Number.parseFloat(this.style.height) : 30
        return {
          top: 300,
          bottom: 300 + height,
          left: 0,
          width: 100,
          height,
        } as DOMRect
      }

      if (this.className.includes('ant-btn')) {
        return { top: 0, bottom: 30, left: 0, width: 100, height: 30 } as DOMRect
      }

      return defaultRectMock.call(this)
    })

    const wrapper = mount(AffixMounter, {
      props: {
        offsetBottom: 0,
        style: {
          borderTop: '1px solid rgba(0, 0, 0, 0.04)',
        },
      },
      attachTo: document.body,
    })

    try {
      await waitFakeTimer()
      await movePlaceholder(300)

      const placeholder = wrapper.element.querySelector('div[aria-hidden="true"]') as HTMLDivElement | null
      const affix = wrapper.element.querySelector('.ant-affix')

      expect(placeholder).not.toBeNull()
      expect(placeholder).toHaveStyle({ height: '30px' })
      expect(affix).toHaveStyle({ height: '30px' })

      await movePlaceholder(300)

      expect(placeholder).toHaveStyle({ height: '30px' })
      expect(affix).toHaveStyle({ height: '30px' })
    }
    finally {
      wrapper.unmount()
      domMock.mockImplementation(defaultRectMock)
    }
  })

  // ========================= ConfigProvider =========================
  it('should apply ConfigProvider affix class and style to the root', async () => {
    const wrapper = mount(
      <ConfigProvider affix={{ class: 'custom-config-affix', style: { background: 'red' } }}>
        <Affix class="custom-affix" offsetTop={10}>
          <Button>top</Button>
        </Affix>
      </ConfigProvider>,
      { attachTo: document.body },
    )
    await waitFakeTimer()

    const affixElement = wrapper.find('.custom-affix')
    expect(affixElement.exists()).toBeTruthy()
    expect(affixElement.classes()).toContain('custom-config-affix')
    expect((affixElement.element as HTMLElement).style.background).toBe('red')

    wrapper.unmount()
  })

  it('user class and style should take priority over ConfigProvider affix config', async () => {
    const wrapper = mount(
      <ConfigProvider affix={{ class: 'custom-config-affix', style: { background: 'red' } }}>
        <Affix class="custom-affix" style={{ background: 'blue' }}>
          <Button>top</Button>
        </Affix>
      </ConfigProvider>,
      { attachTo: document.body },
    )
    await waitFakeTimer()

    const affixElement = wrapper.find('.custom-affix')
    expect(affixElement.classes()).toContain('custom-config-affix')
    expect((affixElement.element as HTMLElement).style.background).toBe('blue')

    wrapper.unmount()
  })

  describe('keeps a stable state around the threshold', () => {
    // Simulate the layout: margins of the content collapse through its parents until a padding
    // or the fixed position stops them, and the parent of the content can be higher than it.
    const mockLayout = (content: {
      marginTop?: number
      marginBottom?: number
      height: number
      lineHeight?: number
      /** CSS `zoom`, which scales the measured values */
      zoom?: number
      /** The size of the parent of the content is given by CSS, a padding does not change it */
      fixedSize?: boolean
    }) => {
      const { marginTop = 0, marginBottom = 0, height, lineHeight = height, zoom = 1, fixedSize } = content
      const flow = { top: 0 }
      const state = { hidden: false }
      const px = (value?: string) => Number.parseFloat(value || '0')
      const toRect = (top: number, rectHeight: number) =>
        ({ top, bottom: top + rectHeight, left: 0, width: 100, height: rectHeight }) as DOMRect

      const defaultRectMock = domMock.getMockImplementation()!
      domMock.mockImplementation(function layoutRect(this: HTMLElement) {
        if (this.className === 'container') {
          return toRect(0, 100)
        }
        if (this.className === 'placeholder') {
          const holder = this.querySelector<HTMLElement>('div[aria-hidden="true"]')
          return holder
            ? toRect(flow.top + px(holder.style.marginTop), px(holder.style.height))
            : toRect(flow.top + marginTop, lineHeight)
        }
        if (this.classList.contains('ant-btn')) {
          return toRect(0, state.hidden ? 0 : height)
        }
        const { paddingTop, paddingBottom } = this.style
        return toRect(
          0,
          fixedSize
            ? lineHeight
            : lineHeight + zoom * (
              (paddingTop ? px(paddingTop) + marginTop : 0)
              + (paddingBottom ? px(paddingBottom) + marginBottom : 0)
            ),
        )
      })

      return {
        flow,
        state,
        restore: () => domMock.mockImplementation(defaultRectMock),
      }
    }

    const scrollTo = async (flow: { top: number }, top: number) => {
      flow.top = top
      events.scroll!({ type: 'scroll' })
      await waitFakeTimer()
    }

    it('when the margin of the content collapses', async () => {
      const { flow, restore } = mockLayout({ marginTop: -4, marginBottom: 10, height: 40 })
      const onChange = vi.fn()
      const wrapper = mount(AffixMounter, { props: { offsetTop: 0, onChange }, attachTo: document.body })

      try {
        await waitFakeTimer()
        await scrollTo(flow, 20)
        onChange.mockClear()

        for (let top = 20; top >= -20; top -= 1) {
          await scrollTo(flow, top)
        }
        expect(onChange.mock.calls).toEqual([[true]])
        expect(wrapper.element.querySelector('div[aria-hidden="true"]')).toHaveStyle({
          marginTop: '-4px',
          marginBottom: '10px',
          height: '40px',
        })

        for (let top = -20; top <= 20; top += 1) {
          await scrollTo(flow, top)
        }
        expect(onChange.mock.calls).toEqual([[true], [false]])
        expect(wrapper.element.querySelector('.placeholder > div')?.getAttribute('style')).toBeNull()
      }
      finally {
        wrapper.unmount()
        restore()
      }
    })

    it('when the line of the content is higher than the content', async () => {
      const { flow, restore } = mockLayout({ height: 20, lineHeight: 30 })
      const onChange = vi.fn()
      const wrapper = mount(AffixMounter, { props: { offsetBottom: 0, onChange }, attachTo: document.body })

      try {
        await waitFakeTimer()
        await scrollTo(flow, 100)
        onChange.mockClear()

        for (let top = 100; top >= 50; top -= 1) {
          await scrollTo(flow, top)
        }
        expect(onChange.mock.calls).toEqual([[false]])

        for (let top = 50; top <= 100; top += 1) {
          await scrollTo(flow, top)
        }
        expect(onChange.mock.calls).toEqual([[false], [true]])
        expect(wrapper.element.querySelector('div[aria-hidden="true"]')).toHaveStyle({ height: '30px' })
      }
      finally {
        wrapper.unmount()
        restore()
      }
    })

    it('when the content is hidden while it is fixed', async () => {
      const { flow, state, restore } = mockLayout({ height: 32, lineHeight: 44 })
      const wrapper = mount(AffixMounter, { props: { offsetTop: 0 }, attachTo: document.body })
      const getHeights = () => [
        (wrapper.element as HTMLElement).querySelector<HTMLElement>('div[aria-hidden="true"]')!.style.height,
        (wrapper.element as HTMLElement).querySelector<HTMLElement>('.ant-affix')!.style.height,
      ]

      try {
        await waitFakeTimer()
        await scrollTo(flow, -20)
        expect(getHeights()).toEqual(['44px', '32px'])

        state.hidden = true
        for (let i = 0; i < 3; i += 1) {
          // A new position makes Affix measure again, like a resize of the root does
          await scrollTo(flow, -20 - i)
          await wrapper.setProps({ offsetTop: i + 1 })
          await waitFakeTimer()
          expect(getHeights()).toEqual(['44px', '32px'])
        }
      }
      finally {
        wrapper.unmount()
        restore()
      }
    })

    it.each([
      ['the page is zoomed', { marginTop: 10, marginBottom: 20, height: 40, zoom: 1.5 }, '10px', '20px'],
      ['the page is zoomed and there is no margin', { height: 40, zoom: 1.5 }, '', ''],
      ['the size of the parent is given by CSS', { height: 40, lineHeight: 64, fixedSize: true }, '', ''],
    ])('measures the margins when %s', async (_, content, marginTop, marginBottom) => {
      const { flow, restore } = mockLayout(content)
      const wrapper = mount(AffixMounter, { props: { offsetTop: 0 }, attachTo: document.body })

      try {
        await waitFakeTimer()
        await scrollTo(flow, -20)
        const { style } = (wrapper.element as HTMLElement).querySelector<HTMLElement>('div[aria-hidden="true"]')!
        expect([style.marginTop, style.marginBottom]).toEqual([marginTop, marginBottom])
      }
      finally {
        wrapper.unmount()
        restore()
      }
    })
  })
})
