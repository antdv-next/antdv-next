import { describe, expect, it } from 'vitest'
import { genCssVar } from '../../theme/util/genStyleUtils'
import genStatusStyle from '../style/status'

const mockToken = {
  componentCls: '.ant-steps',
  antCls: '.ant',
  colorTextDisabled: 'disabled',
  colorTextLightSolid: 'light',
  colorPrimary: 'primary',
  colorTextLabel: 'label',
  colorError: 'error',
  colorErrorHover: 'errorHover',
  colorErrorBgFilledHover: 'errorBgFilledHover',
  colorFillTertiary: 'fillTertiary',
  colorErrorBg: 'errorBg',
  colorPrimaryBgHover: 'primaryBgHover',
  colorPrimaryBg: 'primaryBg',
  colorText: 'text',
  colorTextDescription: 'description',
  colorBgContainer: 'bgContainer',
  colorPrimaryHover: 'primaryHover',
  lineType: 'solid',
} as any

const [varName, varRef] = genCssVar('.ant', 'cmp-steps')

function getBlocks() {
  const style = genStatusStyle(mockToken) as Record<string, any>
  return style['.ant-steps'] as Record<string, any>[]
}

// https://github.com/ant-design/ant-design/pull/60183
describe('steps status style', () => {
  it('keeps custom dot icons transparent through css variables in the filled variant', () => {
    const filled = getBlocks().find(block => block['&.ant-steps-filled'])!['&.ant-steps-filled']

    expect(filled['.ant-steps-item-custom']).toEqual({
      [varName('item-icon-dot-color')]: varRef('item-icon-custom-color'),
      [varName('item-icon-dot-bg-color')]: 'transparent',
    })
  })

  it('does not hide the border of custom dot icons', () => {
    const dot = getBlocks().find(block => block['&.ant-steps-dot'])!['&.ant-steps-dot']

    expect(dot['.ant-steps-item-icon']).not.toHaveProperty('&.ant-steps-item-icon-dot-custom')
  })
})
