import type { StyleContextProps } from '../src/StyleContext'
import v8 from 'node:v8'
import { runInNewContext } from 'node:vm'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { computed, createApp, defineComponent, h, ref } from 'vue'
import { createCache, extractStyle, Keyframes, StyleProvider } from '../src'
import { genStyleUtils } from '../src/cssinjs-utils'
import { ATTR_MARK } from '../src/StyleContext'
import { createTheme } from '../src/theme'
import { reset as resetCacheMap } from '../src/util/cacheMapUtil'
import { createGenerateMemo, hashContent } from '../src/util/generateMemo'

// 与 useGlobalCache.ts 中的 REMOVE_STYLE_DELAY 保持一致
const REMOVE_STYLE_DELAY = 500

function createHooks() {
  const token = ref<any>({ _tokenKey: 'token-a', color: 'red', Comp: {} })
  const cssVar = ref({ key: 'css-var-root', prefix: 'ant' })
  const prefix = ref({ rootPrefixCls: 'ant', iconPrefixCls: 'anticon' })
  const csp = ref<{ nonce?: string }>({})
  const getResetStyles = vi.fn((_: any) => ({ a: { color: 'blue' } }))
  const styleFn = vi.fn((mergedToken: any) => ({
    [mergedToken.componentCls]: {
      color: mergedToken.color,
      paddingBlock: 1,
      userSelect: 'none',
      animationName: new Keyframes('fade', { to: { opacity: 0 } }),
    },
  }))
  const getDefaultToken = vi.fn((realToken: any) => ({ bg: `bg-${realToken.color}` }))

  const { genStyleHooks } = genStyleUtils<any, any, any>({
    useToken: () => ({
      theme: ref({}),
      token,
      realToken: token,
      hashId: ref('hash'),
      cssVar,
      zeroRuntime: ref(false),
    }) as any,
    usePrefix: () => prefix,
    useCSP: () => csp,
    getResetStyles,
    getCommonStyle: (_, prefixCls, rootCls) => ({ [`.${rootCls}`]: { [`.${prefixCls}`]: { margin: 1 } } }),
  })
  const useStyle = genStyleHooks('Comp', styleFn as any, getDefaultToken as any)

  return {
    token,
    cssVar,
    prefix,
    csp,
    useStyle,
    counts: () => [
      styleFn.mock.calls.length,
      getResetStyles.mock.calls.length,
    ],
    getDefaultToken,
  }
}

type Hooks = ReturnType<typeof createHooks>

/** Mount, unmount and wait until the delayed removal dropped the cache entries. */
function visit(
  hooks: Hooks,
  context: Partial<StyleContextProps>,
  { prefixCls = 'ant-comp', rootCls = prefixCls } = {},
) {
  const Comp = defineComponent({
    setup() {
      hooks.useStyle(ref(prefixCls), computed(() => rootCls))
      return () => null
    },
  })
  const app = createApp({ render: () => h(StyleProvider, context, () => h(Comp)) })
  app.mount(document.createElement('div'))

  const tags = Array.from(document.querySelectorAll(`style[${ATTR_MARK}]`)).map(ele => ele.outerHTML)
  const extracted = extractStyle(context.cache!)

  app.unmount()
  vi.advanceTimersByTime(REMOVE_STYLE_DELAY + 100)
  expect(context.cache!.cache.size).toBe(0)

  return { tags, extracted }
}

describe('reuse generated style after the cache entry is removed', () => {
  beforeEach(() => {
    vi.useFakeTimers()
    document.head.innerHTML = ''
    resetCacheMap({})
  })

  afterEach(() => {
    vi.useRealTimers()
    document.head.innerHTML = ''
    resetCacheMap(undefined as any)
  })

  it('does not generate again when a component type comes back', () => {
    const hooks = createHooks()
    const context = { cache: createCache() }

    const first = visit(hooks, context)
    const defaultTokenCalls = hooks.getDefaultToken.mock.calls.length
    const afterFirst = Array.from(document.querySelectorAll('style')).map(ele => ele.outerHTML)

    const second = visit(hooks, context)
    const third = visit(hooks, context)

    expect(hooks.counts()).toEqual([1, 1])
    expect(hooks.getDefaultToken).toHaveBeenCalledTimes(defaultTokenCalls)

    // Tags, their order and the extracted text stay the same
    expect(first.tags.length).toBeGreaterThan(3)
    expect(second.tags.slice().sort()).toEqual(first.tags.slice().sort())
    expect(third.tags).toEqual(second.tags)
    expect(second.extracted).toBe(first.extracted)
    expect(Array.from(document.querySelectorAll('style')).map(ele => ele.outerHTML)).toEqual(afterFirst)
  })

  it('generates again when an input which is not in the cache path changes', () => {
    const hooks = createHooks()
    const context = { cache: createCache() }

    visit(hooks, context)
    expect(hooks.counts()).toEqual([1, 1])

    // rootCls
    expect(visit(hooks, context, { rootCls: 'other-root' }).extracted).toContain('.other-root')
    expect(hooks.counts()).toEqual([2, 1])

    // Token key
    hooks.token.value = { _tokenKey: 'token-b', color: 'green', Comp: {} }
    expect(visit(hooks, context).extracted).toContain('color:green')
    expect(hooks.counts()).toEqual([3, 2])

    // CSP
    hooks.csp.value = { nonce: 'nonce' }
    visit(hooks, context)
    expect(hooks.counts()).toEqual([3, 3])
  })

  it('generates again when a token value only changes its type', () => {
    const hooks = createHooks()
    const context = { cache: createCache() }

    // Same content for `flattenToken`, so the token key is the same as well
    hooks.token.value = { _tokenKey: 'token', color: 'red', Comp: { size: 4 } }
    expect(visit(hooks, context).extracted).toContain('size:4px')
    hooks.token.value = { _tokenKey: 'token', color: 'red', Comp: { size: '4' } }
    expect(visit(hooks, context).extracted).not.toContain('size:4px')
    expect(hooks.counts()).toEqual([2, 2])
  })

  it('separates style context options', () => {
    const hooks = createHooks()
    const cache = createCache()
    const transformer = { visit: (style: any) => ('paddingBlock' in style ? { padding: 9 } : style) }

    const plain = visit(hooks, { cache })
    const variants: Partial<StyleContextProps>[] = [
      { hashPriority: 'high' },
      { layer: true },
      { transformers: [transformer] },
      { autoPrefix: true },
    ]
    variants.forEach((variant, index) => {
      expect(visit(hooks, { cache, ...variant }).extracted).not.toBe(plain.extracted)
      expect(hooks.counts()[0]).toBe(index + 2)
    })
    expect(visit(hooks, { cache, transformers: [transformer] }).extracted).toContain('padding:9px')
    expect(hooks.counts()[0]).toBe(5)
  })

  it('does not share between cache entities, on the server or with custom linters', () => {
    const hooks = createHooks()
    visit(hooks, { cache: createCache() })
    visit(hooks, { cache: createCache() })
    expect(hooks.counts()[0]).toBe(2)

    const serverHooks = createHooks()
    const serverContext: Partial<StyleContextProps> = { cache: createCache(), mock: 'server' }
    const Comp = defineComponent({
      setup() {
        serverHooks.useStyle(ref('ant-comp'))
        return () => null
      },
    })
    const renderOnServer = () => {
      createApp({ render: () => h(StyleProvider, serverContext, () => h(Comp)) }).mount(document.createElement('div'))
      serverContext.cache!.cache.clear()
    }
    renderOnServer()
    renderOnServer()
    expect(serverHooks.counts()[0]).toBe(2)

    const lintHooks = createHooks()
    const linter = vi.fn()
    const lintContext = { cache: createCache(), linters: [linter] }
    visit(lintHooks, lintContext)
    const lintCalls = linter.mock.calls.length
    expect(lintCalls).toBeGreaterThan(0)
    visit(lintHooks, lintContext)
    expect(linter).toHaveBeenCalledTimes(lintCalls * 2)
  })

  it('does not reuse without a token key', () => {
    const hooks = createHooks()
    const context = { cache: createCache() }
    hooks.token.value = { color: 'red', Comp: {} }
    visit(hooks, context)
    visit(hooks, context)
    expect(hooks.counts()).toEqual([2, 2])
  })

  it('does not retain the component scope', async () => {
    vi.useRealTimers()
    v8.setFlagsFromString('--expose-gc')
    const gc = runInNewContext('gc') as () => void

    const hooks = createHooks()
    const cache = createCache()

    function mountScenario() {
      const marker = { tag: 'component-scope' }
      const Comp = defineComponent({
        setup() {
          hooks.useStyle(computed(() => {
            void marker
            return 'ant-comp'
          }))
          return () => null
        },
      })
      const app = createApp({ render: () => h(StyleProvider, { cache }, () => h(Comp)) })
      app.mount(document.createElement('div'))
      app.unmount()
      return new WeakRef(marker)
    }

    const markerRef = mountScenario()
    await new Promise(resolve => setTimeout(resolve, REMOVE_STYLE_DELAY + 100))
    gc()
    gc()
    expect(markerRef.deref()).toBeUndefined()

    mountScenario()
    expect(hooks.counts()).toEqual([1, 1])
    await new Promise(resolve => setTimeout(resolve, REMOVE_STYLE_DELAY + 100))
  })

  it('hashes the content with types', () => {
    const theme = createTheme(() => ({}))
    const fn = () => {}
    const create = (value: unknown) => ({ value, nested: { value } })
    const values = [1, '1', true, 'true', null, 'null', undefined, Number.NaN, 'NaN', fn, () => {}, theme, createTheme(() => ({}))]

    expect(new Set(values.map(value => hashContent(create(value)))).size).toBe(values.length)
    values.forEach(value => expect(hashContent(create(value))).toBe(hashContent(create(value))))
  })

  it('is bounded and drops the least recently used value', () => {
    const memo = createGenerateMemo<string>(2)
    const cache = createCache()
    const generate = vi.fn(() => 'value')

    memo(cache, 'a', generate)
    memo(cache, 'b', generate)
    memo(cache, 'a', generate)
    memo(cache, 'c', generate)
    expect(generate).toHaveBeenCalledTimes(3)

    memo(cache, 'a', generate)
    expect(generate).toHaveBeenCalledTimes(3)
    memo(cache, 'b', generate)
    expect(generate).toHaveBeenCalledTimes(4)
  })
})
