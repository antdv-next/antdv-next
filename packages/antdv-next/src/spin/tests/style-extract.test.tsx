import { createCache, extractStyle, StyleProvider } from '@antdv-next/cssinjs'
import { describe, expect, it } from 'vitest'
import { createSSRApp, h } from 'vue'
import { renderToString } from 'vue/server-renderer'
import Spin from '..'
import ConfigProvider from '../../config-provider'

async function extractSpinStyle() {
  const cache = createCache()
  const app = createSSRApp({
    render: () =>
      h(ConfigProvider, { theme: { hashed: false, cssVar: { key: 'spin-test' } } }, {
        default: () =>
          h(StyleProvider, { cache, mock: 'server' }, {
            default: () => h(Spin),
          }),
      }),
  })

  await renderToString(app)

  return extractStyle(cache, { plain: true, types: 'style' })
}

describe('spin style extract', () => {
  // https://github.com/ant-design/ant-design/pull/60499
  it('should not fade the content of a nested Spin that is not spinning', async () => {
    const styleText = await extractSpinStyle()
    const fadeSelectors = [...styleText.matchAll(/([^{}]+)\{([^{}]*)\}/g)]
      .filter(([, , rules]) => /opacity:0?\.5(?:;|$)/.test(rules!))
      .map(([, selector]) => selector!.trim())
      .filter(selector => selector.endsWith('-container'))
    expect(fadeSelectors.length).toBeGreaterThan(0)

    const root = document.createElement('div')
    root.innerHTML = `
      <div class="ant-spin ant-spin-spinning">
        <div class="ant-spin-container" id="outer">
          <div class="ant-spin">
            <div class="ant-spin-container" id="inner"></div>
          </div>
        </div>
      </div>
    `
    const isFaded = (id: string) => fadeSelectors.some(selector => root.querySelector(`#${id}`)!.matches(selector))

    expect(isFaded('outer')).toBe(true)
    expect(isFaded('inner')).toBe(false)
  })
})
