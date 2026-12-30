import { createCache, extractStyle, StyleProvider } from '@antdv-next/cssinjs'
import { describe, expect, it } from 'vitest'
import { createSSRApp, h } from 'vue'
import { renderToString } from 'vue/server-renderer'
import Table from '..'
import ConfigProvider from '../../config-provider'

// https://github.com/ant-design/ant-design/pull/60432
describe('table expand icon style', () => {
  it('keeps the expand icon lines visible in forced colors mode', async () => {
    const cache = createCache()
    const app = createSSRApp({
      render: () =>
        h(ConfigProvider, { theme: { hashed: false } }, {
          default: () =>
            h(StyleProvider, { cache, mock: 'server' }, {
              default: () => h(Table, {
                columns: [{ title: 'Name', dataIndex: 'key' }],
                dataSource: [{ key: 'Design', children: [{ key: 'Table' }] }],
                pagination: false,
              }),
            }),
        }),
    })
    await renderToString(app)

    const css = extractStyle(cache, { plain: true })
    const forcedColors = css.split('@media (forced-colors: active){').slice(1).map(part => part.split('}}')[0]!)
    const rule = forcedColors.find(part => part.includes('-row-expand-icon::before'))
    expect(rule).toContain('-row-expand-icon::after')
    expect(rule).toContain('background:ButtonText')
  })
})
