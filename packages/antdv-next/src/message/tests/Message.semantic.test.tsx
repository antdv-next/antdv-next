import { afterEach, describe, expect, it, vi } from 'vitest'
import { defineComponent, h, nextTick, onMounted } from 'vue'
import { useMessage } from '..'
import ConfigProvider from '../../config-provider'
import PurePanel from '../PurePanel'
import { mount } from '/@tests/utils'

describe('message.Semantic', () => {
  // PurePanel uses useMergeSemantic, same mechanism as useMessage hook.
  // v2 semantic slots (ant-design 6.4.0): root, wrapper, icon, title.
  // `icon` lands on `${prefixCls}-notice-icon`, `title` lands on
  // `${prefixCls}-notice-title`.

  afterEach(() => {
    document.body.innerHTML = ''
  })

  it('should support classNames and styles', () => {
    const wrapper = mount(PurePanel, {
      props: {
        type: 'info',
        content: 'Semantic Test',
        classes: {
          root: 'custom-root',
          icon: 'custom-icon',
          title: 'custom-title',
        },
        styles: {
          root: { margin: '10px' },
          icon: { color: 'red' },
          title: { fontSize: '14px' },
        },
      } as any,
      attachTo: document.body,
    })

    const root = document.querySelector('.ant-message-notice-pure-panel')
    expect(root?.classList.contains('custom-root')).toBe(true)
    expect((root as HTMLElement)?.style.margin).toBe('10px')

    const icon = document.querySelector('.ant-message-notice-icon')
    expect(icon?.classList.contains('custom-icon')).toBe(true)
    expect((icon as HTMLElement)?.style.color).toBe('red')

    const titleEl = document.querySelector('.ant-message-notice-title')
    expect(titleEl).toBeTruthy()
    expect(titleEl?.classList.contains('custom-title')).toBe(true)
    expect(titleEl?.textContent).toContain('Semantic Test')
    expect((titleEl as HTMLElement)?.style.fontSize).toBe('14px')

    wrapper.unmount()
  })

  it('should support classNames and styles as functions', () => {
    const classNamesFn = vi.fn(() => {
      return { root: 'fn-root', icon: 'fn-icon' }
    })

    const wrapper = mount(PurePanel, {
      props: {
        type: 'success',
        content: 'Fn Test',
        classes: classNamesFn,
      } as any,
      attachTo: document.body,
    })

    expect(classNamesFn).toHaveBeenCalled()

    const root = document.querySelector('.ant-message-notice-pure-panel')
    expect(root?.classList.contains('fn-root')).toBe(true)

    const icon = document.querySelector('.ant-message-notice-icon')
    expect(icon?.classList.contains('fn-icon')).toBe(true)

    wrapper.unmount()
  })

  it('should merge classNames from ConfigProvider', () => {
    const wrapper = mount({
      render() {
        return (
          <ConfigProvider message={{
            class: 'provider-cls',
            classes: { root: 'provider-root', icon: 'provider-icon' },
            styles: { root: { color: 'blue' } },
          }}
          >
            <PurePanel
              type="info"
              content="Merge Test"
              classes={{ root: 'comp-root' }}
            />
          </ConfigProvider>
        )
      },
    }, { attachTo: document.body })

    const root = document.querySelector('.ant-message-notice-pure-panel')
    expect(root?.classList.contains('provider-root')).toBe(true)
    expect(root?.classList.contains('comp-root')).toBe(true)
    expect((root as HTMLElement)?.style.color).toBe('blue')

    const notice = document.querySelector('.ant-message-notice')
    expect(notice?.classList.contains('provider-cls')).toBe(true)

    const icon = document.querySelector('.ant-message-notice-icon')
    expect(icon?.classList.contains('provider-icon')).toBe(true)

    wrapper.unmount()
  })

  it('should apply list and listContent semantics from useMessage config', async () => {
    const wrapper = mount(defineComponent({
      setup() {
        const [api, holder] = useMessage({
          classes: {
            list: 'custom-list',
            listContent: 'custom-list-content',
          },
          styles: {
            list: { margin: '10px' },
            listContent: { padding: '12px' },
          },
        })

        onMounted(() => {
          api.info({ content: 'Semantic List', duration: 0 })
        })

        return () => holder()
      },
    }), { attachTo: document.body })

    await nextTick()
    await nextTick()

    const list = document.querySelector('.custom-list')
    const listContent = document.querySelector('.custom-list-content')

    expect(list).toBeTruthy()
    expect((list as HTMLElement).style.margin).toBe('10px')
    expect(listContent).toBeTruthy()
    expect((listContent as HTMLElement).style.padding).toBe('12px')

    wrapper.unmount()
  })

  it('should apply list and listContent semantics from ConfigProvider', async () => {
    const Consumer = defineComponent({
      setup() {
        const [api, holder] = useMessage()

        onMounted(() => {
          api.info({ content: 'Provider Semantic List', duration: 0 })
        })

        return () => holder()
      },
    })

    const wrapper = mount(ConfigProvider, {
      props: {
        message: {
          classes: {
            root: 'provider-root',
            list: 'provider-list',
            listContent: 'provider-list-content',
          },
          styles: {
            root: { color: 'rgb(1, 2, 3)' },
            list: { margin: '14px' },
            listContent: { padding: '16px' },
          },
        },
      },
      slots: {
        default: () => h(Consumer),
      },
    })

    await nextTick()
    await nextTick()

    const notice = document.querySelector('.ant-message-notice')
    const list = document.querySelector('.provider-list')
    const listContent = document.querySelector('.provider-list-content')

    expect(notice?.classList.contains('provider-root')).toBe(true)
    expect((notice as HTMLElement).style.color).toBe('rgb(1, 2, 3)')
    expect(list).toBeTruthy()
    expect((list as HTMLElement).style.margin).toBe('14px')
    expect(listContent).toBeTruthy()
    expect((listContent as HTMLElement).style.padding).toBe('16px')

    wrapper.unmount()
  })

  it('should not duplicate holder semantic classes on notices', async () => {
    const wrapper = mount(defineComponent({
      setup() {
        const [api, holder] = useMessage({
          classes: {
            root: 'custom-root',
            wrapper: 'custom-wrapper',
            icon: 'custom-icon',
            title: 'custom-title',
            list: 'custom-list',
            listContent: 'custom-list-content',
          },
        })

        onMounted(() => {
          api.info({ content: 'No duplicate classes', duration: 0 })
        })

        return () => holder()
      },
    }), { attachTo: document.body })

    await nextTick()
    await nextTick()

    for (const selector of [
      '.ant-message-notice',
      '.ant-message-notice-wrapper',
      '.ant-message-notice-icon',
      '.ant-message-notice-title',
      '.custom-list',
      '.custom-list-content',
    ]) {
      const className = document.querySelector(selector)?.getAttribute('class') ?? ''
      const tokens = className.split(/\s+/).filter(Boolean)
      expect(new Set(tokens).size).toBe(tokens.length)
    }

    wrapper.unmount()
  })
})
