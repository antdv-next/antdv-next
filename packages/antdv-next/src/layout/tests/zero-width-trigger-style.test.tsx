import { createCache, extractStyle, StyleProvider } from '@antdv-next/cssinjs'
import { describe, expect, it } from 'vitest'
import { createSSRApp, h } from 'vue'
import { renderToString } from 'vue/server-renderer'
import { LayoutSider } from '..'
import ConfigProvider from '../../config-provider'

// https://github.com/ant-design/ant-design/pull/60379
describe('layout sider zero width trigger style', () => {
  it('should round and outline the side away from the sider', async () => {
    const cache = createCache()
    const app = createSSRApp({
      render: () =>
        h(ConfigProvider, { theme: { hashed: false } }, {
          default: () =>
            h(StyleProvider, { cache, mock: 'server' }, {
              default: () => h(LayoutSider, { collapsedWidth: 0, collapsible: true, reverseArrow: true, theme: 'light' }),
            }),
        }),
    })
    await renderToString(app)

    const css = extractStyle(cache, { plain: true })
    const getRule = (selector: string) => css.split(`${selector}{`)[1]!.split('}')[0]

    const trigger = getRule('.ant-layout-sider .ant-layout-sider-zero-width-trigger')
    expect(trigger).toContain('border-start-end-radius:')
    expect(trigger).toContain('border-end-end-radius:')

    const rightTrigger = getRule('.ant-layout-sider .ant-layout-sider-zero-width-trigger-right')
    expect(rightTrigger).toContain('border-start-start-radius:')
    expect(rightTrigger).toContain('border-end-start-radius:')

    const lightRightTrigger = getRule('.ant-layout-sider-light .ant-layout-sider-zero-width-trigger-right')
    expect(lightRightTrigger).toContain('border-inline-end:0')
  })
})
