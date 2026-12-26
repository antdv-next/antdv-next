import { describe, expect, it } from 'vitest'
import Input from '..'
import ConfigProvider from '../../config-provider'
import { SpaceCompact } from '../../space'
import { mount } from '/@tests/utils'

const { TextArea, Search, OTP } = Input as any

// https://github.com/ant-design/ant-design/pull/60239
describe('input semantic inherited props', () => {
  const semanticProps = {
    classes: ({ props }: any) => ({ root: `semantic-${props.size}-${props.disabled}` }),
    styles: ({ props }: any) => ({ root: { '--semantic': `${props.size}-${props.disabled}` } }),
  }

  const expectEffectiveProps = (wrapper: any, size: 'small' | 'large', disabled: boolean) => {
    const root = wrapper.element.parentElement!.querySelector(`.semantic-${size}-${disabled}`) as HTMLElement
    expect(root).toBeTruthy()
    expect(root.style.getPropertyValue('--semantic')).toBe(`${size}-${disabled}`)

    const controls = wrapper.findAll('input, textarea')
    expect(controls.length).toBeGreaterThan(0)
    controls.forEach((control: any) => {
      expect(control.element.disabled).toBe(disabled)
    })
    expect(wrapper.find('.ant-input-sm').exists()).toBe(size === 'small')
    expect(wrapper.find('.ant-input-lg').exists()).toBe(size === 'large')
  }

  it.each([
    ['TextArea', TextArea],
    ['Search', Search],
    ['OTP', OTP],
  ])('%s inherits size and disabled from ConfigProvider unless they are set explicitly', async (_, Component) => {
    const wrapper = mount({
      props: ['explicit'],
      setup: (props: any) => () => (
        <div>
          <ConfigProvider componentSize="large" componentDisabled>
            <Component {...semanticProps} {...props.explicit} />
          </ConfigProvider>
        </div>
      ),
    } as any)
    expectEffectiveProps(wrapper, 'large', true)

    await wrapper.setProps({ explicit: { size: 'small', disabled: false } } as any)
    expectEffectiveProps(wrapper, 'small', false)
  })

  it.each([
    ['TextArea', TextArea],
    ['Search', Search],
  ])('%s size of Space.Compact overrides ConfigProvider', (_, Component) => {
    const wrapper = mount(() => (
      <div>
        <ConfigProvider componentSize="large" componentDisabled>
          <SpaceCompact size="small">
            <Component {...semanticProps} />
          </SpaceCompact>
        </ConfigProvider>
      </div>
    ))
    expectEffectiveProps(wrapper, 'small', true)
  })
})
