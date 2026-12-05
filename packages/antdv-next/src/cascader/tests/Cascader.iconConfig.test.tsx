import { describe, expect, it, vi } from 'vitest'
import { h, nextTick } from 'vue'
import Cascader, { CascaderPanel } from '..'
import { resetWarned } from '../../_util/warning'
import ConfigProvider from '../../config-provider'
import { mount } from '/@tests/utils'

const options = [
  {
    value: 'zj',
    label: 'Zhejiang',
    children: [
      { value: 'hz', label: 'Hangzhou' },
    ],
  },
]

const asyncOptions = [
  { value: 'zj', label: 'Zhejiang', isLeaf: false },
]

// A pending promise keeps the clicked column in its loading state
const pendingLoadData = () => new Promise<void>(() => {})

async function openAndExpandFirstItem(props: Record<string, any>, slots?: Record<string, any>) {
  const wrapper = mount(Cascader, {
    props: { open: true, loadData: pendingLoadData, ...props },
    slots,
    attachTo: document.body,
  })
  await new Promise(resolve => setTimeout(resolve, 0))
  const firstItem = document.querySelector('.ant-cascader-menu-item') as HTMLElement
  firstItem.click()
  await new Promise(resolve => setTimeout(resolve, 0))
  return wrapper
}

describe('cascader ConfigProvider icons', () => {
  it('uses ConfigProvider.cascader.suffixIcon when no component-level suffixIcon is given', () => {
    const wrapper = mount(ConfigProvider, {
      props: {
        cascader: { suffixIcon: h('span', { class: 'cfg-suffix' }, 'S') },
      },
      slots: {
        default: () => h(Cascader, { options }),
      },
    })
    expect(wrapper.find('.cfg-suffix').exists()).toBe(true)
  })

  it('component-level suffixIcon wins over ConfigProvider', () => {
    const wrapper = mount(ConfigProvider, {
      props: {
        cascader: { suffixIcon: h('span', { class: 'cfg-suffix' }, 'S') },
      },
      slots: {
        default: () => h(Cascader, { options, suffixIcon: h('span', { class: 'inline-suffix' }, 'X') }),
      },
    })
    expect(wrapper.find('.inline-suffix').exists()).toBe(true)
    expect(wrapper.find('.cfg-suffix').exists()).toBe(false)
  })

  it('uses ConfigProvider.cascader.clearIcon as the clear button icon', () => {
    resetWarned()
    const errSpy = vi.spyOn(console, 'error').mockImplementation(() => {})
    const wrapper = mount(ConfigProvider, {
      props: {
        cascader: { clearIcon: h('span', { class: 'cfg-clear' }, '×') },
      },
      slots: {
        default: () => h(Cascader, { options, value: ['zj', 'hz'], allowClear: true }),
      },
    })
    expect(wrapper.find('.cfg-clear').exists()).toBe(true)
    // the context icon is not the deprecated `clearIcon` prop, so it must not warn
    expect(errSpy).not.toHaveBeenCalledWith(expect.stringContaining('`clearIcon` is deprecated'))
    errSpy.mockRestore()
  })

  it('top-level clearIcon wins over ConfigProvider and warns deprecated', () => {
    resetWarned()
    const errSpy = vi.spyOn(console, 'error').mockImplementation(() => {})
    const wrapper = mount(ConfigProvider, {
      props: {
        cascader: { clearIcon: h('span', { class: 'cfg-clear' }, '×') },
      },
      slots: {
        default: () =>
          h(Cascader, {
            options,
            value: ['zj', 'hz'],
            clearIcon: h('span', { class: 'inline-clear' }, '×'),
          }),
      },
    })
    expect(wrapper.find('.inline-clear').exists()).toBe(true)
    expect(wrapper.find('.cfg-clear').exists()).toBe(false)
    expect(errSpy).toHaveBeenCalledWith(
      expect.stringContaining(
        'Warning: [antd: Cascader] `clearIcon` is deprecated. Please use `allowClear={{ clearIcon: VueNode }}` instead.',
      ),
    )
    errSpy.mockRestore()
    wrapper.unmount()
  })

  it('uses ConfigProvider.cascader.removeIcon for multi-select tag remove buttons', () => {
    const wrapper = mount(ConfigProvider, {
      props: {
        cascader: { removeIcon: h('span', { class: 'cfg-remove' }, '×') },
      },
      slots: {
        default: () => h(Cascader, { options, multiple: true, value: [['zj', 'hz']] }),
      },
    })
    expect(wrapper.find('.cfg-remove').exists()).toBe(true)
  })
})

describe('cascader loadingIcon', () => {
  it('renders the default loading icon while loadData is pending', async () => {
    const wrapper = await openAndExpandFirstItem({ options: asyncOptions })
    const loadingIcon = document.querySelector('.ant-cascader-menu-item-loading-icon')
    expect(loadingIcon).toBeTruthy()
    expect(loadingIcon!.querySelector('.anticon-loading')).toBeTruthy()
    wrapper.unmount()
  })

  it('renders the loadingIcon prop instead of the default icon while loading', async () => {
    const wrapper = await openAndExpandFirstItem({
      options: asyncOptions,
      loadingIcon: h('span', { class: 'custom-loading' }, 'L'),
    })
    const loadingIcon = document.querySelector('.ant-cascader-menu-item-loading-icon')
    expect(loadingIcon).toBeTruthy()
    expect(loadingIcon!.querySelector('.custom-loading')).toBeTruthy()
    expect(loadingIcon!.querySelector('.anticon-loading')).toBeFalsy()
    wrapper.unmount()
  })

  it('uses ConfigProvider.cascader.loadingIcon when no prop is given', async () => {
    const wrapper = mount(ConfigProvider, {
      props: {
        cascader: { loadingIcon: h('span', { class: 'cfg-loading' }, 'L') },
      },
      slots: {
        default: () => h(Cascader, {
          options: asyncOptions,
          open: true,
          loadData: pendingLoadData,
        }),
      },
    })
    await new Promise(resolve => setTimeout(resolve, 0))
    const firstItem = document.querySelector('.ant-cascader-menu-item') as HTMLElement
    firstItem.click()
    await new Promise(resolve => setTimeout(resolve, 0))
    const loadingIcon = document.querySelector('.ant-cascader-menu-item-loading-icon')
    expect(loadingIcon).toBeTruthy()
    expect(loadingIcon!.querySelector('.cfg-loading')).toBeTruthy()
    wrapper.unmount()
  })

  it('renders the #loadingIcon slot while loadData is pending', async () => {
    const wrapper = await openAndExpandFirstItem(
      { options: asyncOptions },
      { loadingIcon: () => h('span', { class: 'slot-loading' }, 'S') },
    )
    const loadingIcon = document.querySelector('.ant-cascader-menu-item-loading-icon')
    expect(loadingIcon).toBeTruthy()
    expect(loadingIcon!.querySelector('.slot-loading')).toBeTruthy()
    wrapper.unmount()
  })

  it('#loadingIcon slot takes priority over loadingIcon prop', async () => {
    const wrapper = await openAndExpandFirstItem(
      { options: asyncOptions, loadingIcon: h('span', { class: 'prop-loading' }, 'P') },
      { loadingIcon: () => h('span', { class: 'slot-loading' }, 'S') },
    )
    const loadingIcon = document.querySelector('.ant-cascader-menu-item-loading-icon')
    expect(loadingIcon!.querySelector('.slot-loading')).toBeTruthy()
    expect(loadingIcon!.querySelector('.prop-loading')).toBeFalsy()
    wrapper.unmount()
  })

  it('renders the #loadingIcon slot in Panel while loadData is pending', async () => {
    const wrapper = mount(CascaderPanel, {
      props: { options: asyncOptions, loadData: pendingLoadData },
      slots: { loadingIcon: () => h('span', { class: 'slot-loading' }, 'S') },
      attachTo: document.body,
    })
    await new Promise(resolve => setTimeout(resolve, 0))
    const firstItem = document.querySelector('.ant-cascader-menu-item') as HTMLElement
    firstItem.click()
    await new Promise(resolve => setTimeout(resolve, 0))
    const loadingIcon = document.querySelector('.ant-cascader-menu-item-loading-icon')
    expect(loadingIcon).toBeTruthy()
    expect(loadingIcon!.querySelector('.slot-loading')).toBeTruthy()
    wrapper.unmount()
  })
})

describe('cascader icon empty-slot fallback', () => {
  it('falls back to the expandIcon prop when the slot renders empty', async () => {
    const wrapper = mount(Cascader, {
      props: { options, open: true, expandIcon: h('span', { class: 'prop-expand' }, 'E') },
      slots: { expandIcon: () => [] },
      attachTo: document.body,
    })
    await nextTick()
    await nextTick()
    const expandIcon = document.querySelector('.ant-cascader-menu-item-expand-icon')
    wrapper.unmount()
    expect(expandIcon).toBeTruthy()
    expect(expandIcon!.querySelector('.prop-expand')).toBeTruthy()
  })

  it('does not render function source when expandIcon prop render fn returns undefined', async () => {
    const wrapper = mount(Cascader, {
      props: { options, open: true, expandIcon: () => undefined },
      attachTo: document.body,
    })
    await nextTick()
    await nextTick()
    const expandIcon = document.querySelector('.ant-cascader-menu-item-expand-icon')
    const text = expandIcon?.textContent ?? ''
    wrapper.unmount()
    expect(expandIcon).toBeTruthy()
    expect(text).not.toContain('=>')
  })
})

describe('cascader searchIcon', () => {
  it('should support custom searchIcon', () => {
    const wrapper = mount(Cascader, {
      props: {
        options,
        open: true,
        showSearch: { searchIcon: h('span', { class: 'custom-search' }, 'S') },
      },
      attachTo: document.body,
    })
    expect(wrapper.findAll('.ant-select-suffix .custom-search').length).toBe(1)
    wrapper.unmount()
  })

  it('should support ConfigProvider searchIcon', () => {
    const wrapper = mount(ConfigProvider, {
      props: {
        cascader: { searchIcon: h('span', { class: 'cfg-search' }, 'S') },
      },
      slots: {
        default: () => h(Cascader, { options, open: true, showSearch: true }),
      },
      attachTo: document.body,
    })
    expect(wrapper.findAll('.ant-select-suffix .cfg-search').length).toBe(1)
    wrapper.unmount()
  })

  it('should prefer prop searchIcon over ConfigProvider searchIcon', () => {
    const wrapper = mount(ConfigProvider, {
      props: {
        cascader: { searchIcon: h('span', { class: 'cfg-search' }, 'S') },
      },
      slots: {
        default: () =>
          h(Cascader, {
            options,
            open: true,
            showSearch: { searchIcon: h('span', { class: 'custom-search' }, 'S') },
          }),
      },
      attachTo: document.body,
    })
    expect(wrapper.findAll('.ant-select-suffix .custom-search').length).toBe(1)
    expect(wrapper.find('.ant-select-suffix .cfg-search').exists()).toBe(false)
    wrapper.unmount()
  })

  it('should invoke a function-typed searchIcon from the prop and ConfigProvider', () => {
    const wrapper = mount(ConfigProvider, {
      props: {
        cascader: { searchIcon: () => h('span', { class: 'cfg-search' }, 'C') },
      },
      slots: {
        default: () =>
          h('div', [
            h(Cascader, {
              options,
              open: true,
              showSearch: { searchIcon: () => h('span', { class: 'custom-search' }, 'P') },
            }),
            h(Cascader, { options, open: true, showSearch: true }),
          ]),
      },
      attachTo: document.body,
    })
    expect(wrapper.findAll('.ant-select-suffix .custom-search').length).toBe(1)
    expect(wrapper.findAll('.ant-select-suffix .cfg-search').length).toBe(1)
    wrapper.unmount()
  })
})
