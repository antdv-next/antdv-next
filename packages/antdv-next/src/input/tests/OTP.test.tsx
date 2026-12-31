import type { OTPRef } from '..'
import { describe, expect, it, vi } from 'vitest'
import { h, nextTick, ref } from 'vue'
import Input from '..'
import { resetWarned } from '../../_util/warning'
import ConfigProvider from '../../config-provider'
import rtlTest from '/@tests/shared/rtlTest'
import { mount } from '/@tests/utils'

const { OTP } = Input as any

function getText(wrapper: any) {
  return wrapper.findAll('input').map((input: any) => (input.element as HTMLInputElement).value).join('')
}

describe('otp', () => {
  rtlTest(() => h(OTP))

  it('should render correctly', () => {
    const wrapper = mount(OTP)
    expect(wrapper.find('.ant-otp').exists()).toBe(true)
  })

  it('should render default 6 inputs', () => {
    const wrapper = mount(OTP)
    const inputs = wrapper.findAll('.ant-otp-input')
    expect(inputs.length).toBe(6)
  })

  it('should support custom length', () => {
    const wrapper = mount(OTP, {
      props: {
        length: 4,
      },
    })
    const inputs = wrapper.findAll('.ant-otp-input')
    expect(inputs.length).toBe(4)
  })

  it('should support v-model:value', async () => {
    const value = ref('')
    const wrapper = mount(() => (
      <OTP v-model:value={value.value} length={4} />
    ))

    const inputs = wrapper.findAll('input')
    await inputs[0]!.setValue('1')
    await inputs[1]!.setValue('2')
    await inputs[2]!.setValue('3')
    await inputs[3]!.setValue('4')

    expect(value.value).toBe('1234')
  })

  it('should support defaultValue', () => {
    const wrapper = mount(OTP, {
      props: {
        defaultValue: '123456',
      },
    })
    const inputs = wrapper.findAll('input')
    expect(inputs[0]!.element.value).toBe('1')
    expect(inputs[1]!.element.value).toBe('2')
    expect(inputs[2]!.element.value).toBe('3')
  })

  it('should support disabled', () => {
    const wrapper = mount(OTP, {
      props: {
        disabled: true,
      },
    })
    const inputs = wrapper.findAll('input')
    inputs.forEach((input) => {
      expect(input.attributes('disabled')).toBeDefined()
    })
  })

  it('should support status prop', () => {
    const wrapper = mount(OTP, {
      props: {
        status: 'error',
      },
    })
    expect(wrapper.find('.ant-input-status-error').exists()).toBe(true)
  })

  it('should support size prop', () => {
    const wrapperLarge = mount(OTP, {
      props: { size: 'large' },
    })
    expect(wrapperLarge.find('.ant-otp-lg').exists()).toBe(true)

    const wrapperSmall = mount(OTP, {
      props: { size: 'small' },
    })
    expect(wrapperSmall.find('.ant-otp-sm').exists()).toBe(true)
  })

  it('should support variant prop', () => {
    const wrapperOutlined = mount(OTP, {
      props: { variant: 'outlined' },
    })
    expect(wrapperOutlined.find('.ant-input-outlined').exists()).toBe(true)

    const wrapperFilled = mount(OTP, {
      props: { variant: 'filled' },
    })
    expect(wrapperFilled.find('.ant-input-filled').exists()).toBe(true)
  })

  it('should support onChange event', async () => {
    const onChange = vi.fn()
    const wrapper = mount(OTP, {
      props: {
        length: 4,
        onChange,
      },
    })

    const inputs = wrapper.findAll('input')
    await inputs[0]!.setValue('1')
    await inputs[1]!.setValue('2')
    await inputs[2]!.setValue('3')
    await inputs[3]!.setValue('4')

    expect(onChange).toHaveBeenCalledWith('1234')
  })

  it('should support onInput event', async () => {
    const onInput = vi.fn()
    const wrapper = mount(OTP, {
      props: {
        length: 4,
        onInput,
      },
    })

    const inputs = wrapper.findAll('input')
    await inputs[0]!.setValue('1')

    expect(onInput).toHaveBeenCalled()
  })

  it('should support mask', () => {
    const wrapper = mount(OTP, {
      props: {
        mask: true,
        value: '123456',
      },
    })
    const inputs = wrapper.findAll('input')
    expect(inputs[0]!.attributes('type')).toBe('password')
  })

  it('should support autoComplete', () => {
    const wrapper = mount(OTP, {
      props: {
        autoComplete: 'one-time-code',
      },
    })
    const inputs = wrapper.findAll('input')
    expect(inputs).toHaveLength(6)
    inputs.forEach((input) => {
      expect(input.attributes('autocomplete')).toBe('one-time-code')
    })
  })

  it('should support custom mask character', () => {
    const wrapper = mount(OTP, {
      props: {
        mask: '*',
        value: '123456',
      },
    })
    expect(wrapper.find('.ant-otp-mask-icon').exists()).toBe(true)
  })

  it('should allow a single emoji as mask without warning', () => {
    resetWarned()
    const errSpy = vi.spyOn(console, 'error').mockImplementation(() => {})
    mount(OTP, {
      props: {
        mask: '🔒',
        value: '123456',
      },
    })
    expect(errSpy).not.toHaveBeenCalledWith(
      'Warning: [antd: InputOTP] `mask` prop should be a single character.',
    )
    errSpy.mockRestore()
  })

  it('should warn when mask has multiple graphemes', () => {
    resetWarned()
    const errSpy = vi.spyOn(console, 'error').mockImplementation(() => {})
    mount(OTP, {
      props: {
        mask: 'ab',
      },
    })
    expect(errSpy).toHaveBeenCalledWith(
      'Warning: [antd: InputOTP] `mask` prop should be a single character.',
    )
    errSpy.mockRestore()
  })

  it('should warn when mask has multiple emoji graphemes', () => {
    resetWarned()
    const errSpy = vi.spyOn(console, 'error').mockImplementation(() => {})
    mount(OTP, {
      props: {
        mask: '🔒🔒',
      },
    })
    expect(errSpy).toHaveBeenCalledWith(
      'Warning: [antd: InputOTP] `mask` prop should be a single character.',
    )
    errSpy.mockRestore()
  })

  it('should mount with string mask when Intl.Segmenter is unavailable', () => {
    const intlObj = Intl as unknown as { Segmenter?: unknown }
    const originalSegmenter = intlObj.Segmenter
    // Simulate older browsers (e.g. Firefox < 125) without Intl.Segmenter
    delete intlObj.Segmenter

    try {
      resetWarned()
      const errSpy = vi.spyOn(console, 'error').mockImplementation(() => {})
      const wrapper = mount(OTP, {
        props: {
          mask: '*',
          value: '123456',
        },
      })
      expect(wrapper.find('.ant-otp').exists()).toBe(true)
      expect(wrapper.find('.ant-otp-mask-icon').exists()).toBe(true)
      expect(errSpy).not.toHaveBeenCalledWith(
        'Warning: [antd: InputOTP] `mask` prop should be a single character.',
      )
      errSpy.mockRestore()
    }
    finally {
      if (originalSegmenter !== undefined)
        intlObj.Segmenter = originalSegmenter
    }
  })

  it('should support separator', () => {
    const wrapper = mount(OTP, {
      props: {
        separator: '-',
        length: 4,
      },
    })
    const separators = wrapper.findAll('.ant-otp-separator')
    expect(separators.length).toBe(3)
    expect(separators[0]!.text()).toBe('-')
  })

  it('should support separator as function', () => {
    const wrapper = mount(OTP, {
      props: {
        separator: (index: number) => (index === 1 ? '-' : ''),
        length: 4,
      },
    })
    const separators = wrapper.findAll('.ant-otp-separator')
    expect(separators.length).toBe(1)
  })

  it('renders separator when separator returns numeric zero', () => {
    const wrapper = mount(OTP, {
      props: {
        separator: (index: number) => index,
        length: 4,
      },
    })
    const separators = wrapper.findAll('.ant-otp-separator')
    expect(separators.length).toBe(3)
    expect(separators.map(separator => separator.text())).toEqual(['0', '1', '2'])
  })

  it('renders separator when separator is numeric zero', () => {
    const wrapper = mount(OTP, {
      props: {
        separator: 0,
        length: 4,
      },
    })
    const separators = wrapper.findAll('.ant-otp-separator')
    expect(separators.length).toBe(3)
    separators.forEach((separator) => {
      expect(separator.text()).toBe('0')
    })
  })

  it('should support formatter', async () => {
    const formatter = (value: string) => value.toUpperCase()
    const value = ref('')
    const wrapper = mount(() => (
      <OTP v-model:value={value.value} formatter={formatter} length={4} />
    ))

    const inputs = wrapper.findAll('input')
    await inputs[0]!.setValue('a')

    expect(value.value).toBe('A')
  })

  it('should auto focus next input', async () => {
    const wrapper = mount(OTP, {
      props: {
        length: 4,
      },
      attachTo: document.body,
    })

    const inputs = wrapper.findAll('input')
    inputs[0]!.element.focus()
    await inputs[0]!.setValue('1')
    await nextTick()

    // The focus should move to the next input
    expect(document.activeElement).toBe(inputs[1]!.element)
    wrapper.unmount()
  })

  it('should support autoFocus', () => {
    const wrapper = mount(OTP, {
      props: {
        autoFocus: true,
      },
    })

    const inputs = wrapper.findAll('input')
    expect(inputs[0]!.attributes('autofocus')).toBe('true')
  })

  it('should forward focus event to user onFocus', async () => {
    const onFocus = vi.fn()
    const wrapper = mount(OTP, {
      props: {
        length: 4,
        onFocus,
      },
      attachTo: document.body,
    })

    const inputs = wrapper.findAll('input')
    inputs[0]!.element.focus()
    await nextTick()

    expect(onFocus).toHaveBeenCalledTimes(1)
    expect(onFocus.mock.calls[0]![0].target).toBe(inputs[0]!.element)
    wrapper.unmount()
  })

  it('should move focus to the first empty cell on focus', async () => {
    const wrapper = mount(OTP, {
      props: {
        length: 4,
      },
      attachTo: document.body,
    })

    const inputs = wrapper.findAll('input')
    await inputs[0]!.setValue('a')
    inputs[2]!.element.focus()
    await nextTick()

    expect(document.activeElement).toBe(inputs[1]!.element)
    wrapper.unmount()
  })

  it.each(['123 456', '123-456', '1 2 3 4 5 6'])(
    'should format pasted text before limiting its length: %s',
    async (text) => {
      const onChange = vi.fn()
      const onInput = vi.fn()
      const wrapper = mount(OTP, {
        props: {
          formatter: (value: string) => value.replace(/\D/g, ''),
          onChange,
          onInput,
        },
        attachTo: document.body,
      })

      const inputs = wrapper.findAll('input')
      await inputs[0]!.setValue(text)
      await nextTick()

      expect(getText(wrapper)).toBe('123456')
      expect(onInput).toHaveBeenCalledTimes(1)
      expect(onInput).toHaveBeenCalledWith(['1', '2', '3', '4', '5', '6'])
      expect(onChange).toHaveBeenCalledTimes(1)
      expect(onChange).toHaveBeenCalledWith('123456')
      expect(document.activeElement).toBe(inputs[5]!.element)
      wrapper.unmount()
    },
  )

  it('should preserve preceding cells when pasting filtered text into a middle cell', async () => {
    const onChange = vi.fn()
    const wrapper = mount(OTP, {
      props: {
        defaultValue: '12',
        formatter: (value: string) => value.replace(/\D/g, ''),
        onChange,
      },
      attachTo: document.body,
    })

    const inputs = wrapper.findAll('input')
    ;(inputs[2]!.element as HTMLInputElement).focus()
    await inputs[2]!.setValue('3-456')
    await nextTick()

    expect(getText(wrapper)).toBe('123456')
    expect(onChange).toHaveBeenCalledTimes(1)
    expect(onChange).toHaveBeenCalledWith('123456')
    expect(document.activeElement).toBe(inputs[5]!.element)
    wrapper.unmount()
  })

  it.each(['123456789', '123 456 789'])(
    'should limit formatted pasted text to the OTP length: %s',
    async (text) => {
      const onChange = vi.fn()
      const onInput = vi.fn()
      const wrapper = mount(OTP, {
        props: {
          length: 4,
          formatter: (value: string) => value.replace(/\D/g, ''),
          onChange,
          onInput,
        },
      })

      await wrapper.find('input').setValue(text)
      await nextTick()

      expect(getText(wrapper)).toBe('1234')
      expect(onInput).toHaveBeenCalledWith(['1', '2', '3', '4'])
      expect(onChange).toHaveBeenCalledWith('1234')
    },
  )

  it('should keep focus on the next cell after paste', async () => {
    const wrapper = mount(OTP, {
      props: {
        length: 6,
      },
      attachTo: document.body,
    })

    const inputs = wrapper.findAll('input')
    await inputs[0]!.setValue('123')
    await nextTick()

    expect(document.activeElement).toBe(inputs[3]!.element)
    wrapper.unmount()
  })

  it('should render separator when it is the number 0', () => {
    const wrapper = mount(OTP, {
      props: { separator: 0 },
    })
    expect(wrapper.find('.ant-otp-separator').text()).toBe('0')
  })
})

// https://github.com/ant-design/ant-design/pull/59722
describe('otp a11y', () => {
  const getLabels = (wrapper: any) =>
    wrapper.findAll('input').map((input: any) => input.attributes('aria-label'))

  it('should name each cell from the locale', () => {
    const wrapper = mount(() => <OTP length={4} />)
    expect(getLabels(wrapper)).toEqual([
      'Character 1 of 4',
      'Character 2 of 4',
      'Character 3 of 4',
      'Character 4 of 4',
    ])

    const frWrapper = mount(() => (

      <ConfigProvider locale={{ locale: 'fr', Input: { otpCell: 'Chiffre ${index} sur ${total}' } }}>
        <OTP length={2} />
      </ConfigProvider>
    ))
    expect(getLabels(frWrapper)).toEqual(['Chiffre 1 sur 2', 'Chiffre 2 sur 2'])
  })

  it('should set aria-invalid on the cells, not on the group', async () => {
    const status = ref<'error' | undefined>()
    const ariaInvalid = ref<boolean | undefined>(true)
    const wrapper = mount(() => <OTP aria-invalid={ariaInvalid.value} status={status.value} />)
    const group = wrapper.find('[role="group"]')
    expect(group.attributes('aria-invalid')).toBeUndefined()
    wrapper.findAll('input').forEach((input) => {
      expect(input.attributes('aria-invalid')).toBe('true')
    })

    ariaInvalid.value = undefined
    status.value = 'error'
    await nextTick()
    wrapper.findAll('input').forEach((input) => {
      expect(input.attributes('aria-invalid')).toBe('true')
    })

    status.value = undefined
    await nextTick()
    wrapper.findAll('input').forEach((input) => {
      expect(input.attributes('aria-invalid')).toBeUndefined()
    })
  })

  describe('IME composition', () => {
    async function compositionEnd(input: any, value: string) {
      ;(input.element as HTMLInputElement).value = value
      await input.trigger('compositionend')
    }

    it('should ignore IME composition text before commit', async () => {
      const onInput = vi.fn()
      const wrapper = mount(OTP, { props: { length: 4, onInput } })
      const input = wrapper.find('input')

      await input.trigger('compositionstart')
      await input.setValue('ni')
      expect(onInput).not.toHaveBeenCalled()

      await compositionEnd(input, '你')
      await nextTick()

      expect(getText(wrapper)).toBe('你')
      expect(onInput).toHaveBeenCalledTimes(1)
      expect(onInput).toHaveBeenCalledWith(['你'])
    })

    it('should not commit twice when input fires right after compositionend', async () => {
      const onInput = vi.fn()
      const wrapper = mount(OTP, { props: { length: 4, onInput } })
      const input = wrapper.find('input')

      await input.trigger('compositionstart')
      await compositionEnd(input, '你')
      await input.setValue('你')
      await nextTick()

      expect(getText(wrapper)).toBe('你')
      expect(onInput).toHaveBeenCalledTimes(1)
      expect(onInput).toHaveBeenCalledWith(['你'])
    })

    it('should still trigger input after composition dedupe', async () => {
      const onInput = vi.fn()
      const wrapper = mount(OTP, { props: { length: 4, onInput } })
      const input = wrapper.find('input')

      await input.trigger('compositionstart')
      await compositionEnd(input, '你')
      await input.setValue('a')
      await nextTick()

      expect(getText(wrapper)).toBe('a')
      expect(onInput).toHaveBeenCalledTimes(2)
      expect(onInput).toHaveBeenLastCalledWith(['a'])
    })

    it('should fill multiple cells when composition commits multiple characters', async () => {
      const onInput = vi.fn()
      const onChange = vi.fn()
      const wrapper = mount(OTP, { props: { length: 2, onChange, onInput } })
      const input = wrapper.find('input')

      await input.trigger('compositionstart')
      await input.setValue('nihao')
      await compositionEnd(input, '你好')
      await nextTick()

      expect(getText(wrapper)).toBe('你好')
      expect(onInput).toHaveBeenCalledTimes(1)
      expect(onInput).toHaveBeenCalledWith(['你', '好'])
      expect(onChange).toHaveBeenCalledTimes(1)
      expect(onChange).toHaveBeenCalledWith('你好')
    })

    it('should not trigger callback when composition is cancelled without change', async () => {
      const onInput = vi.fn()
      const wrapper = mount(OTP, { props: { length: 4, onInput } })
      const input = wrapper.find('input')

      await input.trigger('compositionstart')
      await compositionEnd(input, '')
      await input.setValue('')
      await nextTick()

      expect(getText(wrapper)).toBe('')
      expect(onInput).not.toHaveBeenCalled()
    })
  })

  it('should support OTP nativeElement ref', async () => {
    const otpRef = ref<OTPRef>()
    const wrapper = mount(() => (
      <OTP ref={otpRef} />
    ))
    await nextTick()

    expect(otpRef.value?.nativeElement).toBeInstanceOf(HTMLDivElement)
    expect(otpRef.value!.nativeElement).toBe(wrapper.find('.ant-otp').element)
    wrapper.unmount()
  })

  it('should support OTP focus ref to focus first input', async () => {
    const otpRef = ref<OTPRef>()
    const wrapper = mount(() => (
      <OTP ref={otpRef} length={4} />
    ), { attachTo: document.body })
    await nextTick()

    const inputs = wrapper.findAll('input')
    otpRef.value!.focus()
    await nextTick()
    expect(document.activeElement).toBe(inputs[0]!.element)
    wrapper.unmount()
  })

  it('should support OTP blur ref to blur all inputs', async () => {
    const otpRef = ref<OTPRef>()
    const wrapper = mount(() => (
      <OTP ref={otpRef} length={4} />
    ), { attachTo: document.body })
    await nextTick()

    const inputs = wrapper.findAll('input')
    otpRef.value!.focus()
    await nextTick()
    expect(document.activeElement).toBe(inputs[0]!.element)

    otpRef.value!.blur()
    await nextTick()
    expect(document.activeElement).not.toBe(inputs[0]!.element)
    wrapper.unmount()
  })
})
