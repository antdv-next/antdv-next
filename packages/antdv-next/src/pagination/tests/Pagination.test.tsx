import { afterEach, describe, expect, it, vi } from 'vitest'
import { defineComponent, nextTick, onUpdated, ref } from 'vue'
import Pagination from '..'
import ConfigProvider from '../../config-provider'
import mountTest from '/@tests/shared/mountTest'
import { expectSemanticRootStylePriority, semanticRootStylePriority } from '/@tests/shared/semanticStylePriority'
import { mount } from '/@tests/utils'

describe('pagination', () => {
  mountTest(Pagination)

  it('should render pagination', () => {
    const wrapper = mount(Pagination, {
      props: { total: 50 },
    })

    expect(wrapper.find('.ant-pagination').exists()).toBe(true)
  })

  it('should pick up slots that are added, replaced or removed later', async () => {
    const step = ref(0)
    const showTotal = () => 'prop total'
    const wrapper = mount(() => (
      <Pagination
        total={50}
        showTotal={showTotal}
        v-slots={[
          {},
          {
            showTotal: () => 'slot total',
            prevIcon: () => <i class="prev">first</i>,
            itemRender: ({ page, type, element }: any) => type === 'page' ? <b class="item">{page}</b> : element,
          },
          {
            showTotal: () => 'next total',
            prevIcon: () => <i class="prev">second</i>,
          },
          {},
        ][step.value]}
      />
    ))
    const total = () => wrapper.find('.ant-pagination-total-text').text()
    expect(total()).toBe('prop total')
    expect(wrapper.find('.prev').exists()).toBe(false)

    step.value = 1
    await nextTick()
    expect(total()).toBe('slot total')
    expect(wrapper.find('.prev').text()).toBe('first')
    expect(wrapper.findAll('.item').length).toBeGreaterThan(0)

    step.value = 2
    await nextTick()
    expect(total()).toBe('next total')
    expect(wrapper.find('.prev').text()).toBe('second')
    expect(wrapper.find('.item').exists()).toBe(false)

    step.value = 3
    await nextTick()
    expect(total()).toBe('prop total')
    expect(wrapper.find('.prev').exists()).toBe(false)
  })

  it.each(['showTotal', 'itemRender'])('should refresh when only the %s slot is replaced', async (name) => {
    const second = ref(false)
    const slots = ['first', 'second'].map(text => ({ [name]: () => <b class="probe">{text}</b> }))
    const read = () => document.querySelector('.probe')?.textContent
    const updated = vi.fn()
    const wrapper = mount(defineComponent(() => {
      onUpdated(() => updated(read()))
      return () => <Pagination total={50} v-slots={slots[second.value ? 1 : 0]} />
    }), { attachTo: document.body })
    expect(read()).toBe('first')

    second.value = true
    await nextTick()
    expect(read()).toBe('second')
    // Already there in the `updated` hook of the parent
    expect(updated.mock.calls).toEqual([['second']])
    wrapper.unmount()
  })

  it('should use en_US as default locale', () => {
    const wrapper = mount(() => (
      <Pagination total={50} showQuickJumper />
    ))

    expect(wrapper.text()).toContain('Go to')
  })

  it('should update current before change callback runs in controlled mode', async () => {
    const current = ref(1)
    const currentInChange: number[] = []
    const onChange = vi.fn(() => {
      currentInChange.push(current.value)
    })

    const wrapper = mount(() => (
      <Pagination
        total={50}
        v-model:current={current.value}
        onChange={onChange}
      />
    ))

    await wrapper.find('.ant-pagination-next .ant-pagination-item-link').trigger('click')
    await nextTick()

    expect(onChange).toHaveBeenCalledWith(2, 10)
    expect(current.value).toBe(2)
    expect(currentInChange).toEqual([2])
  })

  // https://github.com/ant-design/ant-design/pull/58831
  it('should support custom size changer component', async () => {
    const onChange = vi.fn()
    const onSizeChangerRender = vi.fn()

    const SizeChanger = defineComponent({
      props: {
        value: { type: Number, required: true },
        disabled: { type: Boolean, default: false },
      },
      emits: ['change'],
      setup(sizeChangerProps, { emit, attrs }) {
        onSizeChangerRender({
          value: sizeChangerProps.value,
          disabled: sizeChangerProps.disabled,
          class: attrs.class,
        })
        return () => (
          <button
            type="button"
            class="custom-size-changer"
            onClick={() => emit('change', 15)}
          >
            Custom size changer
          </button>
        )
      },
    })

    const wrapper = mount(() => (
      <Pagination
        defaultCurrent={1}
        total={500}
        showSizeChanger
        components={{ sizeChanger: SizeChanger }}
        onChange={onChange}
      />
    ), { attachTo: document.body })

    // Default Select based size changer is replaced
    expect(wrapper.find('.ant-pagination-options-size-changer .ant-select').exists()).toBe(false)
    expect(onSizeChangerRender).toHaveBeenLastCalledWith({
      value: 10,
      disabled: false,
      class: 'ant-pagination-options-size-changer',
    })

    const sizeChanger = wrapper.find('.ant-pagination-options-size-changer')
    expect(sizeChanger.classes()).toContain('custom-size-changer')

    await sizeChanger.trigger('click')
    await nextTick()

    expect(onChange).toHaveBeenCalledWith(1, 15, expect.objectContaining({ recommendPage: 1 }))
    wrapper.unmount()
  })

  // https://github.com/ant-design/ant-design/pull/58604
  it('should provide recommendPage in change when pageSize changes', async () => {
    const onChange = vi.fn()

    const SizeChanger = defineComponent({
      props: {
        value: { type: Number, required: true },
        disabled: { type: Boolean, default: false },
      },
      emits: ['change'],
      setup(_, { emit }) {
        return () => (
          <button
            type="button"
            class="custom-size-changer"
            onClick={() => emit('change', 20)}
          >
            Custom size changer
          </button>
        )
      },
    })

    const wrapper = mount(() => (
      <Pagination
        defaultCurrent={5}
        total={500}
        showSizeChanger
        components={{ sizeChanger: SizeChanger }}
        onChange={onChange}
      />
    ))

    await wrapper.find('.custom-size-changer').trigger('click')
    await nextTick()

    expect(onChange).toHaveBeenCalledWith(5, 20, expect.objectContaining({ recommendPage: 3 }))

    // Page change does not carry the info argument
    onChange.mockClear()
    await wrapper.find('.ant-pagination-next .ant-pagination-item-link').trigger('click')
    await nextTick()
    expect(onChange).toHaveBeenCalledWith(6, 20)
    expect(onChange.mock.calls[0]).toHaveLength(2)
    wrapper.unmount()
  })

  it('renders the default Select size changer without components', () => {
    const wrapper = mount(() => (
      <Pagination defaultCurrent={1} total={500} showSizeChanger />
    ), { attachTo: document.body })

    expect(wrapper.find('.ant-pagination-options-size-changer').exists()).toBe(true)
    expect(wrapper.find('.custom-size-changer').exists()).toBe(false)
    wrapper.unmount()
  })

  it('inherits config provider size changer select props when showSizeChanger is boolean', () => {
    const wrapper = mount(() => (
      <ConfigProvider pagination={{ showSizeChanger: { showSearch: false } }}>
        <Pagination total={500} showSizeChanger />
      </ConfigProvider>
    ), { attachTo: document.body })

    expect(wrapper.find('.ant-pagination-options-size-changer.ant-select-show-search').exists()).toBe(false)
    wrapper.unmount()
  })

  it('replaces config provider size changer select props when component passes an object', () => {
    const wrapper = mount(() => (
      <ConfigProvider pagination={{ showSizeChanger: { showSearch: false } }}>
        <Pagination total={500} showSizeChanger={{}} />
      </ConfigProvider>
    ), { attachTo: document.body })

    expect(wrapper.find('.ant-pagination-options-size-changer.ant-select-show-search').exists()).toBe(true)
    wrapper.unmount()
  })

  // https://github.com/ant-design/ant-design/pull/58474
  it('aligns root semantic style priority', () => {
    const wrapper = mount(() => (
      <ConfigProvider pagination={{ style: semanticRootStylePriority.contextStyle, styles: semanticRootStylePriority.contextStyles }}>
        <Pagination total={50} style={semanticRootStylePriority.style} styles={semanticRootStylePriority.styles} />
      </ConfigProvider>
    ), { attachTo: document.body })

    expectSemanticRootStylePriority(wrapper.find('.ant-pagination').element)
    wrapper.unmount()
  })

  it('should not warn about icons with several root nodes', () => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => {})
    const wrapper = mount(Pagination, {
      props: { total: 50 },
      slots: { prevIcon: () => [<i class="one" />, <b class="two" />] },
    })
    expect(wrapper.find('.ant-pagination-prev .one').exists()).toBe(true)
    expect(wrapper.find('.ant-pagination-prev .two').exists()).toBe(true)
    expect(warn).not.toHaveBeenCalled()
    warn.mockRestore()
    wrapper.unmount()
  })

  describe('responsive size', () => {
    function mockScreens(matchesMaxWidth: boolean) {
      vi.spyOn(window, 'matchMedia').mockImplementation(query => ({
        matches: matchesMaxWidth && query.includes('max-width'),
        media: query,
        addEventListener: vi.fn(),
        removeEventListener: vi.fn(),
      }) as unknown as MediaQueryList)
    }

    afterEach(() => {
      vi.restoreAllMocks()
    })

    it('shrinks to small on xs screens', async () => {
      mockScreens(true)
      const wrapper = mount(() => (
        <Pagination total={50} responsive showSizeChanger />
      ), { attachTo: document.body })
      await nextTick()

      const pagination = wrapper.find('.ant-pagination')
      expect(pagination.classes()).toContain('ant-pagination-small')
      expect(pagination.classes()).toContain('ant-pagination-mini')
      expect(wrapper.find('.ant-pagination-options-size-changer-select.ant-select-sm').exists()).toBe(true)
      wrapper.unmount()
    })

    it('keeps the default size on larger screens', async () => {
      mockScreens(false)
      const wrapper = mount(() => (
        <Pagination total={50} responsive showSizeChanger />
      ), { attachTo: document.body })
      await nextTick()

      const pagination = wrapper.find('.ant-pagination')
      expect(pagination.classes()).not.toContain('ant-pagination-small')
      expect(pagination.classes()).not.toContain('ant-pagination-mini')
      expect(wrapper.find('.ant-pagination-options-size-changer-select.ant-select-sm').exists()).toBe(false)
      wrapper.unmount()
    })

    it('keeps an explicit size over the responsive fallback', async () => {
      mockScreens(true)
      const wrapper = mount(() => (
        <Pagination total={50} responsive size="middle" showSizeChanger />
      ), { attachTo: document.body })
      await nextTick()

      const pagination = wrapper.find('.ant-pagination')
      expect(pagination.classes()).toContain('ant-pagination-middle')
      expect(pagination.classes()).not.toContain('ant-pagination-small')
      expect(pagination.classes()).not.toContain('ant-pagination-mini')
      wrapper.unmount()
    })
  })
})
