import { createCache, extractStyle, StyleProvider } from '@antdv-next/cssinjs'
import { describe, expect, it } from 'vitest'
import { createSSRApp, h } from 'vue'
import { renderToString } from 'vue/server-renderer'
import Tour from '..'
import ConfigProvider from '../../config-provider'

async function extractTourStyle(hashed: boolean) {
  const cache = createCache()
  const app = createSSRApp({
    render: () =>
      h(ConfigProvider as any, { theme: { hashed, cssVar: false } }, {
        default: () =>
          h(StyleProvider, { cache, mock: 'server' }, {
            default: () => h(Tour, { open: true, steps: [{ title: 'Step' }] }),
          }),
      }),
  })

  await renderToString(app)

  return extractStyle(cache, { plain: true, types: 'style' })
}

const placements = ['left', 'leftTop', 'leftBottom', 'right', 'rightTop', 'rightBottom']

describe('tour style extract', () => {
  // https://github.com/ant-design/ant-design/pull/60026
  it.each([false, true])('generates valid placement selectors (hashed: %s)', async (hashed) => {
    const style = await extractTourStyle(hashed)

    // No dangling `&` or selector that starts with `-placement-`
    expect(style).not.toMatch(/(^|[},])\s*&?-placement-/)

    placements.forEach((placement) => {
      expect(style).toMatch(new RegExp(`\\.ant-tour-placement-${placement}[\\s,{]`))
    })
  })
})
