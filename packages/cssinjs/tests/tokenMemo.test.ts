import type { StyleContextProps } from '../src/StyleContext'
import { mount } from '@vue/test-utils'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { computed, defineComponent, h, nextTick, shallowRef } from 'vue'
import { createCache, createTheme, extractStyle, StyleProvider } from '../src'
import useCacheToken from '../src/hooks/useCacheToken'
import { ATTR_TOKEN } from '../src/StyleContext'

interface ProviderConfig {
  cssVarKey: string
  color?: string
  salt?: string
  override?: Record<string, any>
  prefix?: string
  hashed?: boolean
  theme?: any
  unitless?: Record<string, boolean>
}

function setup(context: Partial<StyleContextProps> = {}) {
  // Read once for every serialization of the token
  const serialize = vi.fn(() => true)
  const unitlessMap = Object.defineProperty({} as Record<string, boolean>, 'ratio', { get: serialize })
  const theme = createTheme((token: any) => ({ ...token, colorHover: `${token.color}80` }))
  const tokens: Record<string, any> = {}
  const cache = createCache()

  const Item = defineComponent({
    props: ['config'],
    setup(props: { config: ProviderConfig }) {
      const result = useCacheToken<any, any>(
        computed(() => props.config.theme ?? theme),
        computed(() => [{ color: props.config.color ?? 'red', ratio: 2, size: 3 }]),
        computed(() => ({
          salt: props.config.salt,
          override: props.config.override,
          cssVar: {
            key: props.config.cssVarKey,
            prefix: props.config.prefix ?? 'ant',
            hashed: props.config.hashed,
            unitless: props.config.unitless ?? unitlessMap,
          },
        })),
      )
      return () => {
        tokens[props.config.cssVarKey] = result.value
        return null
      }
    },
  })

  const configs = shallowRef<ProviderConfig[]>([])
  const wrapper = mount(() => h(
    StyleProvider,
    { cache, ...context },
    () => configs.value.map((config, key) => h(Item, { key, config })),
  ))

  const css = (key: string) => {
    const tags = document.querySelectorAll(`style[${ATTR_TOKEN}="${key}"]`)
    expect(tags.length).toBeLessThanOrEqual(1)
    return tags[0]?.innerHTML
  }

  return {
    serialize,
    tokens,
    cache,
    css,
    wrapper,
    async render(...next: ProviderConfig[]) {
      configs.value = next
      await nextTick()
    },
  }
}

describe('share derived token between providers with the same theme', () => {
  beforeEach(() => {
    document.head.innerHTML = ''
  })

  afterEach(() => {
    vi.useRealTimers()
    document.head.innerHTML = ''
  })

  it('serializes once and keeps the output of each provider', async () => {
    const { render, serialize, tokens, css, cache, wrapper } = setup()
    const keys = Array.from({ length: 10 }, (_, index) => `key-${index}`)
    await render(...keys.map(cssVarKey => ({ cssVarKey })))

    expect(serialize).toHaveBeenCalledTimes(1)
    keys.forEach((key) => {
      expect(css(key)).toBe(`.${key}{--ant-color:red;--ant-ratio:2;--ant-size:3px;--ant-color-hover:red80;}`)
      expect(extractStyle(cache)).toContain(css(key))
      expect(tokens[key]).toEqual([
        tokens['key-0'][0],
        tokens['key-0'][1],
        tokens['key-0'][2],
        css(key),
        key,
      ])
    })
    expect(tokens['key-0'][0]).not.toBe(tokens['key-1'][0])
    expect(tokens['key-0'][2]).not.toBe(tokens['key-1'][2])

    wrapper.unmount()
  })

  it('serializes again when any input is different', async () => {
    const { render, serialize, css, tokens, wrapper } = setup()
    const otherDerivative = (token: any) => ({ ...token, other: 1 })
    await render(
      { cssVarKey: 'base' },
      { cssVarKey: 'color', color: 'blue' },
      { cssVarKey: 'salt', salt: 'salt' },
      { cssVarKey: 'override', override: { size: 5 } },
      { cssVarKey: 'prefix', prefix: 'my' },
      { cssVarKey: 'hashed', hashed: true },
      { cssVarKey: 'unitless', unitless: { size: true } },
      { cssVarKey: 'theme', theme: createTheme(otherDerivative) },
    )

    // `unitless` has its own map
    expect(serialize).toHaveBeenCalledTimes(7)
    expect(css('color')).toContain('--ant-color:blue;')
    expect(tokens.salt[1]).not.toBe(tokens.base[1])
    expect(css('override')).toContain('--ant-size:5px;')
    expect(css('prefix')).toContain('--my-color:red;')
    expect(css('hashed')).toMatch(/^:where\(\.css-\S+\)\.hashed\{--ant-color:red;/)
    expect(css('unitless')).toContain('--ant-ratio:2px;--ant-size:3;')
    expect(css('theme')).toContain('--ant-other:1px;')

    wrapper.unmount()
  })

  it('separates values which only differ in type', async () => {
    const { render, css, tokens, wrapper } = setup()
    await render(
      { cssVarKey: 'number', override: { size: 4 } },
      { cssVarKey: 'string', override: { size: '4' } },
    )
    expect(css('number')).toContain('--ant-size:4px;')
    expect(css('string')).toContain('--ant-size:4;')
    expect(tokens.string[2].size).toBe('4')

    wrapper.unmount()
  })

  it('uses the latest state read by an algorithm or changed in place', async () => {
    const { render, css, tokens, wrapper } = setup()
    const color = shallowRef('red')
    const theme = createTheme((token: any) => ({ ...token, color: color.value }))
    const override = { size: 1, Comp: { size: 1 } }
    await render({ cssVarKey: 'before', theme, override })
    expect(css('before')).toContain('--ant-color:red;')

    color.value = 'blue'
    override.size = 2
    await render({ cssVarKey: 'after', theme, override })
    expect(css('after')).toContain('--ant-color:blue;')
    expect(css('after')).toContain('--ant-size:2px;')
    expect(tokens.after[2]).toMatchObject({ color: 'blue', size: 2 })

    wrapper.unmount()
  })

  it('does not serialize again when toggling between themes', async () => {
    const { render, serialize, css, wrapper } = setup()
    await render({ cssVarKey: 'toggle' })
    const light = css('toggle')
    await render({ cssVarKey: 'toggle', color: 'black' })
    const dark = css('toggle')
    expect(dark).toContain('--ant-color:black;')

    for (let i = 0; i < 3; i += 1) {
      await render({ cssVarKey: 'toggle' })
      expect(css('toggle')).toBe(light)
      await render({ cssVarKey: 'toggle', color: 'black' })
      expect(css('toggle')).toBe(dark)
    }
    expect(serialize).toHaveBeenCalledTimes(2)

    wrapper.unmount()
  })

  it('only removes the style of the provider that is gone', async () => {
    vi.useFakeTimers()
    const { render, css, wrapper } = setup()
    await render({ cssVarKey: 'keep' }, { cssVarKey: 'gone' })
    await render({ cssVarKey: 'keep' })
    vi.advanceTimersByTime(600)
    expect(css('keep')).toBeTruthy()
    expect(css('gone')).toBeUndefined()

    wrapper.unmount()
    vi.advanceTimersByTime(600)
    expect(css('keep')).toBeUndefined()
  })

  it('does not share on the server', async () => {
    const { render, serialize, wrapper } = setup({ mock: 'server' })
    await render({ cssVarKey: 'a' }, { cssVarKey: 'b' })
    expect(serialize).toHaveBeenCalledTimes(2)
    wrapper.unmount()
  })
})
