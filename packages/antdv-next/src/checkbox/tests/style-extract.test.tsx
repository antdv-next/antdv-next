import { createCache, extractStyle, StyleProvider } from '@antdv-next/cssinjs'
import { describe, expect, it } from 'vitest'
import { createSSRApp, h } from 'vue'
import { renderToString } from 'vue/server-renderer'
import Checkbox from '..'
import ConfigProvider from '../../config-provider'

async function extractCheckboxStyle() {
  const cache = createCache()
  const app = createSSRApp({
    render: () =>
      h(ConfigProvider, { theme: { hashed: false, cssVar: { key: 'checkbox-test' } } }, {
        default: () =>
          h(StyleProvider, { cache, mock: 'server' }, {
            default: () => h(Checkbox),
          }),
      }),
  })

  await renderToString(app)

  return extractStyle(cache, { plain: true, types: 'style' })
}

describe('checkbox style extract', () => {
  // The box itself must follow the page direction, otherwise its logical margins
  // (Cascader, Tree, TreeSelect) end up on the wrong side in RTL.
  // https://github.com/ant-design/ant-design/pull/60447
  it('only forces ltr on the checkmark', async () => {
    const styleText = await extractCheckboxStyle()
    const ltrSelectors = [...styleText.matchAll(/([^{}]+)\{([^{}]*)\}/g)]
      .filter(([, , rules]) => rules!.includes('direction:ltr'))
      .map(([, selector]) => selector!.trim())

    expect(ltrSelectors.length).toBeGreaterThan(0)
    ltrSelectors.forEach(selector => expect(selector).toMatch(/:after$/))
  })
})
