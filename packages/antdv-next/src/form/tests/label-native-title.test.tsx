import { describe, expect, it } from 'vitest'
import Form, { FormItem } from '..'
import { mount } from '/@tests/utils'

describe('form item label native title', () => {
  // https://github.com/ant-design/ant-design/pull/60521
  it('should not inherit native title from label on the help icon', () => {
    const wrapper = mount(() => (
      <Form>
        <FormItem label="light" tooltip="Bamboo"><input /></FormItem>
      </Form>
    ))

    expect(wrapper.find('label').attributes('title')).toBe('light')
    const icon = wrapper.find('.anticon-question-circle svg').element
    expect(icon.closest('[title]')?.getAttribute('title')).toBe('')
  })

  it('should not inherit native title from label on the optional mark', () => {
    const wrapper = mount(() => (
      <Form requiredMark="optional">
        <FormItem label="light"><input /></FormItem>
      </Form>
    ))

    expect(wrapper.find('label').attributes('title')).toBe('light')
    const mark = wrapper.find('.ant-form-item-optional').element
    expect(mark.closest('[title]')?.getAttribute('title')).toBe('')
  })
})
