import { afterAll, afterEach, beforeAll, describe, expect, it, vi } from 'vitest'
import { createCommentVNode, h, nextTick } from 'vue'
import ConfigProvider from '../../config-provider'
import Base from '../Base'
import Paragraph from '../Paragraph'
import { mount } from '/@tests/utils'

// Mock styleChecker
vi.mock('../../_util/styleChecker', () => ({
  isStyleSupport: () => true,
}))

describe('typography.Editable', () => {
  const LINE_STR_COUNT = 20
  const errorSpy = vi.spyOn(console, 'error').mockImplementation(() => {})
  const fullStr
    = 'Bamboo is Little Light Bamboo is Little Light Bamboo is Little Light Bamboo is Little Light Bamboo is Little Light'

  // Mock offsetHeight
  const originOffsetHeight = Object.getOwnPropertyDescriptor(
    HTMLElement.prototype,
    'offsetHeight',
  )?.get
  const mockGetBoundingClientRect = vi.spyOn(HTMLElement.prototype, 'getBoundingClientRect')

  beforeAll(() => {
    Object.defineProperty(HTMLElement.prototype, 'offsetHeight', {
      get() {
        let html = this.innerHTML
        html = html.replace(/<[^>]*>/g, '')
        const lines = Math.ceil(html.length / LINE_STR_COUNT)
        return lines * 16
      },
    })
    mockGetBoundingClientRect.mockImplementation(function fn(this: HTMLElement) {
      let html = this.innerHTML
      html = html.replace(/<[^>]*>/g, '')
      const lines = Math.ceil(html.length / LINE_STR_COUNT)
      return { height: lines * 16 } as DOMRect
    })
  })

  afterEach(() => {
    errorSpy.mockReset()
  })

  afterAll(() => {
    errorSpy.mockRestore()
    Object.defineProperty(HTMLElement.prototype, 'offsetHeight', {
      get: originOffsetHeight,
    })
    mockGetBoundingClientRect.mockRestore()
  })

  it('should use editConfig.text over children in editing mode', async () => {
    const suffix = '--The information is very important'
    const wrapper = mount(Base, {
      props: {
        ellipsis: { rows: 1, suffix },
        component: 'p',
        editable: { text: fullStr + suffix },
      },
      slots: {
        default: () => fullStr,
      },
    })

    await wrapper.find('.ant-typography-edit').trigger('click')
    const textarea = wrapper.find('textarea')
    expect(textarea.exists()).toBe(true)
    expect((textarea.element as HTMLTextAreaElement).value).toEqual(fullStr + suffix)
  })

  it('should use children as the fallback of editConfig.text in editing mode', async () => {
    const suffix = '--The information is very important'
    const wrapper = mount(Base, {
      props: {
        ellipsis: { rows: 1, suffix },
        component: 'p',
        editable: true,
      },
      slots: {
        default: () => fullStr,
      },
    })

    await wrapper.find('.ant-typography-edit').trigger('click')
    const textarea = wrapper.find('textarea')
    expect(textarea.exists()).toBe(true)
    expect((textarea.element as HTMLTextAreaElement).value).toEqual(fullStr)
  })

  // https://github.com/ant-design/ant-design/pull/60417
  it.each<[string, any, string]>([
    ['number', 0, '0'],
    ['text with a variable', ['Hello ', 'Ant', ' ', 5], 'Hello Ant 5'],
    ['nested text', ['Hello ', ['Ant', ' ', 5]], 'Hello Ant 5'],
    ['empty nodes', ['Hello', null, false], 'Hello'],
    ['comment nodes', ['Hello ', createCommentVNode('v-if'), 'Ant'], 'Hello Ant'],
    ['an element', h('strong', 'Hello'), 'Hello'],
  ])('should edit children of %s', async (_, children, text) => {
    const onChange = vi.fn()
    const wrapper = mount(() => <Paragraph editable={{ onChange }}>{children}</Paragraph>)

    await wrapper.find('.ant-typography-edit').trigger('click')
    const textarea = wrapper.find('textarea')
    expect((textarea.element as HTMLTextAreaElement).value).toBe(text)

    // Leaving without typing should not clear the text
    await textarea.trigger('blur')
    expect(onChange).toHaveBeenCalledWith(text)
  })

  it('dynamic set editable', async () => {
    const wrapper = mount(Base, {
      props: {
        component: 'p',
      },
      slots: {
        default: () => 'test',
      },
    })
    expect(wrapper.find('.ant-typography-edit').exists()).toBe(false)

    await wrapper.setProps({
      editable: true,
    })
    expect(wrapper.find('.ant-typography-edit').exists()).toBe(true)
  })

  // https://github.com/ant-design/ant-design/pull/59112
  it('does not expose the default edit icon as a second button', () => {
    const wrapper = mount(Base, {
      props: { component: 'p', editable: true },
      slots: { default: () => 'test' },
    })

    const buttons = wrapper.element.querySelectorAll('button, [role="button"]')
    expect(buttons).toHaveLength(1)
  })

  // https://github.com/ant-design/ant-design/pull/60172
  it('names the edit button from the locale when the tooltip is not a string', () => {
    const wrapper = mount(Base, {
      props: { component: 'p', editable: { tooltip: <span>Click to edit</span> } },
      slots: { default: () => 'test' },
    })

    expect(wrapper.find('.ant-typography-edit').attributes('aria-label')).toBe('Edit')
  })

  it('does not name the edit button from a locale that is not a string', () => {
    const wrapper = mount(() => (
      <ConfigProvider locale={{ locale: 'en', Text: { edit: <span>Edit</span> } } as any}>
        <Base component="p" editable={{ tooltip: <span>Click to edit</span> }}>test</Base>
      </ConfigProvider>
    ))

    expect(wrapper.find('.ant-typography-edit').attributes('aria-label')).toBe('')
  })

  it('tabIndex of edit button', async () => {
    const wrapper = mount(Base, {
      props: {
        component: 'p',
      },
      slots: {
        default: () => 'test',
      },
    })
    expect(wrapper.find('.ant-typography-edit').exists()).toBe(false)

    await wrapper.setProps({
      editable: { tabIndex: -1 },
    })
    expect(wrapper.find('.ant-typography-edit').attributes('tabindex')).toBe('-1')
  })

  it('should trigger onStart', async () => {
    const onStart = vi.fn()
    const wrapper = mount(Paragraph, {
      props: {
        editable: { onStart },
      },
      slots: { default: () => 'Bamboo' },
    })

    await wrapper.find('.ant-typography-edit').trigger('click')
    expect(onStart).toHaveBeenCalled()
    expect(wrapper.find('textarea').exists()).toBe(true)
  })

  it('should trigger onStart once when clicking edit icon with both icon and text triggers', async () => {
    const onStart = vi.fn()
    const onClick = vi.fn()
    const wrapper = mount(Paragraph, {
      props: {
        editable: { triggerType: ['icon', 'text'], onStart },
        onClick,
      } as any,
      slots: { default: () => 'Bamboo' },
    })

    await wrapper.find('.ant-typography-edit').trigger('click')

    expect(onStart).toHaveBeenCalledTimes(1)
    expect(onClick).toHaveBeenCalledTimes(1)
    expect(wrapper.find('textarea').element.value).toBe('Bamboo')
  })

  it.each<{ triggerType: ('icon' | 'text')[] }>([
    { triggerType: ['text'] },
    { triggerType: ['icon', 'text'] },
  ])('should start editing and emit click with $triggerType triggers', async ({ triggerType }) => {
    const onClick = vi.fn()
    const onStart = vi.fn()
    const wrapper = mount(Paragraph, {
      props: {
        editable: { triggerType, onStart },
        onClick,
      } as any,
      slots: { default: () => 'Bamboo' },
    })

    await wrapper.find('.ant-typography').trigger('click')

    expect(onClick).toHaveBeenCalledTimes(1)
    expect(onClick).toHaveBeenCalledWith(expect.any(MouseEvent))
    expect(onStart).toHaveBeenCalledTimes(1)
    expect(wrapper.find('textarea').element.value).toBe('Bamboo')
  })

  it.each<{ editable: any }>([
    { editable: undefined },
    { editable: false },
    { editable: true },
    { editable: { triggerType: [] } },
  ])('should preserve click without text editing for $editable', async ({ editable }) => {
    const onClick = vi.fn()
    const wrapper = mount(Paragraph, {
      props: {
        editable,
        onClick,
      } as any,
      slots: { default: () => 'Bamboo' },
    })

    await wrapper.find('.ant-typography').trigger('click')

    expect(onClick).toHaveBeenCalledTimes(1)
    expect(wrapper.find('textarea').exists()).toBe(false)
  })

  it.each(['Escape', 'Enter', 'controlled close'])(
    'should ignore removal blur after %s',
    async (action) => {
      const onChange = vi.fn()
      const onCancel = vi.fn()
      const onEnd = vi.fn()
      const editable = { editing: true, onChange, onCancel, onEnd }
      const wrapper = mount(Paragraph, {
        attachTo: document.body,
        props: { editable },
        slots: { default: () => 'Bamboo' },
      })
      const textarea = wrapper.find('textarea')
      await textarea.setValue('Unsaved draft')
      expect(document.activeElement).toBe(textarea.element)

      const content = wrapper.find('.ant-typography-edit-content').element
      const parent = content.parentNode!
      const removeChild = parent.removeChild.bind(parent)
      let removalBlurs = 0
      // Chromium blurs a focused textarea during DOM removal; jsdom does not.
      const removeSpy = vi.spyOn(parent, 'removeChild').mockImplementation(<T extends Node>(child: T): T => {
        if (child.contains(textarea.element) && document.activeElement === textarea.element) {
          removalBlurs += 1
          textarea.element.blur()
        }
        return removeChild(child)
      })

      try {
        if (action === 'controlled close') {
          await wrapper.setProps({ editable: { ...editable, editing: false } })
        }
        else {
          const keyCode = action === 'Escape' ? 27 : 13
          await textarea.trigger('keydown', { keyCode })
          await textarea.trigger('keyup', { keyCode })
        }
        await nextTick()

        expect(removalBlurs).toBe(1)
        expect(onChange).toHaveBeenCalledTimes(action === 'Enter' ? 1 : 0)
        expect(onCancel).toHaveBeenCalledTimes(action === 'Escape' ? 1 : 0)
        expect(onEnd).toHaveBeenCalledTimes(action === 'Enter' ? 1 : 0)
        if (action === 'Enter')
          expect(onChange).toHaveBeenCalledWith('Unsaved draft')
        expect(document.activeElement).toBe(wrapper.find('.ant-typography-edit').element)
      }
      finally {
        removeSpy.mockRestore()
        wrapper.unmount()
      }
    },
  )

  it('should trigger onChange', async () => {
    const onChange = vi.fn()
    const wrapper = mount(Paragraph, {
      props: {
        editable: { onChange },
      },
      slots: { default: () => 'Bamboo' },
    })

    await wrapper.find('.ant-typography-edit').trigger('click')
    const textarea = wrapper.find('textarea')
    await textarea.setValue('Bamboo2')

    // Trigger Enter key (keydown + keyup required by implementation)
    await textarea.trigger('keydown', { keyCode: 13 })
    await textarea.trigger('keyup', { keyCode: 13 })

    expect(onChange).toHaveBeenCalledWith('Bamboo2')
  })
})
