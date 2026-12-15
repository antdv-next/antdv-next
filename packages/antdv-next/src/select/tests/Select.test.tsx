import type { SelectRef } from '..'
import { describe, expect, expectTypeOf, it, vi } from 'vitest'
import { defineComponent, h, nextTick, ref } from 'vue'
import Select, { SelectOption } from '..'
import { resetWarned } from '../../_util/warning'
import ConfigProvider from '../../config-provider'
import rtlTest from '/@tests/shared/rtlTest'
import { mount } from '/@tests/utils'

describe('select', () => {
  rtlTest(() => h(Select, { options: [{ value: 'test', label: 'Test' }] }))

  it('should render correctly', () => {
    const wrapper = mount(Select, {
      props: {
        options: [{ value: 'test', label: 'Test' }],
      },
    })
    expect(wrapper.find('.ant-select').exists()).toBe(true)
    expect(wrapper.find('.ant-select-single').exists()).toBe(true)
  })

  it('should support options prop', async () => {
    const wrapper = mount(Select, {
      props: {
        options: [
          { value: 'jack', label: 'Jack' },
          { value: 'lucy', label: 'Lucy' },
          { value: 'tom', label: 'Tom' },
        ],
        open: true,
      },
      attachTo: document.body,
    })

    await nextTick()
    const options = document.querySelectorAll('.ant-select-item-option')
    expect(options.length).toBe(3)

    await wrapper.setProps({ open: false })
    await nextTick()
    wrapper.unmount()
  })

  it('should support v-model:value', async () => {
    const value = ref<string | undefined>(undefined)
    const wrapper = mount(() => (
      <Select
        v-model:value={value.value}
        options={[
          { value: 'jack', label: 'Jack' },
          { value: 'lucy', label: 'Lucy' },
        ]}
        open
      />
    ), { attachTo: document.body })

    await nextTick()
    const options = document.querySelectorAll('.ant-select-item-option')
    ;(options[0] as HTMLElement).click()
    await nextTick()

    expect(value.value).toBe('jack')
    wrapper.unmount()
  })

  it('should support placeholder', () => {
    const wrapper = mount(Select, {
      props: {
        placeholder: 'Select a person',
      },
    })
    expect(wrapper.find('.ant-select-placeholder').exists()).toBe(true)
    expect(wrapper.find('.ant-select-placeholder').text()).toBe('Select a person')
  })

  it('should support disabled', () => {
    const wrapper = mount(Select, {
      props: {
        disabled: true,
      },
    })
    expect(wrapper.find('.ant-select-disabled').exists()).toBe(true)
  })

  it('should support allowClear', async () => {
    const wrapper = mount(Select, {
      props: {
        allowClear: true,
        value: 'test',
        options: [{ value: 'test', label: 'Test' }],
      },
    })
    expect(wrapper.find('.ant-select-clear').exists()).toBe(true)
  })

  it('should trigger onClear when clear button is clicked', async () => {
    const onClear = vi.fn()
    const wrapper = mount(Select, {
      props: {
        allowClear: true,
        value: 'test',
        options: [{ value: 'test', label: 'Test' }],
        onClear,
      },
    })

    // The clear affordance is a <button> now; clearing happens on click so it
    // also works for keyboard activation (@v-c/select #1224).
    await wrapper.find('.ant-select-clear').trigger('mousedown')
    await wrapper.find('.ant-select-clear').trigger('click')
    expect(onClear).toHaveBeenCalled()
  })

  it('should support status prop', () => {
    const wrapper = mount(Select, {
      props: {
        status: 'error',
      },
    })
    expect(wrapper.find('.ant-select-status-error').exists()).toBe(true)
  })

  it('should support warning status', () => {
    const wrapper = mount(Select, {
      props: {
        status: 'warning',
      },
    })
    expect(wrapper.find('.ant-select-status-warning').exists()).toBe(true)
  })

  it('should support multiple mode', async () => {
    const wrapper = mount(Select, {
      props: {
        mode: 'multiple',
        options: [
          { value: 'jack', label: 'Jack' },
          { value: 'lucy', label: 'Lucy' },
        ],
        open: true,
      },
      attachTo: document.body,
    })

    expect(wrapper.find('.ant-select-multiple').exists()).toBe(true)

    await wrapper.setProps({ open: false })
    await nextTick()
    wrapper.unmount()
  })

  it('should support tags mode', async () => {
    const wrapper = mount(Select, {
      props: {
        mode: 'tags',
        options: [{ value: 'test', label: 'Test' }],
      },
    })

    expect(wrapper.find('.ant-select-multiple').exists()).toBe(true)
  })

  it('should support size prop', () => {
    const wrapperLarge = mount(Select, {
      props: { size: 'large' },
    })
    expect(wrapperLarge.find('.ant-select-lg').exists()).toBe(true)

    const wrapperSmall = mount(Select, {
      props: { size: 'small' },
    })
    expect(wrapperSmall.find('.ant-select-sm').exists()).toBe(true)
  })

  it('should support onChange event', async () => {
    const onChange = vi.fn()
    const wrapper = mount(Select, {
      props: {
        options: [{ value: 'test', label: 'Test' }],
        open: true,
        onChange,
      },
      attachTo: document.body,
    })

    await nextTick()
    const option = document.querySelector('.ant-select-item-option')
    ;(option as HTMLElement)?.click()
    await nextTick()

    expect(onChange).toHaveBeenCalled()

    await wrapper.setProps({ open: false })
    await nextTick()
    wrapper.unmount()
  })

  it('should support onSelect event', async () => {
    const onSelect = vi.fn()
    const wrapper = mount(Select, {
      props: {
        options: [{ value: 'test', label: 'Test' }],
        open: true,
        onSelect,
      },
      attachTo: document.body,
    })

    await nextTick()
    const option = document.querySelector('.ant-select-item-option')
    ;(option as HTMLElement)?.click()
    await nextTick()

    expect(onSelect).toHaveBeenCalled()

    await wrapper.setProps({ open: false })
    await nextTick()
    wrapper.unmount()
  })

  it('should support onBlur and onFocus', async () => {
    const onBlur = vi.fn()
    const onFocus = vi.fn()
    const wrapper = mount(Select, {
      props: {
        onBlur,
        onFocus,
      },
      attachTo: document.body,
    })

    const input = wrapper.find('input')
    input.element.focus()
    await nextTick()
    expect(onFocus).toHaveBeenCalled()

    input.element.blur()
    await nextTick()
    expect(onBlur).toHaveBeenCalled()
    wrapper.unmount()
  })

  it('should support defaultValue', () => {
    const wrapper = mount(Select, {
      props: {
        defaultValue: 'test',
        options: [{ value: 'test', label: 'Test' }],
      },
    })
    expect(wrapper.find('.ant-select-content-has-value').text()).toBe('Test')
  })

  it('should support id prop', () => {
    const wrapper = mount(Select, {
      props: {
        id: 'test-id',
      },
    })
    expect(wrapper.find('#test-id').exists()).toBe(true)
  })

  it('should support data attributes', () => {
    const wrapper = mount(() => (
      <Select
        data-test="test-id"
        data-id="12345"
      />
    ))
    const select = wrapper.find('.ant-select')
    expect(select.attributes('data-test')).toBe('test-id')
    expect(select.attributes('data-id')).toBe('12345')
  })

  it('should support Option children', () => {
    const wrapper = mount(Select, {
      slots: {
        default: () => [
          h(SelectOption, { value: 'test1' }, () => 'Test 1'),
          h(SelectOption, { value: 'test2' }, () => 'Test 2'),
        ],
      },
    })
    expect(wrapper.find('.ant-select').exists()).toBe(true)
  })

  it('should render Option children as options', async () => {
    const dropdownCountBefore = document.querySelectorAll('.ant-select-dropdown').length
    const wrapper = mount(Select, {
      props: {
        open: true,
      },
      slots: {
        default: () => [
          h(SelectOption, { value: 'test1' }, () => 'Test 1'),
          h(SelectOption, { value: 'test2' }, () => 'Test 2'),
        ],
      },
      attachTo: document.body,
    })

    await nextTick()
    const options = Array
      .from(document.querySelectorAll('.ant-select-dropdown'))
      .slice(dropdownCountBefore)
      .flatMap(dropdown => Array.from(dropdown.querySelectorAll('.ant-select-item-option')))
    expect(options.length).toBe(2)
    expect((options[0] as HTMLElement).textContent).toBe('Test 1')

    await wrapper.setProps({ open: false })
    await nextTick()
    wrapper.unmount()
  })

  it('should support OptGroup', async () => {
    const wrapper = mount(Select, {
      props: {
        open: true,
        options: [
          {
            label: 'Group 1',
            options: [
              { value: 'test1', label: 'Test 1' },
            ],
          },
        ],
      },
      attachTo: document.body,
    })

    await nextTick()
    expect(document.querySelector('.ant-select-item-group')).toBeTruthy()

    await wrapper.setProps({ open: false })
    await nextTick()
    wrapper.unmount()
  })

  it('should support showSearch', async () => {
    const wrapper = mount(Select, {
      props: {
        showSearch: true,
        options: [
          { value: 'jack', label: 'Jack' },
          { value: 'lucy', label: 'Lucy' },
        ],
      },
    })
    expect(wrapper.find('.ant-select-show-search').exists()).toBe(true)
  })

  it('should support prefix', () => {
    const wrapper = mount(Select, {
      props: {
        prefix: 'Icon',
      },
    })
    expect(wrapper.find('.ant-select-prefix').exists()).toBe(true)
  })

  it('should support variant prop', () => {
    const wrapperOutlined = mount(Select, {
      props: { variant: 'outlined' },
    })
    expect(wrapperOutlined.find('.ant-select-outlined').exists()).toBe(true)

    const wrapperFilled = mount(Select, {
      props: { variant: 'filled' },
    })
    expect(wrapperFilled.find('.ant-select-filled').exists()).toBe(true)

    const wrapperBorderless = mount(Select, {
      props: { variant: 'borderless' },
    })
    expect(wrapperBorderless.find('.ant-select-borderless').exists()).toBe(true)
  })

  it('should support global variant from ConfigProvider', () => {
    const wrapper = mount(ConfigProvider, {
      props: { variant: 'filled' },
      slots: {
        default: () => h(Select, {
          options: [{ value: 'jack', label: 'Jack' }],
        }),
      },
    })

    expect(wrapper.find('.ant-select-filled').exists()).toBe(true)
  })

  it('should support maxCount in multiple mode', async () => {
    const value = ref(['jack'])
    const wrapper = mount(() => (
      <Select
        v-model:value={value.value}
        mode="multiple"
        maxCount={2}
        options={[
          { value: 'jack', label: 'Jack' },
          { value: 'lucy', label: 'Lucy' },
          { value: 'tom', label: 'Tom' },
        ]}
      />
    ))

    expect(wrapper.find('.ant-select-multiple').exists()).toBe(true)
  })

  it('should use ConfigProvider getPopupContainer for dropdown', async () => {
    const popupContainer = document.createElement('div')
    popupContainer.className = 'select-popup-container'
    document.body.appendChild(popupContainer)

    const wrapper = mount(ConfigProvider, {
      props: {
        getPopupContainer: () => popupContainer,
      },
      slots: {
        default: () => h(Select, {
          open: true,
          options: [{ value: 'test', label: 'Test' }],
        }),
      },
      attachTo: document.body,
    })

    await nextTick()

    expect(popupContainer.querySelector('.ant-select-dropdown')).toBeTruthy()

    wrapper.unmount()
    popupContainer.remove()
  })

  // ========================= Deprecated =========================
  it('should warn deprecated popupClassName', () => {
    resetWarned()
    const errSpy = vi.spyOn(console, 'error').mockImplementation(() => {})
    const wrapper = mount(() => (
      <Select
        options={[{ value: 'test', label: 'Test' }]}
        popupClassName="legacy-popup"
      />
    ))
    expect(errSpy).toHaveBeenCalledWith(
      expect.stringContaining(
        'Warning: [antd: Select] `popupClassName` is deprecated. Please use `classes.popup.root` instead.',
      ),
    )
    errSpy.mockRestore()
    wrapper.unmount()
  })
  // https://github.com/ant-design/ant-design/pull/59632
  it.each([undefined, 'multiple', 'tags'] as const)(
    'should support autoComplete configuration in %s mode',
    async (mode) => {
      const config = ref<Record<string, any> | undefined>()
      const autoComplete = ref<string | undefined>()
      const wrapper = mount(defineComponent(() => () => (
        <ConfigProvider select={config.value}>
          <Select mode={mode} autoComplete={autoComplete.value} />
        </ConfigProvider>
      )))
      const getAutoComplete = () => wrapper.find('input').attributes('autocomplete')
      expect(getAutoComplete()).toBe('off')

      config.value = { autoComplete: 'new-password' }
      await nextTick()
      expect(getAutoComplete()).toBe('new-password')

      autoComplete.value = 'on'
      await nextTick()
      expect(getAutoComplete()).toBe('on')

      autoComplete.value = undefined
      await nextTick()
      expect(getAutoComplete()).toBe('new-password')

      config.value = undefined
      await nextTick()
      expect(getAutoComplete()).toBe('off')
      wrapper.unmount()
    },
  )

  describe('allowClear with ConfigProvider', () => {
    const options = [{ value: 'value', label: 'Label' }]
    const mountWithConfig = (selectConfig: Record<string, any>, selectProps: Record<string, any> = {}) =>
      mount(ConfigProvider, {
        props: { select: selectConfig } as any,
        slots: {
          default: () => h(Select, { defaultValue: 'value', options, ...selectProps }),
        },
      })

    it('inherits allowClear from ConfigProvider when the prop is undefined', () => {
      const wrapper = mountWithConfig({ allowClear: true })
      expect(wrapper.find('.ant-select-clear').exists()).toBe(true)
    })

    it('lets allowClear=false override ConfigProvider', () => {
      const wrapper = mountWithConfig({ allowClear: true }, { allowClear: false })
      expect(wrapper.find('.ant-select-clear').exists()).toBe(false)
    })

    it('lets allowClear=true override ConfigProvider false', () => {
      const wrapper = mountWithConfig({ allowClear: false }, { allowClear: true })
      expect(wrapper.find('.ant-select-clear').exists()).toBe(true)
    })

    it('inherits a custom clearIcon from ConfigProvider', () => {
      const wrapper = mountWithConfig({ allowClear: { clearIcon: h('span', { class: 'custom-clear-icon' }, 'X') } })
      expect(wrapper.find('.custom-clear-icon').exists()).toBe(true)
      expect(wrapper.find('.ant-select-clear').exists()).toBe(true)
    })

    it('prefers the prop clearIcon over the ConfigProvider one', () => {
      const wrapper = mountWithConfig(
        { allowClear: { clearIcon: h('span', { class: 'context-icon' }, 'Ctx') } },
        { allowClear: { clearIcon: h('span', { class: 'prop-icon' }, 'Prop') } },
      )
      expect(wrapper.find('.context-icon').exists()).toBe(false)
      expect(wrapper.find('.prop-icon').exists()).toBe(true)
    })
  })

  describe('event listeners', () => {
    const options = [{ value: 'jack', label: 'Jack' }]

    it('does not declare any on* key as a runtime prop', () => {
      const onKeys = Object.keys((Select as any).props).filter(key => /^on[A-Z]/.test(key))
      expect(onKeys).toEqual([])
      expect((Select as any).emits).toContain('search')
    })

    it('emits search exactly once per input change', async () => {
      const onSearch = vi.fn()
      const wrapper = mount(Select, {
        props: { options, showSearch: true, onSearch },
      })
      const input = wrapper.find('input')
      input.element.value = 'ja'
      await input.trigger('input')
      expect(onSearch).toHaveBeenCalledTimes(1)
      expect(onSearch).toHaveBeenCalledWith('ja')
      wrapper.unmount()
    })

    it('calls each keyboard/mouse/focus listener exactly once', async () => {
      const handlers = {
        onFocus: vi.fn(),
        onBlur: vi.fn(),
        onKeydown: vi.fn(),
        onKeyup: vi.fn(),
        onClick: vi.fn(),
        onInputKeydown: vi.fn(),
        onMousedown: vi.fn(),
        onMouseenter: vi.fn(),
        onMouseleave: vi.fn(),
      }
      const wrapper = mount(Select, {
        props: { options, showSearch: true, ...handlers },
        attachTo: document.body,
      })
      const root = wrapper.find('.ant-select')
      const input = wrapper.find('input')

      await input.trigger('focus')
      await input.trigger('keydown', { key: 'a' })
      await input.trigger('keyup', { key: 'a' })
      await root.trigger('mousedown')
      await root.trigger('click')
      await root.trigger('mouseenter')
      await root.trigger('mouseleave')
      await input.trigger('focusout')

      for (const [name, fn] of Object.entries(handlers))
        expect(fn, name).toHaveBeenCalledTimes(1)
      wrapper.unmount()
    })
  })

  it('should expose focus/blur/scrollTo typed as SelectRef', async () => {
    const selectRef = ref<SelectRef>()
    const wrapper = mount(
      defineComponent({
        setup() {
          return () => <Select ref={selectRef} options={[{ label: 'a', value: 'a' }]} />
        },
      }),
      { attachTo: document.body },
    )
    await nextTick()

    expectTypeOf<SelectRef['focus']>().toEqualTypeOf<(options?: FocusOptions) => void>()
    expectTypeOf<SelectRef['blur']>().toEqualTypeOf<() => void>()
    expect(typeof selectRef.value?.focus).toBe('function')
    expect(typeof selectRef.value?.blur).toBe('function')
    expect(typeof selectRef.value?.scrollTo).toBe('function')

    const input = wrapper.find('input').element
    selectRef.value!.focus()
    expect(document.activeElement).toBe(input)
    selectRef.value!.blur()
    expect(document.activeElement).not.toBe(input)
    expect(() => selectRef.value!.scrollTo(0)).not.toThrow()
    wrapper.unmount()
  })
})
