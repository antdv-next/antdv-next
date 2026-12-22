import { afterEach, describe, expect, it, vi } from 'vitest'
import { computed, createSSRApp, defineComponent, nextTick, reactive, ref, shallowRef } from 'vue'
import { renderToString } from 'vue/server-renderer'
import ConfigProvider from '..'
import Button from '../../button'
import useButtonStyle from '../../button/style'
import Card from '../../card'
import Empty from '../../empty'
import Input from '../../input'
import Select from '../../select'
import Table from '../../table'
import theme from '../../theme'
import { useConfigProvider } from '../context'
import { mount } from '/@tests/utils'

const Leaf = defineComponent(() => () => (
  <>
    <Button>Button</Button>
    <Input />
    <Select options={[{ value: 1, label: 'One' }]} value={1} />
    <Card title="Card">Card</Card>
    <Table columns={[{ dataIndex: 'name', title: 'Name' }]} dataSource={[{ key: 1, name: 'Jack' }]} pagination={false} />
  </>
))

function mountWithUpdates(props: Record<string, any>) {
  const updates: Record<string, number> = {}
  const wrapper = mount(defineComponent(() => () => (
    <ConfigProvider {...props}><Leaf /></ConfigProvider>
  )), {
    global: {
      mixins: [{
        updated(this: any) {
          const name = this.$options.name
          updates[name] = (updates[name] ?? 0) + 1
        },
      }],
    },
  })
  return { updates, wrapper }
}

describe('ConfigProvider field subscription', () => {
  afterEach(() => {
    document.body.innerHTML = ''
  })

  it('does not re-render components when only the theme changes', async () => {
    const props = reactive<any>({ theme: { algorithm: theme.defaultAlgorithm } })
    const { updates, wrapper } = mountWithUpdates(props)
    const cssText = () => Array.from(document.head.querySelectorAll('style')).map(node => node.innerHTML).join('')
    expect(cssText()).not.toContain('color-bg-container:#141414')

    props.theme = { algorithm: theme.darkAlgorithm }
    await nextTick()

    expect(cssText()).toContain('color-bg-container:#141414')
    expect(wrapper.find('button').exists()).toBe(true)
    for (const name of ['AButton', 'AInput', 'ACard', 'AInternalTable', 'TableBodyRow']) {
      expect(updates[name], name).toBeUndefined()
    }
  })

  it('re-renders only the components whose config changes', async () => {
    const props = reactive<any>({ button: { class: 'foo' } })
    const { updates, wrapper } = mountWithUpdates(props)
    expect(wrapper.find('button').classes()).toContain('foo')

    props.button = { class: 'bar' }
    await nextTick()

    expect(wrapper.find('button').classes()).toContain('bar')
    expect(updates.AButton).toBe(1)
    expect(updates.AInput).toBeUndefined()
    expect(updates.ACard).toBeUndefined()
  })

  it('applies every changed field', async () => {
    const props = reactive<any>({})
    const { wrapper } = mountWithUpdates(props)

    props.direction = 'rtl'
    await nextTick()
    expect(wrapper.find('.ant-input-rtl').exists()).toBe(true)
    expect(wrapper.find('.ant-btn-rtl').exists()).toBe(true)

    props.variant = 'filled'
    await nextTick()
    expect(wrapper.find('.ant-input-filled').exists()).toBe(true)

    props.input = { variant: 'underlined' }
    await nextTick()
    expect(wrapper.find('.ant-input-underlined').exists()).toBe(true)

    props.prefixCls = 'foo'
    await nextTick()
    expect(wrapper.find('.foo-btn').exists()).toBe(true)
    expect(wrapper.find('.foo-input').exists()).toBe(true)
    expect(wrapper.find('.foo-card').exists()).toBe(true)
  })

  it('applies in-place changes of a reactive component config', async () => {
    const button = reactive<any>({ class: 'foo', styles: { root: { color: 'red' } } })
    const { wrapper } = mountWithUpdates({ button })

    button.class = 'bar'
    button.styles.root.color = 'blue'
    await nextTick()

    expect(wrapper.find('button').classes()).toContain('bar')
    expect(wrapper.find('button').element.style.color).toBe('blue')
  })

  it('resolves fields through nested providers', async () => {
    const outer = reactive<any>({ button: { class: 'outer' }, direction: 'ltr' })
    const inner = reactive<any>({})
    const wrapper = mount(() => (
      <ConfigProvider {...outer}>
        <ConfigProvider {...inner}>
          <Leaf />
        </ConfigProvider>
      </ConfigProvider>
    ))
    expect(wrapper.find('button').classes()).toContain('outer')

    outer.button = { class: 'changed' }
    outer.direction = 'rtl'
    await nextTick()
    expect(wrapper.find('button').classes()).toEqual(expect.arrayContaining(['changed', 'ant-btn-rtl']))

    inner.button = { class: 'inner' }
    await nextTick()
    expect(wrapper.find('button').classes()).toContain('inner')
    expect(wrapper.find('button').classes()).not.toContain('changed')
  })

  it('updates `renderEmpty` and `useComponentConfig` consumers', async () => {
    const props = reactive<any>({ empty: { class: 'foo' }, renderEmpty: () => 'first' })
    const wrapper = mount(() => (
      <ConfigProvider {...props}>
        <Empty />
        <Table columns={[{ dataIndex: 'name', title: 'Name' }]} dataSource={[]} />
      </ConfigProvider>
    ))
    expect(wrapper.find('.ant-empty').classes()).toContain('foo')
    expect(wrapper.text()).toContain('first')

    props.empty = { class: 'bar' }
    props.renderEmpty = () => 'second'
    await nextTick()

    expect(wrapper.find('.ant-empty').classes()).toContain('bar')
    expect(wrapper.text()).toContain('second')
  })

  it('does not derive the style prefix again when another field changes', async () => {
    const getPrefixCls = vi.fn((suffixCls?: string) => suffixCls ? `foo-${suffixCls}` : 'foo')
    const direction = ref<'ltr' | 'rtl'>('ltr')
    const Probe = defineComponent(() => {
      const [hashId] = useButtonStyle(computed(() => 'foo-btn'))
      return () => <i class={hashId.value} />
    })
    mount(defineComponent(() => {
      useConfigProvider(computed(() => ({ getPrefixCls, iconPrefixCls: 'fooicon', direction: direction.value })))
      return () => <Probe />
    }))
    getPrefixCls.mockClear()

    direction.value = 'rtl'
    await nextTick()

    expect(getPrefixCls).not.toHaveBeenCalled()
  })

  it('keeps requests isolated on the server', async () => {
    const render = (cls: string) => renderToString(createSSRApp({
      setup: () => {
        const button = shallowRef({ class: cls })
        return () => <ConfigProvider button={button.value}><Button>Button</Button></ConfigProvider>
      },
    }))
    const [first, second] = await Promise.all([render('first'), render('second')])
    expect(first).toContain('first')
    expect(first).not.toContain('second')
    expect(second).toContain('second')
  })
})
