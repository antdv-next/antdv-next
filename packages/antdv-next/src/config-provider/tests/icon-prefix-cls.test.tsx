import { describe, expect, it } from 'vitest'
import { defineComponent, nextTick, ref } from 'vue'
import ConfigProvider from '..'
import { useConfig } from '../context'
import { mount } from '/@tests/utils'

const IconPrefixProbe = defineComponent<{ name: string }>(
  (props) => {
    const config = useConfig()

    return () => <span data-probe={props.name}>{config.value.iconPrefixCls}</span>
  },
  {
    props: ['name'],
  },
)

describe('config-provider iconPrefixCls context', () => {
  it('should expose iconPrefixCls through the config context', () => {
    const wrapper = mount({
      render() {
        return (
          <ConfigProvider iconPrefixCls="cpicon">
            <IconPrefixProbe name="direct" />
          </ConfigProvider>
        )
      },
    })

    expect(wrapper.find('[data-probe="direct"]').text()).toBe('cpicon')

    wrapper.unmount()
  })

  it('should inherit iconPrefixCls from the parent ConfigProvider', () => {
    const wrapper = mount({
      render() {
        return (
          <ConfigProvider iconPrefixCls="cpicon">
            <ConfigProvider>
              <IconPrefixProbe name="inherited" />
            </ConfigProvider>
            <ConfigProvider iconPrefixCls="innericon">
              <IconPrefixProbe name="overridden" />
            </ConfigProvider>
          </ConfigProvider>
        )
      },
    })

    expect(wrapper.find('[data-probe="inherited"]').text()).toBe('cpicon')
    expect(wrapper.find('[data-probe="overridden"]').text()).toBe('innericon')

    wrapper.unmount()
  })

  it('should fall back to the default iconPrefixCls', () => {
    const wrapper = mount({
      render() {
        return (
          <>
            <IconPrefixProbe name="bare" />
            <ConfigProvider>
              <IconPrefixProbe name="provider" />
            </ConfigProvider>
          </>
        )
      },
    })

    expect(wrapper.find('[data-probe="bare"]').text()).toBe('anticon')
    expect(wrapper.find('[data-probe="provider"]').text()).toBe('anticon')

    wrapper.unmount()
  })

  it('should react to iconPrefixCls changes', async () => {
    const iconPrefixCls = ref<string | undefined>('cpicon')
    const wrapper = mount({
      render() {
        return (
          <ConfigProvider iconPrefixCls={iconPrefixCls.value}>
            <ConfigProvider>
              <IconPrefixProbe name="reactive" />
            </ConfigProvider>
          </ConfigProvider>
        )
      },
    })

    expect(wrapper.find('[data-probe="reactive"]').text()).toBe('cpicon')

    iconPrefixCls.value = 'nexticon'
    await nextTick()
    expect(wrapper.find('[data-probe="reactive"]').text()).toBe('nexticon')

    iconPrefixCls.value = undefined
    await nextTick()
    expect(wrapper.find('[data-probe="reactive"]').text()).toBe('anticon')

    wrapper.unmount()
  })
})
