import v8 from 'node:v8'
import vm from 'node:vm'
import { mount } from '@vue/test-utils'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { computed, defineComponent, h, inject, nextTick, provide, ref, shallowRef, toRef } from 'vue'
import { createCache, StyleProvider } from '../src'
import { genStyleUtils } from '../src/cssinjs-utils'

// Keep in sync with REMOVE_STYLE_DELAY in useGlobalCache.ts
const REMOVE_STYLE_DELAY = 500

interface TestTokenMap {
  TestComponent: { size: number }
}

function setup() {
  // The refs come from the providers in real use, so every instance gets the same ones
  const token = ref<any>({ _tokenKey: 'token-a', color: 'red', TestComponent: { size: 12 } })
  const prefix = ref({ rootPrefixCls: 'ant', iconPrefixCls: 'anticon' })
  const csp = ref({ nonce: 'nonce' })
  const tokenResult: any = {
    theme: ref({}),
    token,
    realToken: token,
    hashId: ref('hash'),
    cssVar: ref({ key: 'css-var-key', prefix: 'ant' }),
    zeroRuntime: ref(false),
  }
  const { genStyleHooks } = genStyleUtils<TestTokenMap, any, any>({
    usePrefix: () => prefix,
    useToken: () => inject('token', tokenResult),
    useCSP: () => csp,
  } as any)
  const styleFn = vi.fn((info: any) => ({ [info.componentCls]: { color: info.color } }))
  const useStyle = genStyleHooks('TestComponent', styleFn as any, () => ({ size: 12 }))

  const Item = defineComponent({
    props: { prefixCls: { type: String, required: true } },
    setup(props) {
      const [hashId, cssVarCls] = useStyle(toRef(props, 'prefixCls'))
      return () => h('i', { class: [hashId.value, cssVarCls.value] })
    },
  })
  /** A provider with its own theme but the same class names */
  const ThemeProvider = defineComponent({
    props: { color: { type: String, required: true } },
    setup(props, { slots }) {
      const ownToken = computed(() => ({ ...token.value, _tokenKey: `token-${props.color}`, color: props.color }))
      provide('token', { ...tokenResult, token: ownToken, realToken: ownToken })
      return () => slots.default?.()
    },
  })
  return { Item, styleFn, token, useStyle, ThemeProvider }
}

function styleText() {
  return Array.from(document.querySelectorAll('style')).map(el => el.textContent).join('\n')
}

function refCounts(cache: ReturnType<typeof createCache>, name: string) {
  return Array.from(cache.cache.entries()).filter(([key]) => key.includes(name)).map(([, value]) => value[0])
}

describe('shared style entries', () => {
  beforeEach(() => {
    vi.useFakeTimers()
    document.head.innerHTML = ''
  })

  afterEach(() => {
    vi.useRealTimers()
    document.head.innerHTML = ''
  })

  it('counts every instance and cleans up after the last one', async () => {
    const { Item, styleFn } = setup()
    const cache = createCache()
    const count = ref(3)
    const wrapper = mount(() => h(StyleProvider, { cache }, () => Array.from({ length: count.value }, (_, key) => h(Item, { key, prefixCls: 'a' }))))

    expect(styleFn).toHaveBeenCalledTimes(1)
    // Style and CSS variables
    expect(refCounts(cache, 'TestComponent')).toEqual([3, 3])

    count.value = 1
    await nextTick()
    expect(refCounts(cache, 'TestComponent')).toEqual([1, 1])

    wrapper.unmount()
    vi.advanceTimersByTime(REMOVE_STYLE_DELAY)
    expect(refCounts(cache, 'TestComponent')).toEqual([])
  })

  it('moves only the instance whose prefix changes', async () => {
    const { Item } = setup()
    const cache = createCache()
    const second = ref('a')
    const wrapper = mount(() => h(StyleProvider, { cache }, () => [h(Item, { prefixCls: 'a' }), h(Item, { prefixCls: second.value })]))
    expect(styleText()).toContain('.a{')
    expect(styleText()).not.toContain('.b{')

    second.value = 'b'
    await nextTick()
    expect(styleText()).toContain('.b{')
    expect(refCounts(cache, 'TestComponent')).toEqual([1, 1, 1, 1])
    wrapper.unmount()
  })

  it('follows a token change for all instances', async () => {
    const { Item, token } = setup()
    const cache = createCache()
    const wrapper = mount(() => h(StyleProvider, { cache }, () => [h(Item, { prefixCls: 'a' }), h(Item, { prefixCls: 'a' })]))
    expect(styleText()).toContain('color:red')

    token.value = { ...token.value, _tokenKey: 'token-b', color: 'blue' }
    await nextTick()
    // The CSS variables depend on the token key, the style on the class names only
    expect(refCounts(cache, 'token-b')).toEqual([2])
    expect(refCounts(cache, 'token-a')).toEqual([])
    wrapper.unmount()
  })

  it('does not share between style providers', () => {
    const { Item, styleFn } = setup()
    const caches = [createCache(), createCache()]
    const wrapper = mount(() => caches.map(cache => h(StyleProvider, { cache }, () => h(Item, { prefixCls: 'a' }))))
    expect(styleFn).toHaveBeenCalledTimes(2)
    caches.forEach(cache => expect(refCounts(cache, 'TestComponent')).toEqual([1, 1]))
    wrapper.unmount()
  })
  // The path of a style does not contain the token values. A shared entry remembers the value
  // it had before all instances were gone, which can be the one of another theme.
  describe('mounting again after the last instance is gone', () => {
    it('uses the theme of its own provider', async () => {
      const { Item, ThemeProvider } = setup()
      const cache = createCache()
      const visible = ref(['red', 'blue'])
      const wrapper = mount(() => h(StyleProvider, { cache }, () => ['red', 'blue'].map(color =>
        h(ThemeProvider, { key: color, color }, () => visible.value.includes(color) ? h(Item, { prefixCls: 'a' }) : null))))
      expect(styleText()).toContain('.a{color:red;}')

      visible.value = []
      await nextTick()
      vi.advanceTimersByTime(REMOVE_STYLE_DELAY)

      visible.value = ['blue']
      await nextTick()
      expect(styleText()).toContain('.a{color:blue;}')
      wrapper.unmount()
    })

    it('uses the current theme of a provider that changed', async () => {
      const { Item, token } = setup()
      const cache = createCache()
      const page = ref(1)
      const wrapper = mount(() => h(StyleProvider, { cache }, () => page.value ? h(Item, { key: page.value, prefixCls: 'a' }) : null))
      expect(styleText()).toContain('.a{color:red;}')

      token.value = { ...token.value, _tokenKey: 'token-b', color: 'blue' }
      await nextTick()
      page.value = 2
      await nextTick()
      page.value = 0
      await nextTick()
      vi.advanceTimersByTime(REMOVE_STYLE_DELAY)

      page.value = 1
      await nextTick()
      expect(styleText()).toContain('.a{color:blue;}')
      wrapper.unmount()
    })
  })

  // The entries outlive the instance that happens to create them, so they must not refer to it
  it('does not keep the instance that created the entries', async () => {
    v8.setFlagsFromString('--expose-gc')
    const gc = vm.runInNewContext('gc') as () => void
    const { useStyle } = setup()
    const cache = createCache()

    const visible = shallowRef<any>()

    // Stands for everything the setup of a component refers to
    const mountOnce = () => {
      const scope = { prefixCls: 'a' }
      const rootScope = { rootCls: 'a-root' }
      const Item = defineComponent(() => {
        useStyle(computed(() => scope.prefixCls), computed(() => rootScope.rootCls))
        return () => h('i')
      })
      visible.value = Item
      return { scope: new WeakRef(scope), rootScope: new WeakRef(rootScope) }
    }
    // The provider stays mounted
    const wrapper = mount(() => h(StyleProvider, { cache }, () => visible.value ? h(visible.value) : null))

    const refs = mountOnce()
    await nextTick()
    expect(refCounts(cache, 'TestComponent')).toEqual([1, 1])
    visible.value = undefined
    await nextTick()
    vi.advanceTimersByTime(REMOVE_STYLE_DELAY)
    expect(refCounts(cache, 'TestComponent')).toEqual([])

    vi.useRealTimers()
    for (let i = 0; i < 5; i += 1) {
      // `WeakRef` targets stay alive until the end of the job that touched them
      await new Promise(resolve => setTimeout(resolve))
      gc()
    }
    expect({ prefixCls: refs.scope.deref(), rootCls: refs.rootScope.deref() }).toEqual({ prefixCls: undefined, rootCls: undefined })
    wrapper.unmount()
  })
})
