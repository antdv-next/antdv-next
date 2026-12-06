import { afterEach, describe, expect, it, vi } from 'vitest'
import { defineComponent, nextTick, ref } from 'vue'
import Select from '..'
import { resetWarned } from '../../_util/warning'
import ConfigProvider from '../../config-provider'
import Form, { FormItem } from '../../form'
import { enableAutoUnmount, mount } from '/@tests/utils'

enableAutoUnmount(afterEach)

// https://github.com/ant-design/ant-design/pull/59185
describe('select suffix', () => {
  const getSuffix = (wrapper: ReturnType<typeof mount>) => wrapper.find('.ant-select-suffix')

  it('should support deprecated suffixIcon prop', () => {
    const wrapper = mount(() => <Select suffixIcon="foobar" />)
    expect(getSuffix(wrapper).text()).toBe('foobar')
  })

  it('should support suffix prop', () => {
    const wrapper = mount(() => <Select suffix="foobar" />)
    expect(getSuffix(wrapper).text()).toBe('foobar')
  })

  it('should support suffix slot with priority over prop', () => {
    const wrapper = mount(() => (
      <Select suffix="prop" v-slots={{ suffix: () => <span class="slot-suffix">slot</span> }} />
    ))
    expect(getSuffix(wrapper).find('.slot-suffix').exists()).toBe(true)
    expect(getSuffix(wrapper).text()).toBe('slot')
  })

  it('should prefer suffix prop over suffixIcon prop', () => {
    const wrapper = mount(() => <Select suffix="foobar" suffixIcon={null} />)
    expect(getSuffix(wrapper).text()).toBe('foobar')
  })

  it('should support function suffix prop and slot', async () => {
    const open = ref(false)
    const wrapper = mount(defineComponent(() => () => (
      <div>
        <Select class="prop-select" open={open.value} suffix={({ open }: { open: boolean }) => (open ? 'opened' : 'closed')} />
        <Select class="slot-select" open={open.value} v-slots={{ suffix: ({ open }: { open: boolean }) => (open ? 'opened' : 'closed') }} />
      </div>
    )), { attachTo: document.body })
    expect(wrapper.find('.prop-select .ant-select-suffix').text()).toBe('closed')
    expect(wrapper.find('.slot-select .ant-select-suffix').text()).toBe('closed')

    open.value = true
    await nextTick()
    expect(wrapper.find('.prop-select .ant-select-suffix').text()).toBe('opened')
    expect(wrapper.find('.slot-select .ant-select-suffix').text()).toBe('opened')
    wrapper.unmount()
  })

  it('should not render suffix when function returns undefined', () => {
    const wrapper = mount(() => <Select suffix={() => undefined} />)
    expect(getSuffix(wrapper).exists()).toBe(false)
    expect(wrapper.find('.ant-select').classes()).not.toContain('ant-select-show-arrow')
  })

  it('should keep showArrow compatibility with null suffix', () => {
    resetWarned()
    const errSpy = vi.spyOn(console, 'error').mockImplementation(() => {})
    const wrapper = mount(() => <Select showArrow suffix={null} />)
    expect(errSpy).toHaveBeenCalledWith(
      'Warning: [antd: Select] `showArrow` is deprecated which will be removed in next major version. It will be a default behavior, you can hide it by setting `suffix` to null.',
    )
    expect(wrapper.find('.ant-select-show-arrow').exists()).toBe(true)
    errSpy.mockRestore()
  })

  it.each([
    ['custom', 'foobar'],
    ['null', null],
  ])('should keep feedback icon with %s suffix', (_, suffix) => {
    const wrapper = mount(() => (
      <Form>
        <FormItem hasFeedback validateStatus="error">
          <Select suffix={suffix} />
        </FormItem>
      </Form>
    ))
    expect(wrapper.find('.ant-form-item-feedback-icon-error').exists()).toBe(true)
  })

  it('should support suffixIcon in config provider', () => {
    const wrapper = mount(() => (
      <ConfigProvider select={{ suffixIcon: 'foobar' }}>
        <Select />
      </ConfigProvider>
    ))
    expect(getSuffix(wrapper).text()).toBe('foobar')
  })

  it('should support suffix in config provider', () => {
    const wrapper = mount(() => (
      <ConfigProvider select={{ suffix: 'foobar' }}>
        <Select />
      </ConfigProvider>
    ))
    expect(getSuffix(wrapper).text()).toBe('foobar')
  })

  it('should prefer suffix over suffixIcon in config provider', () => {
    const wrapper = mount(() => (
      <ConfigProvider select={{ suffix: 'foobar', suffixIcon: 'legacy' }}>
        <Select />
      </ConfigProvider>
    ))
    expect(getSuffix(wrapper).text()).toBe('foobar')
  })

  it('should prefer suffixIcon prop over config provider', () => {
    const wrapper = mount(() => (
      <ConfigProvider select={{ suffixIcon: 'foobar' }}>
        <Select suffixIcon="bamboo" />
      </ConfigProvider>
    ))
    expect(getSuffix(wrapper).text()).toBe('bamboo')
  })

  // https://github.com/ant-design/ant-design/pull/59709
  it('should hide the default decorative icons from assistive technologies', async () => {
    const props = ref<Record<string, any>>({})
    const wrapper = mount(defineComponent(() => () => <Select {...props.value} />), { attachTo: document.body })
    expect(wrapper.find('.anticon-down').attributes('aria-hidden')).toBe('true')

    props.value = { loading: true }
    await nextTick()
    expect(wrapper.find('.anticon-loading').attributes('aria-hidden')).toBe('true')

    props.value = { showSearch: true, open: true }
    await nextTick()
    expect(wrapper.find('.anticon-search').attributes('aria-hidden')).toBe('true')
    wrapper.unmount()
  })

  describe('showSearch.searchIcon', () => {
    it.each([
      ['text', 'custom-search'],
      ['VNode', <span>custom-search</span>],
      ['render function', () => <span>custom-search</span>],
    ])('should support a %s search icon', (_, searchIcon) => {
      const wrapper = mount(() => <Select open showSearch={{ searchIcon }} />)
      expect(getSuffix(wrapper).text()).toBe('custom-search')
      expect(wrapper.find('.anticon-search').exists()).toBe(false)
    })

    it.each([undefined, true, {}])('should fall back to config provider with showSearch=%s', (showSearch) => {
      const wrapper = mount(() => (
        <ConfigProvider select={{ showSearch: { searchIcon: 'configured-search' } }}>
          <Select open showSearch={showSearch} />
        </ConfigProvider>
      ))
      expect(getSuffix(wrapper).text()).toBe('configured-search')
    })

    it('should fall back to config provider when local showSearch is null', () => {
      const wrapper = mount(() => (
        <ConfigProvider select={{ showSearch: { searchIcon: 'configured-search' } }}>
          <Select open showSearch={null as any} />
        </ConfigProvider>
      ))
      expect(getSuffix(wrapper).text()).toBe('configured-search')
    })

    it('should use the default search icon when config provider showSearch is null', () => {
      const wrapper = mount(() => (
        <ConfigProvider select={{ showSearch: null as any }}>
          <Select open showSearch />
        </ConfigProvider>
      ))
      expect(wrapper.find('.anticon-search').attributes('aria-hidden')).toBe('true')
    })

    it('should prefer the local search icon over config provider', () => {
      const wrapper = mount(() => (
        <ConfigProvider select={{ showSearch: { searchIcon: 'configured-search' } }}>
          <Select open showSearch={{ searchIcon: 'local-search' }} />
        </ConfigProvider>
      ))
      expect(getSuffix(wrapper).text()).toBe('local-search')
    })

    it.each([null, false, ''])('should preserve an explicitly empty local search icon (%s)', (searchIcon) => {
      const wrapper = mount(() => (
        <ConfigProvider select={{ showSearch: { searchIcon: 'configured-search' } }}>
          <Select open showSearch={{ searchIcon }} />
        </ConfigProvider>
      ))
      expect(getSuffix(wrapper).exists()).toBe(false)
    })

    it('should preserve an explicitly null search icon from config provider', () => {
      const wrapper = mount(() => (
        <ConfigProvider select={{ showSearch: { searchIcon: null } }}>
          <Select open showSearch />
        </ConfigProvider>
      ))
      expect(getSuffix(wrapper).exists()).toBe(false)
    })

    it('should suppress the default search icon when config provider disables search', () => {
      const wrapper = mount(() => (
        <ConfigProvider select={{ showSearch: false }}>
          <Select open showSearch />
        </ConfigProvider>
      ))
      expect(getSuffix(wrapper).exists()).toBe(false)
    })

    it('should keep the default search icon with an empty search config', () => {
      const wrapper = mount(() => <Select open showSearch={{}} />)
      expect(wrapper.find('.anticon-search').attributes('aria-hidden')).toBe('true')
    })

    it('should keep feedback when the search icon is explicitly null', () => {
      const wrapper = mount(() => (
        <Form>
          <FormItem hasFeedback validateStatus="error">
            <Select open showSearch={{ searchIcon: null }} />
          </FormItem>
        </Form>
      ))
      expect(getSuffix(wrapper).find('.ant-form-item-feedback-icon-error').exists()).toBe(true)
      expect(wrapper.find('.anticon-search').exists()).toBe(false)
    })

    it('should keep the down icon when closed or search is disabled', async () => {
      const wrapper = mount(Select, { props: { showSearch: { searchIcon: 'custom-search' } } })
      expect(wrapper.find('.anticon-down').exists()).toBe(true)

      await wrapper.setProps({ open: true, showSearch: false })
      expect(wrapper.find('.anticon-down').exists()).toBe(true)
      expect(wrapper.text()).not.toContain('custom-search')
    })

    it('should prefer loading and explicit suffix over the search icon', async () => {
      const wrapper = mount(Select, { props: { open: true, loading: true, showSearch: { searchIcon: 'custom-search' } } })
      expect(wrapper.find('.anticon-loading').exists()).toBe(true)
      expect(wrapper.text()).not.toContain('custom-search')

      await wrapper.setProps({ suffix: 'custom-suffix' })
      expect(getSuffix(wrapper).text()).toBe('custom-suffix')
      expect(wrapper.find('.anticon-loading').exists()).toBe(false)
    })

    it('should react to local and config provider search icon changes', async () => {
      const searchIcon = ref<string>()
      const contextSearchIcon = ref('configured-search')
      const wrapper = mount(() => (
        <ConfigProvider select={{ showSearch: { searchIcon: contextSearchIcon.value } }}>
          <Select open showSearch={{ searchIcon: searchIcon.value }} />
        </ConfigProvider>
      ))
      expect(getSuffix(wrapper).text()).toBe('configured-search')

      contextSearchIcon.value = 'updated-config'
      await nextTick()
      expect(getSuffix(wrapper).text()).toBe('updated-config')

      searchIcon.value = 'local-search'
      await nextTick()
      expect(getSuffix(wrapper).text()).toBe('local-search')

      searchIcon.value = undefined
      await nextTick()
      expect(getSuffix(wrapper).text()).toBe('updated-config')
    })
  })

  it('should warn when using deprecated suffixIcon prop', () => {
    resetWarned()
    const errSpy = vi.spyOn(console, 'error').mockImplementation(() => {})
    mount(() => <Select suffixIcon="foobar" />)
    expect(errSpy).toHaveBeenCalledWith(
      'Warning: [antd: Select] `suffixIcon` is deprecated. Please use `suffix` instead.',
    )
    errSpy.mockRestore()
  })
})
