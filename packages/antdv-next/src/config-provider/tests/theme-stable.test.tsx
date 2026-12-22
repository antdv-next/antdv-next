import type { ThemeConfig } from '../context'
import { describe, expect, it } from 'vitest'
import { defineComponent, nextTick, reactive, ref } from 'vue'
import ConfigProvider from '..'
import Button from '../../button'
import Table from '../../table'
import theme from '../../theme'
import { useConfig } from '../context'
import { mount } from '/@tests/utils'

const { darkAlgorithm, compactAlgorithm, useToken } = theme

function setup(getProps: () => Record<string, any>) {
  let buttonUpdates = 0
  let token: ReturnType<typeof useToken>
  let config: ReturnType<typeof useConfig>
  const tick = ref(0)
  const Probe = defineComponent(() => {
    token = useToken()
    config = useConfig()
    return () => null
  })
  // Rendered without props or slots so only context changes can update it.
  const Leaf = defineComponent(() => () => [
    <Probe />,
    ...Array.from({ length: 5 }, (_, i) => <Button key={i}>Button</Button>),
  ])
  mount(defineComponent(() => () => (
    <div data-tick={tick.value}>
      <ConfigProvider {...getProps()}>
        <Leaf />
      </ConfigProvider>
    </div>
  )), {
    global: {
      mixins: [{
        updated(this: any) {
          if (this.$options.name === 'AButton') {
            buttonUpdates += 1
          }
        },
      }],
    },
  })

  return {
    getUpdates: () => buttonUpdates,
    getToken: () => token.token.value,
    getButtonToken: () => (token.token.value as any).Button,
    getConfig: () => config.value,
    rerender: async () => {
      tick.value += 1
      await nextTick()
    },
  }
}

describe('ConfigProvider with an inline theme', () => {
  it('does not update consumers when the parent renders an equal theme', async () => {
    const { getConfig, getUpdates, rerender } = setup(() => ({
      theme: {
        token: { colorPrimary: '#00b96b' },
        algorithm: [darkAlgorithm, compactAlgorithm],
        components: { Button: { colorPrimary: '#ff0000', algorithm: [darkAlgorithm] } },
        cssVar: { prefix: 'foo' },
      },
    }))
    const config = getConfig()

    await rerender()
    await rerender()

    expect(getUpdates()).toBe(0)
    expect(getConfig()).toBe(config)
  })

  it('applies a changed inline theme', async () => {
    const colorPrimary = ref('#00b96b')
    const { getToken } = setup(() => ({ theme: { token: { colorPrimary: colorPrimary.value } } }))
    expect(getToken().colorPrimary).toBe('#00b96b')

    colorPrimary.value = '#ff0000'
    await nextTick()

    expect(getToken().colorPrimary).toBe('#ff0000')
  })

  it('applies in-place changes of a reactive theme', async () => {
    const themeConfig = reactive({
      token: { colorPrimary: '#00b96b' },
      algorithm: [] as any[],
      components: { Button: { colorPrimary: '#00b96b', algorithm: [] as any[] } },
    })
    const { getButtonToken, getToken } = setup(() => ({ theme: themeConfig as ThemeConfig }))
    const lightBg = getToken().colorBgContainer
    const lightButtonBg = getButtonToken().colorBgContainer

    themeConfig.token.colorPrimary = '#ff0000'
    themeConfig.components.Button.colorPrimary = '#0000ff'
    await nextTick()
    expect(getToken().colorPrimary).toBe('#ff0000')
    expect(getButtonToken().colorPrimary).toBe('#0000ff')

    themeConfig.components.Button.algorithm.push(darkAlgorithm)
    await nextTick()
    expect(getButtonToken().colorBgContainer).not.toBe(lightButtonBg)
    expect(getToken().colorBgContainer).toBe(lightBg)

    themeConfig.algorithm.push(darkAlgorithm)
    await nextTick()
    expect(getToken().colorBgContainer).not.toBe(lightBg)
  })

  it('applies in-place changes of plain objects shared by inline themes', async () => {
    const token = { colorPrimary: '#00b96b' }
    const algorithm: any[] = []
    const buttonAlgorithm: any[] = []
    const { getButtonToken, getToken, rerender } = setup(() => ({
      theme: { token, algorithm, components: { Button: { colorLink: '#00b96b', algorithm: buttonAlgorithm } } },
    }))
    const lightBg = getToken().colorBgContainer
    const lightButtonBg = getButtonToken().colorBgContainer

    token.colorPrimary = '#ff0000'
    await rerender()
    expect(getToken().colorPrimary).toBe('#ff0000')

    buttonAlgorithm.push(darkAlgorithm)
    await rerender()
    expect(getButtonToken().colorBgContainer).not.toBe(lightButtonBg)

    algorithm.push(darkAlgorithm)
    await rerender()
    expect(getToken().colorBgContainer).not.toBe(lightBg)
  })

  it('applies parent theme changes below an equal nested theme', async () => {
    const colorPrimary = ref('#00b96b')
    const Nested = defineComponent((_, { slots }) => () => (
      <ConfigProvider theme={{ token: { borderRadius: 2 } }}>{slots.default?.()}</ConfigProvider>
    ))
    let token: ReturnType<typeof useToken>
    const Probe = defineComponent(() => {
      token = useToken()
      return () => null
    })
    mount(() => (
      <ConfigProvider theme={{ token: { colorPrimary: colorPrimary.value } }}>
        <Nested><Probe /></Nested>
      </ConfigProvider>
    ))

    colorPrimary.value = '#ff0000'
    await nextTick()

    expect(token!.token.value.colorPrimary).toBe('#ff0000')
    expect(token!.token.value.borderRadius).toBe(2)
  })

  describe('content that changed under the same reference', () => {
    function mountTable(props: Record<string, any>) {
      let updates = 0
      const tick = ref(0)
      // Rendered without props or slots so only context changes can update it.
      const Leaf = defineComponent(() => () => [
        <Button>Button</Button>,
        <Table columns={[{ dataIndex: 'name' }]} dataSource={[{ key: 1, name: 'Jack' }]} pagination={false} />,
        <Table columns={[{ dataIndex: 'name' }]} dataSource={[]} />,
      ])
      const wrapper = mount(defineComponent(() => () => (
        <div data-tick={tick.value}>
          <ConfigProvider theme={{ token: { colorPrimary: '#00b96b' } }} {...props}>
            <Leaf />
          </ConfigProvider>
        </div>
      )), {
        global: {
          mixins: [{
            updated(this: any) {
              if (this.$options.name === 'AButton')
                updates += 1
            },
          }],
        },
      })
      const rerender = async () => {
        tick.value += 1
        await nextTick()
      }
      return { getUpdates: () => updates, rerender, wrapper }
    }

    it('runs `renderEmpty` and `transformCellText` again when the parent renders', async () => {
      let text = 'first'
      const { getUpdates, rerender, wrapper } = mountTable({
        renderEmpty: () => <i class="custom-empty">{text}</i>,
        transformCellText: (ctx: any) => `${ctx.text}-${text}`,
      })
      expect(wrapper.find('.custom-empty').text()).toBe('first')
      expect(wrapper.text()).toContain('Jack-first')

      for (text of ['second', 'third']) {
        await rerender()
        expect(wrapper.find('.custom-empty').text()).toBe(text)
        expect(wrapper.text()).toContain(`Jack-${text}`)
      }
      expect(getUpdates()).toBe(0)
    })

    it('applies in-place changes of a plain component config when the parent renders', async () => {
      const button: any = { class: 'foo', styles: { root: { color: 'red' } } }
      const { getUpdates, rerender, wrapper } = mountTable({ button })
      const el = wrapper.find('button').element

      await rerender()
      expect(getUpdates()).toBe(0)

      button.class = 'bar'
      await rerender()
      expect(el.className).toContain('bar')

      button.styles.root.color = 'blue'
      await rerender()
      expect(el.style.color).toBe('blue')
      expect(getUpdates()).toBe(2)

      await rerender()
      expect(getUpdates()).toBe(2)
    })

    it.each(['plain', 'reactive'])('runs functions of a %s component config again when the parent renders', async (type) => {
      let cls = 'foo'
      const source: any = { classes: () => ({ root: cls }), class: 'first' }
      const button = type === 'reactive' ? reactive(source) : source
      const { rerender, wrapper } = mountTable({ button })
      expect(wrapper.find('button').classes()).toContain('foo')

      cls = 'bar'
      await rerender()
      expect(wrapper.find('button').classes()).toContain('bar')

      if (type === 'reactive') {
        button.class = 'second'
        await nextTick()
        expect(wrapper.find('button').classes()).toContain('second')
      }
    })
  })
})
