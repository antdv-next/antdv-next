import type { PropType } from 'vue'
import type { CSSVarRegisterProps } from '../src/cssinjs-utils'
import { mount } from '@vue/test-utils'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

import { computed, defineComponent, h, nextTick, ref } from 'vue'
import { createCache, extractStyle } from '../src'
import { genStyleUtils } from '../src/cssinjs-utils'
import { mountWithStyleProvider } from './utils'

interface TestCompTokenMap {
  TestComponent: {
    color: string
    size: number
  }
}

interface AliasToken {
  _tokenKey: string
  color: string
  TestComponent: TestCompTokenMap['TestComponent']
  [key: string]: any
}

function createMockConfig() {
  const baseComponentToken: TestCompTokenMap['TestComponent'] = {
    color: 'red',
    size: 12,
  }

  const token: AliasToken = {
    _tokenKey: 'base-token',
    color: 'brand',
    TestComponent: baseComponentToken,
  }

  const realToken: AliasToken = {
    ...token,
    TestComponent: {
      color: 'green',
      size: 14,
    },
  }

  const usePrefix = vi.fn(() => ref({
    rootPrefixCls: 'ant',
    iconPrefixCls: 'anticon',
  }))

  const useToken = vi.fn(() => ({
    theme: ref({}),
    token: ref(token),
    realToken: ref(realToken),
    hashId: ref('hash'),
    cssVar: ref({
      key: 'css-var-key',
      prefix: 'css',
    }),
    zeroRuntime: ref(false),
  }))

  const getResetStyles = vi.fn(() => ({
    '.reset': {
      margin: 0,
    },
  }))

  const getCompUnitless = vi.fn(() => ({
    size: true,
  }))

  const useCSP = vi.fn(() => ref({ nonce: 'nonce' }))

  const config = {
    usePrefix,
    useToken,
    getResetStyles,
    getCompUnitless,
    useCSP,
    layer: {
      name: 'test',
      dependencies: ['parent'],
    },
  }

  return {
    config,
    mocks: {
      usePrefix,
      useToken,
      getResetStyles,
      getCompUnitless,
      useCSP,
    },
  } as any
}

describe('genStyleUtils', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    document.head.innerHTML = ''
  })

  afterEach(() => {
    document.head.innerHTML = ''
  })

  it('generates style hooks', async () => {
    const { config } = createMockConfig()
    const { genStyleHooks } = genStyleUtils<TestCompTokenMap, AliasToken, AliasToken>(config)

    const styleFn = vi.fn(() => ({
      '.foo': { color: 'red' },
    }))
    const getDefaultToken = vi.fn(() => ({
      color: 'red',
      size: 16,
    }))

    const useStyle = genStyleHooks('TestComponent', styleFn, getDefaultToken)
    const resultRef = ref<ReturnType<typeof useStyle> | null>(null)

    const TestComponent = defineComponent({
      name: 'TestStyleHook',
      setup() {
        resultRef.value = useStyle('test-prefix')
        return () => null
      },
    })

    const wrapper = mountWithStyleProvider(TestComponent)
    await nextTick()

    expect(resultRef.value).toBeTruthy()
    expect(resultRef.value).toHaveLength(2)
    expect(resultRef.value?.[0].value).toBe('hash')
    expect(resultRef.value?.[1].value).toBe('css-var-key')

    expect(styleFn).toHaveBeenCalledTimes(1)

    wrapper.unmount()
  })

  it('only resolves the unitless table while generating styles', () => {
    const { config, mocks } = createMockConfig()
    mocks.getCompUnitless.mockImplementation(() => ({ TestComponentSize: true }))
    const { genStyleHooks } = genStyleUtils<TestCompTokenMap, AliasToken, AliasToken>(config)

    // Some components (e.g. Tooltip) create their style hook per instance.
    const Item = defineComponent({
      setup() {
        genStyleHooks(
          'TestComponent',
          token => ({ [token.componentCls]: { lineHeight: token.calc(token.size).mul(2).equal() } }) as any,
          () => ({ color: 'red', size: 16, ratio: 3, gap: 4 }) as any,
          { unitless: { ratio: true } as any },
        )(ref('test-prefix'))
        return () => null
      },
    })

    const wrapper = mountWithStyleProvider(() => Array.from({ length: 10 }, (_, key) => h(Item, { key })))

    expect(mocks.getCompUnitless).toHaveBeenCalledTimes(1)

    const css = Array.from(document.querySelectorAll('style')).map(ele => ele.innerHTML).join('')
    expect(css).toContain('-size:14;')
    expect(css).toContain('-ratio:3;')
    expect(css).toContain('-gap:4px;')
    expect(css).toContain('-color:green;')

    wrapper.unmount()
  })

  it('generates sub style component', async () => {
    const { config } = createMockConfig()
    const { genSubStyleComponent } = genStyleUtils<TestCompTokenMap, AliasToken, AliasToken>(config)

    const styleFn = vi.fn(() => ({
      '.sub': { color: 'blue' },
    }))
    const getDefaultToken = vi.fn(() => ({
      color: 'blue',
      size: 10,
    }))

    const StyledComponent = genSubStyleComponent('TestComponent', styleFn, getDefaultToken)

    const wrapper = mountWithStyleProvider(() =>
      h(StyledComponent, { prefixCls: 'test-prefix', rootCls: 'test-root' }),
    )

    await nextTick()

    const styledWrapper = wrapper.findComponent(StyledComponent)
    expect(styledWrapper.exists()).toBe(true)
    expect(styledWrapper.element.nodeType).toBe(Node.COMMENT_NODE)

    wrapper.unmount()
  })

  it('generates component style hook', async () => {
    const { config, mocks } = createMockConfig()
    const { genComponentStyleHook } = genStyleUtils<TestCompTokenMap, AliasToken, AliasToken>(config)

    const styleFn = vi.fn(() => ({
      '.component': { color: 'purple' },
    }))
    const getDefaultToken = vi.fn(() => ({
      color: 'purple',
      size: 20,
    }))

    const hook = genComponentStyleHook('TestComponent', styleFn, getDefaultToken)

    const TestComponent = defineComponent({
      name: 'ComponentStyleHook',
      props: {
        prefixCls: {
          type: String,
          required: true,
        },
        rootCls: {
          type: String,
          default: undefined,
        },
      },
      setup(props) {
        const hashId = hook(
          computed(() => props.prefixCls),
          computed(() => props.rootCls ?? props.prefixCls),
        )
        return () =>
          h('div', { 'data-testid': 'test-component', 'class': hashId.value }, 'Test')
      },
    })

    const wrapper = mountWithStyleProvider(() =>
      h(TestComponent, { prefixCls: 'test-prefix', rootCls: 'test-root' }),
    )

    await nextTick()

    expect(wrapper.get('[data-testid="test-component"]').text()).toBe('Test')
    expect(styleFn).toHaveBeenCalledTimes(1)

    const [, styleInfo] = (styleFn as any).mock.calls[0]

    expect(styleInfo.hashId).toBe('hash')
    expect(styleInfo.prefixCls).toBe('test-prefix')
    expect(styleInfo.rootPrefixCls).toBe('ant')
    expect(styleInfo.iconPrefixCls).toBe('anticon')

    expect(mocks.useToken).toHaveBeenCalled()
    expect(mocks.usePrefix).toHaveBeenCalled()

    wrapper.unmount()
  })

  it('runs without getResetStyles', async () => {
    const { config } = createMockConfig()
    const { getResetStyles: _ignored, ...restConfig } = config

    const { genComponentStyleHook } = genStyleUtils<TestCompTokenMap, AliasToken, AliasToken>(restConfig)

    const styleFn = vi.fn(() => ({
      '.no-reset': { color: 'teal' },
    }))
    const hook = genComponentStyleHook('TestComponent', styleFn, () => ({
      color: 'teal',
      size: 18,
    }))

    const TestComponent = defineComponent({
      name: 'ComponentStyleHookNoReset',
      setup() {
        const hashId = hook(ref('test-prefix'), ref('test-root'))
        return () => h('span', { class: hashId.value }, 'content')
      },
    })

    const wrapper = mountWithStyleProvider(TestComponent)
    await nextTick()

    expect(wrapper.text()).toBe('content')
    expect(styleFn).toHaveBeenCalledTimes(1)

    wrapper.unmount()
  })

  it('renders CSSVarRegister component', () => {
    const CSSVarRegister = defineComponent({
      name: 'CSSVarRegister',
      props: {
        rootCls: {
          type: String,
          required: true,
        },
        component: {
          type: String,
          required: true,
        },
        cssVar: {
          type: Object as PropType<CSSVarRegisterProps['cssVar']>,
          default: () => ({}),
        },
      },
      setup(props: CSSVarRegisterProps) {
        return () =>
          h('div', { 'data-testid': props.rootCls }, props.cssVar?.prefix ?? '')
      },
    })

    const wrapper = mount(CSSVarRegister, {
      props: {
        rootCls: 'test-root',
        cssVar: { prefix: 'test-prefix' },
        component: 'test',
      },
    })

    expect(wrapper.get('[data-testid="test-root"]').text()).toBe('test-prefix')

    wrapper.unmount()
  })

  it('passes nonce to CSS var styles', async () => {
    const testNonce = 'test-nonce-12345'
    const { config } = createMockConfig()
    config.useCSP = vi.fn(() => ref({ nonce: testNonce }))
    const { genStyleHooks } = genStyleUtils<TestCompTokenMap, AliasToken, AliasToken>(config)

    const useStyle = genStyleHooks(
      'TestComponent',
      () => ({}),
      () => ({
        color: 'red',
        size: 16,
      }),
    )

    const TestComponent = defineComponent({
      name: 'TestNonce',
      setup() {
        useStyle(ref('test-prefix'))
        return () => null
      },
    })

    const wrapper = mountWithStyleProvider(TestComponent)
    await nextTick()

    const cssVarStyles = Array.from(document.querySelectorAll('style'))
      .filter(style => style.textContent?.includes('--css-test-component-'))
    expect(cssVarStyles.length).toBeGreaterThan(0)
    cssVarStyles.forEach((style) => {
      expect(style.getAttribute('nonce')).toBe(testNonce)
    })

    wrapper.unmount()
  })

  it('injects layer dependencies into styles', async () => {
    const { config } = createMockConfig()
    const { genSubStyleComponent } = genStyleUtils<TestCompTokenMap, AliasToken, AliasToken>(config)

    const StyledComponent = genSubStyleComponent(
      'TestComponent',
      () => ({
        '.layer-test': { color: 'orange' },
      }),
      () => ({
        color: 'orange',
        size: 22,
      }),
    )

    const wrapper = mountWithStyleProvider(
      () => h(StyledComponent, { prefixCls: 'test-prefix' }),
      { layer: true },
    )

    await nextTick()

    const cleanedHead = document.head.innerHTML.replace(/\s+/g, ' ')
    expect(cleanedHead).toMatch(/@layer\s+parent,\s*test;/)

    wrapper.unmount()
  })

  // Reuse the same object, from the module or from a function
  describe.each([
    ['object', (defaults: any) => defaults],
    ['function', (defaults: any) => () => defaults],
  ])('default token given as %s', (_, toDefaultToken) => {
    const setup = () => {
      const defaults = { gap: 4, line: 'solid' }
      const { config } = createMockConfig()
      const createToken = (key: string, component = {}) => ({ _tokenKey: key, color: key, TestComponent: component })
      const tokens = {
        a: createToken('token-a') as any,
        b: createToken('token-b', { line: 'dashed' }) as any,
      }

      const { genStyleHooks } = genStyleUtils<any, any, any>(config)
      const useStyle = genStyleHooks(
        'TestComponent',
        (token: any) => ({ [token.componentCls]: { padding: token.gap, borderStyle: token.line } }),
        toDefaultToken(defaults),
      )
      const Item = defineComponent({
        props: ['prefixCls', 'token', 'cssVar'],
        setup(props) {
          const token = ref(tokens[props.token as 'a' | 'b'])
          useStyle(ref(props.prefixCls), undefined, {
            ...config.useToken(),
            token,
            realToken: token,
            cssVar: ref(props.cssVar),
          })
          return () => null
        },
      })

      const getCSS = (item: Record<string, any>) => {
        const cache = createCache()
        const wrapper = mountWithStyleProvider(() => h(Item, item), { cache })
        const css = extractStyle(cache, { plain: true })
        wrapper.unmount()
        return css
      }
      return { defaults, getCSS }
    }

    const first = { prefixCls: 'first', token: 'a', cssVar: { prefix: 'css', key: 'key-a' } }

    it('declares the values and keeps the object', () => {
      const { defaults, getCSS } = setup()
      const css = getCSS(first)

      expect(css).toContain('--css-test-component-gap:4px;')
      expect(css).toContain('--css-test-component-line:solid;')
      expect(css).toContain('padding:var(--css-test-component-gap);')
      expect(defaults).toEqual({ gap: 4, line: 'solid' })
    })

    it.each([
      ['prefixCls', { ...first, prefixCls: 'second' }, 'css', 'solid'],
      ['theme', { ...first, token: 'b' }, 'css', 'dashed'],
      ['cssVar key', { ...first, cssVar: { prefix: 'css', key: 'key-b' } }, 'css', 'solid'],
      ['cssVar prefix', { ...first, cssVar: { prefix: 'other', key: 'key-b' } }, 'other', 'solid'],
    ])('works for a second %s', (_name, second, prefix, line) => {
      const { getCSS } = setup()
      getCSS(first)
      const css = getCSS(second)

      expect(css).toContain(`--${prefix}-test-component-gap:4px;`)
      expect(css).toContain(`--${prefix}-test-component-line:${line};`)
      expect(css).toContain(`padding:var(--${prefix}-test-component-gap);`)
      // The order of the usages makes no difference
      expect(css).toBe(setup().getCSS(second))
    })
  })
})
