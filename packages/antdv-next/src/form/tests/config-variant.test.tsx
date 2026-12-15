import { describe, expect, it } from 'vitest'
import Form from '..'
import ConfigProvider from '../../config-provider'
import Input from '../../input'
import { mount } from '/@tests/utils'

// https://github.com/ant-design/ant-design/pull/59442
describe('form variant via ConfigProvider', () => {
  it('applies variant from ConfigProvider.form to fields', () => {
    const wrapper = mount(() => (
      <ConfigProvider form={{ variant: 'filled' }}>
        <Form classes={({ props }: any) => ({ root: `form-${props.variant}` })}>
          <Input />
        </Form>
      </ConfigProvider>
    ))

    expect(wrapper.find('.ant-input').classes()).toContain('ant-input-filled')
    expect(wrapper.find('.ant-form').classes()).toContain('form-filled')
  })

  it('component-level variant wins over ConfigProvider', () => {
    const wrapper = mount(() => (
      <ConfigProvider form={{ variant: 'filled' }}>
        <Form variant="borderless">
          <Input />
        </Form>
      </ConfigProvider>
    ))

    expect(wrapper.find('.ant-input').classes()).toContain('ant-input-borderless')
  })
})
