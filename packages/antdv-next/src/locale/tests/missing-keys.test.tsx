import type { Locale } from '..'
import { describe, expect, it } from 'vitest'
import ConfigProvider from '../../config-provider'
import Input from '../../input'
import azAZ from '../az_AZ'
import jaJP from '../ja_JP'
import ruRU from '../ru_RU'
import trTR from '../tr_TR'
import uzUZ from '../uz_UZ'
import { mount } from '/@tests/utils'

// https://github.com/ant-design/ant-design/pull/60059
// These locales were missing `global.clear` and/or `Input.otpCell`, so the
// allowClear button and Input.OTP cells fell back to the English labels.
const modules = import.meta.glob<{ default: Locale }>('../*_*.ts', { eager: true })
const getLocale = (name: string) => modules[`../${name}.ts`]!.default

const locales = [
  'ar_EG',
  'az_AZ',
  'bg_BG',
  'by_BY',
  'ca_ES',
  'da_DK',
  'el_GR',
  'en_GB',
  'es_ES',
  'fa_IR',
  'fi_FI',
  'fr_BE',
  'fr_CA',
  'gl_ES',
  'he_IL',
  'hi_IN',
  'hr_HR',
  'hu_HU',
  'ja_JP',
  'lt_LT',
  'lv_LV',
  'mk_MK',
  'ms_MY',
  'nb_NO',
  'nl_BE',
  'nl_NL',
  'pl_PL',
  'pt_PT',
  'ro_RO',
  'ru_RU',
  'sk_SK',
  'sl_SI',
  'sq_AL',
  'sr_RS',
  'sv_SE',
  'th_TH',
  'tr_TR',
  'uk_UA',
  'uz_UZ',
  'vi_VN',
  'zh_HK',
  'zh_TW',
]

describe('locale missing keys regression', () => {
  it.each(locales)('%s exports its own global.clear and Input.otpCell', (name) => {
    const locale = getLocale(name)
    expect(Object.prototype.hasOwnProperty.call(locale.global ?? {}, 'clear')).toBe(true)

    expect(Object.prototype.hasOwnProperty.call(locale.Input ?? {}, 'otpCell')).toBe(true)
    expect(locale.Input!.otpCell).toMatch(/\$\{index\}/)
    expect(locale.Input!.otpCell).toMatch(/\$\{total\}/)
  })

  it('ru_RU OTP cell aria-label should be localized', () => {
    const wrapper = mount(() => (
      <ConfigProvider locale={ruRU}>
        <Input.OTP length={6} />
      </ConfigProvider>
    ))
    expect(wrapper.find('input').attributes('aria-label')).toBe('Символ 1 из 6')
  })

  it('tr_TR OTP cell aria-label should be localized', () => {
    const wrapper = mount(() => (
      <ConfigProvider locale={trTR}>
        <Input.OTP length={6} />
      </ConfigProvider>
    ))
    expect(wrapper.find('input').attributes('aria-label')).toBe('Karakter 1 / 6')
  })

  it('az_AZ clear button and OTP cell aria-label should be localized', () => {
    const wrapper = mount(() => (
      <ConfigProvider locale={azAZ}>
        <Input allowClear defaultValue="a" />
        <Input.OTP length={6} />
      </ConfigProvider>
    ))
    expect(wrapper.find('.ant-input-clear-icon').attributes('aria-label')).toBe('Təmizlə')
    expect(wrapper.find('.ant-otp input').attributes('aria-label')).toBe('Simvol 1 / 6')
  })

  // https://github.com/ant-design/ant-design/pull/60525
  it('uz_UZ clear button and OTP cell aria-label should be localized', () => {
    const wrapper = mount(() => (
      <ConfigProvider locale={uzUZ}>
        <Input allowClear defaultValue="a" />
        <Input.OTP length={6} />
      </ConfigProvider>
    ))
    expect(wrapper.find('.ant-input-clear-icon').attributes('aria-label')).toBe('Tozalash')
    expect(wrapper.find('.ant-otp input').attributes('aria-label')).toBe('Belgi 1 / 6')
  })

  it('ja_JP clear button aria-label should be localized', () => {
    const wrapper = mount(() => (
      <ConfigProvider locale={jaJP}>
        <Input allowClear defaultValue="a" />
      </ConfigProvider>
    ))
    expect(wrapper.find('.ant-input-clear-icon').attributes('aria-label')).toBe('クリア')
  })
})
