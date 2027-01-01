import { describe, expect, it } from 'vitest'
import { nextTick, ref } from 'vue'
import Transfer from '..'
import ConfigProvider from '../../config-provider'
import { FormItem } from '../../form'
import { expectSemanticRootStylePriority, semanticRootStylePriority } from '/@tests/shared/semanticStylePriority'
import { mount } from '/@tests/utils'

describe('transfer.Semantic', () => {
  it('semantic structure', () => {
    const mockData = Array.from({ length: 20 }).map((_, index) => ({
      key: index,
      title: `content ${index + 1}`,
    }))

    const classes = {
      root: 'custom-root',
      section: 'custom-section',
      header: 'custom-header',
      title: 'custom-title',
      body: 'custom-body',
      list: 'custom-list',
      item: 'custom-item',
      itemIcon: 'custom-item-icon',
      itemContent: 'custom-item-content',
      footer: 'custom-footer',
      actions: 'custom-actions',
    }

    const semanticStructure: Record<string, [selector: string, count: number]> = {
      root: ['.ant-transfer', 1],
      section: ['.ant-transfer-section', 2],
      header: ['.ant-transfer-list-header', 2],
      title: ['.ant-transfer-list-header-title', 2],
      body: ['.ant-transfer-list-body', 2],
      list: ['.ant-transfer-list-content', 2],
      item: ['.ant-transfer-list-content-item', mockData.length],
      itemIcon: ['.ant-transfer-checkbox', mockData.length],
      itemContent: ['.ant-transfer-list-content-item-text', mockData.length],
      footer: ['.ant-transfer-list-footer', 2],
      actions: ['.ant-transfer-actions', 1],
    }

    const styles = {
      root: { backgroundColor: 'rgb(255, 0, 0)' },
      section: { backgroundColor: 'rgb(0, 0, 255)' },
      header: { backgroundColor: 'rgb(0, 128, 0)' },
      title: { backgroundColor: 'rgb(128, 128, 128)' },
      body: { backgroundColor: 'rgb(255, 255, 0)' },
      list: { backgroundColor: 'rgb(128, 0, 128)' },
      item: { backgroundColor: 'rgb(255, 165, 0)' },
      itemIcon: { backgroundColor: 'rgb(173, 216, 230)' },
      itemContent: { backgroundColor: 'rgb(144, 238, 144)' },
      footer: { backgroundColor: 'rgb(255, 192, 203)' },
      actions: { backgroundColor: 'rgb(255, 0, 0)' },
    }

    const wrapper = mount(Transfer, {
      props: {
        showSearch: true,
        dataSource: mockData,
        selectedKeys: [],
        targetKeys: [3, 9],
        render: item => item.title,
        classes,
        styles,
        footer: () => <div style={{ padding: '8px' }}>Custom Footer</div>,
      },
    })

    Object.keys(classes).forEach((key) => {
      const className = classes[key as keyof typeof classes]
      const elementList = wrapper.findAll(`.${className}`)
      expect(elementList.length).toBeGreaterThan(0)
      expect(elementList[0]?.element).toHaveStyle(styles[key as keyof typeof styles])

      const structureInfo = semanticStructure[key]
      expect(elementList).toHaveLength(structureInfo![1])
    })
  })

  describe('source and target', () => {
    const SELECTORS = {
      section: '.ant-transfer-section',
      header: '.ant-transfer-list-header',
      title: '.ant-transfer-list-header-title',
      body: '.ant-transfer-list-body',
      list: '.ant-transfer-list-content',
      item: '.ant-transfer-list-content-item',
      itemIcon: '.ant-transfer-list-content-item .ant-transfer-list-checkbox',
      itemContent: '.ant-transfer-list-content-item-text',
      footer: '.ant-transfer-list-footer',
    }
    type SectionKey = keyof typeof SELECTORS
    const KEYS = Object.keys(SELECTORS) as SectionKey[]

    const createClasses = (prefix: string) =>
      Object.fromEntries(KEYS.map(key => [key, `${prefix}-${key}`])) as Record<SectionKey, string>

    const sharedProps = {
      dataSource: [{ key: 'a', title: 'a' }, { key: 'b', title: 'b' }],
      targetKeys: ['b'],
      render: (item: any) => item.title,
      footer: () => 'footer',
    }

    /** The `[source, target]` elements of a semantic key */
    const getSides = (wrapper: { element: Element }, key: SectionKey) => {
      const elements = wrapper.element.parentElement!.querySelectorAll(SELECTORS[key])
      expect(elements).toHaveLength(2)
      return [elements[0]!, elements[1]!] as const
    }

    it('applies static classes and styles to one side only', () => {
      const wrapper = mount(Transfer, {
        props: {
          ...sharedProps,
          classes: { ...createClasses('both'), source: createClasses('source'), target: createClasses('target') },
          styles: { source: { header: { color: 'rgb(1, 2, 3)' } }, target: { header: { color: 'rgb(4, 5, 6)' } } },
        },
      })

      KEYS.forEach((key) => {
        const [source, target] = getSides(wrapper, key)
        expect(source).toHaveClass(`both-${key}`, `source-${key}`)
        expect(source).not.toHaveClass(`target-${key}`)
        expect(target).toHaveClass(`both-${key}`, `target-${key}`)
        expect(target).not.toHaveClass(`source-${key}`)
      })
      const [sourceHeader, targetHeader] = getSides(wrapper, 'header')
      expect(sourceHeader).toHaveStyle({ color: 'rgb(1, 2, 3)' })
      expect(targetHeader).toHaveStyle({ color: 'rgb(4, 5, 6)' })
      expect(wrapper.html()).not.toContain('[object Object]')
    })

    it('supports one side without the other', () => {
      const wrapper = mount(Transfer, { props: { ...sharedProps, classes: { source: { item: 'source-item' } } } })
      const [source, target] = getSides(wrapper, 'item')
      expect(source).toHaveClass('source-item')
      expect(target).not.toHaveClass('source-item')
    })

    it('supports functions and updates', async () => {
      const wrapper = mount(Transfer, {
        props: {
          ...sharedProps,
          disabled: false,
          classes: ({ props }) => ({ target: { item: props.disabled ? 'is-disabled' : 'is-enabled' } }),
        },
      })
      const [source, target] = getSides(wrapper, 'item')
      expect(target).toHaveClass('is-enabled')
      expect(source).not.toHaveClass('is-enabled')

      await wrapper.setProps({ disabled: true })
      expect(target).toHaveClass('is-disabled')
      expect(target).not.toHaveClass('is-enabled')

      await wrapper.setProps({ classes: { source: { item: 'other' } } })
      expect(source).toHaveClass('other')
      expect(target).not.toHaveClass('is-disabled')
    })

    it.each([
      ['objects', (value: any) => value],
      ['functions', (value: any) => () => value],
    ])('merges ConfigProvider and props given as %s', (_, wrap) => {
      const contextClasses = {
        item: 'context-both',
        source: { item: 'context-source', header: 'context-source-header' },
        target: { item: 'context-target' },
      }
      const classes = { item: 'props-both', source: { item: 'props-source', footer: 'props-source-footer' } }
      const wrapper = mount(() => (
        <ConfigProvider transfer={{ classes: wrap(contextClasses) }}>
          <Transfer {...sharedProps} classes={wrap(classes)} />
          <Transfer {...sharedProps} />
        </ConfigProvider>
      ))

      const [first, second] = wrapper.findAll('.ant-transfer')
      const [source, target] = first!.element.querySelectorAll(SELECTORS.item)
      expect(source).toHaveClass('context-both', 'props-both', 'context-source', 'props-source')
      expect(source).not.toHaveClass('context-target')
      expect(target).toHaveClass('context-both', 'props-both', 'context-target')
      expect(target).not.toHaveClass('props-source')
      expect(first!.element.querySelectorAll('.context-source-header')).toHaveLength(1)
      expect(first!.element.querySelectorAll('.props-source-footer')).toHaveLength(1)

      // Only ConfigProvider: nothing of the first one is kept
      const [contextSource, contextTarget] = second!.element.querySelectorAll(SELECTORS.item)
      expect(contextSource).toHaveClass('context-both', 'context-source')
      expect(contextTarget).toHaveClass('context-both', 'context-target')
      expect(second!.html()).not.toContain('props-')
      expect(contextClasses.source).toEqual({ item: 'context-source', header: 'context-source-header' })
    })
  })

  // https://github.com/ant-design/ant-design/pull/58474
  it('aligns root semantic style priority', () => {
    const wrapper = mount(() => (
      <ConfigProvider transfer={{ style: semanticRootStylePriority.contextStyle, styles: semanticRootStylePriority.contextStyles }}>
        <Transfer dataSource={[]} targetKeys={[]} render={(item: any) => item.title} style={semanticRootStylePriority.style} styles={semanticRootStylePriority.styles} />
      </ConfigProvider>
    ), { attachTo: document.body })
    expectSemanticRootStylePriority(wrapper.find('.ant-transfer').element)
    wrapper.unmount()
  })

  // https://github.com/ant-design/ant-design/pull/60301
  it('passes the status inherited from FormItem to semantic functions', async () => {
    const status = ref<'warning'>()
    const wrapper = mount(() => (
      <FormItem validateStatus="error">
        <Transfer
          status={status.value}
          classes={({ props }: any) => ({ root: `semantic-status-${props.status}` })}
          styles={({ props }: any) => ({ root: { opacity: props.status === 'error' ? 0.5 : 1 } })}
        />
      </FormItem>
    ))
    const root = wrapper.find('.ant-transfer').element as HTMLElement
    expect(root).toHaveClass('semantic-status-error', 'ant-transfer-status-error')
    expect(root.style.opacity).toBe('0.5')

    // The own status comes first
    status.value = 'warning'
    await nextTick()
    expect(root).toHaveClass('semantic-status-warning', 'ant-transfer-status-warning')
    expect(root.style.opacity).toBe('1')
  })

  // https://github.com/ant-design/ant-design/pull/59223
  it('preserves global source class names when the local source is undefined', () => {
    const wrapper = mount(() => (
      <ConfigProvider transfer={{ classes: { source: { header: 'global-header' } } }}>
        <Transfer classes={{ source: undefined }} />
      </ConfigProvider>
    ))
    expect(wrapper.find('.ant-transfer-list-header').classes()).toContain('global-header')
  })
})
