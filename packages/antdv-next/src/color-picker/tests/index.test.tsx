import type { FormInstance } from '../../form'
import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest'
import { nextTick, reactive, shallowRef } from 'vue'
import ColorPicker from '..'
import ConfigProvider from '../../config-provider'
import Form, { FormItem } from '../../form'
import { AggregationColor } from '../color'
import mountTest from '/@tests/shared/mountTest'
import rtlTest from '/@tests/shared/rtlTest'
import { mount, waitFakeTimer } from '/@tests/utils'

async function flushColorPickerTimer() {
  await waitFakeTimer(150, 10)
  await nextTick()
}

function expectColorPickerClosed() {
  const picker = document.querySelector<HTMLElement>('.ant-color-picker')
  if (!picker) {
    expect(picker).toBeNull()
    return
  }
  expect(getComputedStyle(picker).display).toBe('none')
}

describe('color-picker', () => {
  mountTest(ColorPicker)
  rtlTest(ColorPicker)

  let originOffsetParentDescriptor: PropertyDescriptor | undefined

  beforeAll(() => {
    originOffsetParentDescriptor = Object.getOwnPropertyDescriptor(HTMLElement.prototype, 'offsetParent')
    Object.defineProperty(HTMLElement.prototype, 'offsetParent', {
      configurable: true,
      get: () => document.body,
    })
  })

  beforeEach(() => {
    vi.useFakeTimers()
  })

  afterEach(() => {
    vi.clearAllTimers()
    vi.useRealTimers()
    document.body.innerHTML = ''
  })

  afterAll(() => {
    if (originOffsetParentDescriptor) {
      Object.defineProperty(HTMLElement.prototype, 'offsetParent', originOffsetParentDescriptor)
    }
  })

  it('renders trigger correctly', () => {
    const wrapper = mount(ColorPicker)
    expect(wrapper.find('.ant-color-picker-trigger').exists()).toBe(true)
  })

  it('supports defaultValue color', () => {
    const wrapper = mount(ColorPicker, {
      props: { defaultValue: '#000000' },
    })
    const style = wrapper.find('.ant-color-picker-color-block-inner').attributes('style')
    expect(style).toContain('background: rgb(0, 0, 0)')
  })

  it('does not mutate preset items', () => {
    const preset = {
      label: 'Brand',
      colors: ['#1677ff'],
    }
    Object.freeze(preset)

    expect(() => mount(ColorPicker, {
      attachTo: document.body,
      props: {
        open: true,
        presets: [preset],
      },
    })).not.toThrow()
    expect(preset.colors).toEqual(['#1677ff'])
  })

  it('supports custom trigger slot', async () => {
    mount(ColorPicker, {
      attachTo: document.body,
      slots: {
        default: () => <span class="custom-trigger">open</span>,
      },
    })
    await flushColorPickerTimer()

    const customTrigger = document.querySelector<HTMLElement>('.custom-trigger')
    expect(customTrigger).toBeTruthy()
    customTrigger?.click()
    await flushColorPickerTimer()

    expect(document.querySelector('.ant-color-picker')).toBeTruthy()
  })

  it('supports controlled open state', async () => {
    const wrapper = mount(ColorPicker, {
      attachTo: document.body,
      props: {
        open: false,
      },
    })
    await flushColorPickerTimer()

    expectColorPickerClosed()

    await wrapper.setProps({ open: true })
    await flushColorPickerTimer()
    expect(document.querySelector('.ant-color-picker')).toBeTruthy()

    await wrapper.setProps({ open: false })
    await flushColorPickerTimer()
    expectColorPickerClosed()
  })

  it('does not open popup when disabled', async () => {
    const wrapper = mount(ColorPicker, {
      attachTo: document.body,
      props: { disabled: true },
    })
    expect(wrapper.find('.ant-color-picker-trigger-disabled').exists()).toBe(true)

    const clear = wrapper.find('.ant-color-picker-clear')
    expect(clear.classes()).toContain('ant-color-picker-clear-disabled')
    expect(clear.attributes('aria-disabled')).toBe('true')
    expect(clear.attributes('tabindex')).toBe('-1')

    await wrapper.find('.ant-color-picker-trigger').trigger('click')
    await flushColorPickerTimer()
    expect(document.querySelector('.ant-color-picker')).toBeFalsy()
  })

  it('does not report an open change when a controlled picker is disabled', async () => {
    const onOpenChange = vi.fn()
    const onUpdateOpen = vi.fn()
    const wrapper = mount(ColorPicker, {
      attachTo: document.body,
      props: {
        open: false,
        disabled: true,
        onOpenChange,
        'onUpdate:open': onUpdateOpen,
      },
    })

    await wrapper.find('.ant-color-picker-trigger').trigger('click')
    await flushColorPickerTimer()

    expect(onOpenChange).not.toHaveBeenCalled()
    expect(onUpdateOpen).not.toHaveBeenCalled()

    // Once enabled, the trigger reports again.
    await wrapper.setProps({ open: true, disabled: false })
    await wrapper.find('.ant-color-picker-trigger').trigger('click')
    await flushColorPickerTimer()
    expect(onOpenChange).toHaveBeenCalledWith(false)
  })

  it('still reports closing when a controlled picker is disabled', async () => {
    const onOpenChange = vi.fn()
    const onUpdateOpen = vi.fn()
    const wrapper = mount(ColorPicker, {
      attachTo: document.body,
      props: {
        open: true,
        disabled: true,
        onOpenChange,
        'onUpdate:open': onUpdateOpen,
      },
    })

    // Only opening is blocked, so the parent can still drop a stale `open`.
    await wrapper.find('.ant-color-picker-trigger').trigger('keydown', { keyCode: 27 })
    await flushColorPickerTimer()

    expect(onOpenChange.mock.calls).toEqual([[false]])
    expect(onUpdateOpen.mock.calls).toEqual([[false]])
  })

  it('updates clear disabled state when disabled changes', async () => {
    const wrapper = mount(ColorPicker, {
      attachTo: document.body,
    })

    const clear = () => wrapper.find('.ant-color-picker-clear')
    expect(clear().attributes('tabindex')).toBe('0')
    expect(clear().classes()).not.toContain('ant-color-picker-clear-disabled')

    await wrapper.setProps({ disabled: true })

    expect(clear().attributes('tabindex')).toBe('-1')
    expect(clear().classes()).toContain('ant-color-picker-clear-disabled')
  })

  it('supports allowClear and onClear', async () => {
    const onClear = vi.fn()
    const onChange = vi.fn()
    const onUpdateValue = vi.fn()
    mount(ColorPicker, {
      attachTo: document.body,
      props: {
        open: true,
        defaultValue: '#1677ff',
        allowClear: true,
        onClear,
        onChange,
        'onUpdate:value': onUpdateValue,
      },
    })
    await flushColorPickerTimer()

    const clearBtn = document.querySelector<HTMLElement>('.ant-color-picker-operation .ant-color-picker-clear')
    expect(clearBtn).toBeTruthy()
    clearBtn?.click()
    await flushColorPickerTimer()

    expect(onClear).toHaveBeenCalledTimes(1)
    expect(
      document.querySelector<HTMLInputElement>('.ant-color-picker-alpha-input input')?.value,
    ).toContain('0')

    expect(onChange).toHaveBeenCalledTimes(1)
    expect(onChange).toHaveBeenCalledWith(expect.anything(), 'rgba(22,119,255,0)')
    expect(onUpdateValue).toHaveBeenCalledTimes(1)
    expect(onUpdateValue.mock.calls[0]![0].toCssString()).toBe('rgba(22,119,255,0)')
  })

  it('should allowClear work with keyboard', async () => {
    const triggerClear = async (key: string) => {
      const onClear = vi.fn()
      const wrapper = mount(ColorPicker, {
        attachTo: document.body,
        props: {
          open: true,
          defaultValue: '#1677ff',
          allowClear: true,
          onClear,
        },
      })
      await flushColorPickerTimer()

      const clearBtn = document.querySelector<HTMLElement>('.ant-color-picker-operation .ant-color-picker-clear')
      expect(clearBtn?.getAttribute('role')).toBe('button')
      expect(clearBtn?.getAttribute('tabindex')).toBe('0')
      clearBtn?.dispatchEvent(new KeyboardEvent('keydown', { key, bubbles: true }))
      await flushColorPickerTimer()

      expect(onClear).toHaveBeenCalledTimes(1)
      wrapper.unmount()
    }
    await triggerClear('Enter')
    await triggerClear(' ')
  })

  it('switches format input by controlled format prop', async () => {
    const wrapper = mount(ColorPicker, {
      attachTo: document.body,
      props: {
        open: true,
        format: 'hex',
      },
    })
    await flushColorPickerTimer()
    expect(document.querySelector('.ant-color-picker-hex-input')).toBeTruthy()

    await wrapper.setProps({ format: 'hsb' })
    await nextTick()
    expect(document.querySelector('.ant-color-picker-hsb-input')).toBeTruthy()

    await wrapper.setProps({ format: 'rgb' })
    await nextTick()
    expect(document.querySelector('.ant-color-picker-rgb-input')).toBeTruthy()
  })

  it('supports showText as render function', () => {
    const wrapper = mount(ColorPicker, {
      props: {
        defaultValue: '#1677ff',
        showText: (ctx: any) => {
          return ctx.color?.toHexString?.() || ''
        },
      },
    })

    expect(wrapper.find('.ant-color-picker-trigger-text').text()).toBe('#1677ff')
  })

  it('passes { color: AggregationColor } to showText function', () => {
    const showText = vi.fn(({ color }: { color: AggregationColor }) => color.toHexString())
    const wrapper = mount(ColorPicker, {
      props: {
        defaultValue: '#1677ff',
        showText,
      },
    })

    expect(showText).toHaveBeenCalled()
    expect(showText.mock.calls[0]![0].color).toBeInstanceOf(AggregationColor)
    expect(wrapper.find('.ant-color-picker-trigger-text').text()).toBe('#1677ff')
  })

  it('passes { color: AggregationColor } to showText slot', () => {
    const wrapper = mount(ColorPicker, {
      props: {
        defaultValue: '#1677ff',
      },
      slots: {
        showText: ({ color }: { color: AggregationColor }) => `Custom (${color.toHexString()})`,
      },
    })

    expect(wrapper.find('.ant-color-picker-trigger-text').text()).toBe('Custom (#1677ff)')
  })

  it('shows transparent text for null defaultValue', () => {
    const wrapper = mount(ColorPicker, {
      props: {
        defaultValue: null,
        showText: true,
      },
    })

    expect(wrapper.find('.ant-color-picker-trigger-text').text()).toBe('Transparent')
  })

  it('updates showText when controlled format changes', async () => {
    const wrapper = mount(ColorPicker, {
      props: {
        defaultValue: '#1677ff',
        showText: true,
        format: 'hex',
      },
    })

    expect(wrapper.find('.ant-color-picker-trigger-text').text()).toBe('#1677FF')

    await wrapper.setProps({ format: 'rgb' })
    await nextTick()
    expect(wrapper.find('.ant-color-picker-trigger-text').text()).toBe('rgb(22,119,255)')

    await wrapper.setProps({ format: 'hsb' })
    await nextTick()
    expect(wrapper.find('.ant-color-picker-trigger-text').text()).toBe('hsb(215, 91%, 100%)')
  })

  it('fires formatChange and update:format when picking a format in the panel dropdown', async () => {
    const onFormatChange = vi.fn()
    const onUpdateFormat = vi.fn()
    mount(ColorPicker, {
      attachTo: document.body,
      props: {
        open: true,
        defaultValue: '#1677ff',
        showText: true,
        onFormatChange,
        'onUpdate:format': onUpdateFormat,
      },
    })
    await flushColorPickerTimer()

    const triggerText = () => document.querySelector('.ant-color-picker-trigger-text')?.textContent
    expect(triggerText()).toBe('#1677FF')

    document.querySelector('.ant-color-picker-format-select')?.dispatchEvent(
      new MouseEvent('mousedown', { bubbles: true }),
    )
    await flushColorPickerTimer()

    const rgbOption = Array.from(document.querySelectorAll<HTMLElement>('.ant-select-dropdown .ant-select-item-option'))
      .find(option => option.textContent === 'RGB')
    expect(rgbOption).toBeTruthy()
    rgbOption?.click()
    await flushColorPickerTimer()

    expect(onFormatChange).toHaveBeenCalledTimes(1)
    expect(onFormatChange).toHaveBeenCalledWith('rgb')
    expect(onUpdateFormat).toHaveBeenCalledTimes(1)
    expect(onUpdateFormat).toHaveBeenCalledWith('rgb')
    expect(triggerText()).toBe('rgb(22,119,255)')
  })

  it('supports size classes', () => {
    const lg = mount(ColorPicker, { props: { size: 'large' } })
    expect(lg.find('.ant-color-picker-lg').exists()).toBe(true)
    lg.unmount()

    const sm = mount(ColorPicker, { props: { size: 'small' } })
    expect(sm.find('.ant-color-picker-sm').exists()).toBe(true)
  })

  it('supports panelRender', async () => {
    mount(ColorPicker, {
      attachTo: document.body,
      props: {
        open: true,
        panelRender: ({ panel }) => <div class="custom-panel">{panel}</div>,
      },
    })
    await flushColorPickerTimer()

    expect(document.querySelector('.custom-panel')).toBeTruthy()
    expect(document.querySelector('.ant-color-picker-inner-content')).toBeTruthy()
  })

  it('keeps panel slider LTR under RTL direction', async () => {
    mount({
      render() {
        return (
          <ConfigProvider direction="rtl">
            <ColorPicker defaultValue="#1677ff" open />
          </ConfigProvider>
        )
      },
    }, { attachTo: document.body })
    await flushColorPickerTimer()

    const slider = document.querySelector<HTMLElement>('.ant-color-picker-slider')
    expect(slider).toBeTruthy()
    expect(slider?.classList.contains('ant-slider-rtl')).toBe(false)
  })

  it('supports panelRender with components API', async () => {
    mount(ColorPicker, {
      attachTo: document.body,
      props: {
        open: true,
        panelRender: ({ extra }) => (
          <div class="custom-panel-components">
            <extra.components.Picker />
            <extra.components.Presets />
          </div>
        ),
      },
    })
    await flushColorPickerTimer()

    expect(document.querySelector('.custom-panel-components')).toBeTruthy()
    expect(document.querySelector('.ant-color-picker-inner')).toBeTruthy()
    expect(document.querySelector('.ant-color-picker-inner-content')).toBeFalsy()
  })

  it('handles null value state and recovers alpha after valid hex input', async () => {
    mount(ColorPicker, {
      attachTo: document.body,
      props: {
        open: true,
        defaultValue: null,
      },
    })
    await flushColorPickerTimer()

    const alphaInput = document.querySelector<HTMLInputElement>('.ant-color-picker-alpha-input input')
    const hexInput = document.querySelector<HTMLInputElement>('.ant-color-picker-hex-input input')
    expect(alphaInput?.value).toContain('0')
    expect(hexInput?.value.toLowerCase()).toContain('000000')

    if (hexInput) {
      hexInput.value = '#273B57'
      hexInput.dispatchEvent(new Event('input', { bubbles: true }))
      hexInput.dispatchEvent(new Event('change', { bubbles: true }))
    }
    await flushColorPickerTimer()

    expect(document.querySelector<HTMLInputElement>('.ant-color-picker-alpha-input input')?.value).toContain(
      '100',
    )
  })

  it('supports disabledAlpha', async () => {
    mount(ColorPicker, {
      attachTo: document.body,
      props: {
        open: true,
        disabledAlpha: true,
      },
    })
    await flushColorPickerTimer()

    expect(document.querySelector('.ant-color-picker-slider-group-disabled-alpha')).toBeTruthy()
    expect(document.querySelector('.ant-color-picker-slider-alpha')).toBeFalsy()
    expect(document.querySelector('.ant-color-picker-alpha-input')).toBeFalsy()
  })

  it('supports required validation in Form', async () => {
    const formRef = shallowRef<FormInstance>()
    const Demo = {
      setup() {
        const model = reactive<{ color: string | null }>({ color: null })
        return () => (
          <Form ref={formRef} model={model}>
            <FormItem
              name="color"
              label="ColorPicker"
              rules={[{ required: true, message: 'color is required!' }]}
            >
              <ColorPicker />
            </FormItem>
          </Form>
        )
      },
    }

    mount(Demo, { attachTo: document.body })
    await flushColorPickerTimer()

    let errorInfo: any
    try {
      await formRef.value?.validateFields([['color']])
    }
    catch (err) {
      errorInfo = err
    }
    expect(errorInfo?.errorFields?.[0]?.name).toEqual(['color'])
    expect(document.querySelector('.ant-form-item-explain-error')?.textContent).toBe(
      'color is required!',
    )
  })
})
