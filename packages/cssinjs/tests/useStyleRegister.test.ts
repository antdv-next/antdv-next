import { beforeEach, describe, expect, it } from 'vitest'
import { defineComponent, h, nextTick, ref } from 'vue'
import useStyleRegister, { extract } from '../src/hooks/useStyleRegister'
import Keyframes from '../src/Keyframes'
import { ATTR_MARK, createCache, CSS_IN_JS_INSTANCE } from '../src/StyleContext'
import { mountWithStyleProvider } from './utils'

describe('useStyleRegister', () => {
  beforeEach(() => {
    document
      .querySelectorAll(`style[${ATTR_MARK}]`)
      .forEach(style => style.parentNode?.removeChild(style))
  })

  it('injects style into DOM when running on client', async () => {
    const theme = {} as any
    const token = { _tokenKey: 'test-token' }

    const TestComponent = defineComponent({
      setup() {
        const info = ref({
          theme,
          token,
          path: ['.box'],
        })
        useStyleRegister(info, () => ({
          '.box': {
            color: 'red',
          },
        }))

        return () => h('div', { class: 'box' }, 'content')
      },
    })

    const wrapper = mountWithStyleProvider(TestComponent)

    await nextTick()

    const styles = Array.from(document.querySelectorAll(`style[${ATTR_MARK}]`))
    const matched = styles.find(style => style.innerHTML.includes('.box') && style.innerHTML.includes('color:red'))

    expect(matched).toBeTruthy()
    wrapper.unmount()
  })

  it('injects style into DOM on initial client mount before microtask flush', () => {
    const theme = {} as any
    const token = { _tokenKey: 'sync-token' }

    const TestComponent = defineComponent({
      setup() {
        const info = ref({
          theme,
          token,
          path: ['.sync-box'],
        })
        useStyleRegister(info, () => ({
          '.sync-box': {
            color: 'green',
          },
        }))

        return () => h('div', { class: 'sync-box' }, 'content')
      },
    })

    const wrapper = mountWithStyleProvider(TestComponent)

    const styles = Array.from(document.querySelectorAll(`style[${ATTR_MARK}]`))
    const matched = styles.find(style => style.innerHTML.includes('.sync-box') && style.innerHTML.includes('color:green'))

    expect(matched).toBeTruthy()
    wrapper.unmount()
  })

  it('does not inject styles when mocked as server', async () => {
    const theme = {} as any
    const token = { _tokenKey: 'server-token' }

    const TestComponent = defineComponent({
      setup() {
        const info = ref({
          theme,
          token,
          path: ['.server'],
        })
        useStyleRegister(info, () => ({
          '.server': {
            color: 'blue',
          },
        }))

        return () => h('div', { class: 'server' }, 'content')
      },
    })

    const wrapper = mountWithStyleProvider(TestComponent, {
      mock: 'server',
      ssrInline: true,
    })

    await nextTick()

    // No style should be injected to document head in server mode
    expect(document.querySelector(`style[${ATTR_MARK}]`)).toBeNull()

    wrapper.unmount()
  })

  it('extract returns serialized style string with effect cache tracking', () => {
    const cacheValue: any = [
      '.box{color:red;}',
      'style-id',
      {
        'global': '.global{color:green;}',
        '@layer foo': '.layer{display:block;}',
      },
      false,
      10,
    ]

    const effectStyles: Record<string, boolean> = {}
    const result = extract(cacheValue, effectStyles)

    expect(result).toBeTruthy()
    expect(result?.[0]).toBe(10)
    expect(result?.[1]).toBe('style-id')
    expect(result?.[2]).toContain('.box{color:red;}')
    expect(result?.[2]).toContain('_effect-global')
    expect(result?.[2]).toContain('_effect-@layer foo')
    expect(effectStyles.global).toBe(true)
    expect(effectStyles['@layer foo']).toBe(true)
  })

  it('marks layer and effect style elements with cache instanceId so createCache does not migrate them to head', () => {
    const container = document.createElement('div')
    document.body.appendChild(container)

    const cacheA = createCache()
    const theme = {} as any
    const token = { _tokenKey: 'isolated-token' }
    const fadeIn = new Keyframes('antFadeIn', {
      from: { opacity: 0 },
      to: { opacity: 1 },
    })

    const TestComponent = defineComponent({
      setup() {
        const info = ref({
          theme,
          token,
          path: ['.isolated-box'],
          hashId: 'css-isolated',
          layer: {
            name: 'antd',
            dependencies: ['shared'],
          },
        })
        useStyleRegister(info, () => ({
          '.isolated-box': {
            animationName: fadeIn,
          },
        }))

        return () => h('div', { class: 'isolated-box' }, 'content')
      },
    })

    const wrapper = mountWithStyleProvider(TestComponent, {
      cache: cacheA,
      defaultCache: false,
      container,
      layer: true,
    })

    try {
      const containerStyles = Array.from(container.querySelectorAll(`style[${ATTR_MARK}]`))
      const layerStyle = containerStyles.find(el => el.getAttribute(ATTR_MARK)?.startsWith('_layer-'))
      const effectStyle = containerStyles.find(el => el.getAttribute(ATTR_MARK)?.startsWith('_effect-'))
      const mainStyle = containerStyles.find((el) => {
        const mark = el.getAttribute(ATTR_MARK) || ''
        return !mark.startsWith('_layer-') && !mark.startsWith('_effect-')
      })

      expect(layerStyle).toBeTruthy()
      expect(effectStyle).toBeTruthy()
      expect(mainStyle).toBeTruthy()
      expect((layerStyle as any)[CSS_IN_JS_INSTANCE]).toBe(cacheA.instanceId)
      expect((effectStyle as any)[CSS_IN_JS_INSTANCE]).toBe(cacheA.instanceId)
      expect((mainStyle as any)[CSS_IN_JS_INSTANCE]).toBe(cacheA.instanceId)

      // Creating a second cache in the same tick must not steal container A's styles into document.head
      const cacheB = createCache()
      expect(cacheB.instanceId).not.toBe(cacheA.instanceId)

      expect(container.contains(layerStyle!)).toBe(true)
      expect(container.contains(effectStyle!)).toBe(true)
      expect(container.contains(mainStyle!)).toBe(true)
      expect(document.head.querySelectorAll(`style[${ATTR_MARK}]`)).toHaveLength(0)

      // Removing the isolated container leaves zero leaked layer/effect styles in document.head
      wrapper.unmount()
      container.remove()
      expect(document.head.querySelectorAll(`style[${ATTR_MARK}]`)).toHaveLength(0)
    }
    finally {
      wrapper.unmount()
      container.remove()
    }
  })

  it('does not remove container effect or layer styles during createCache deduplication when head has matching hash', () => {
    const container = document.createElement('div')
    document.body.appendChild(container)

    const cacheA = createCache()
    const theme = {} as any
    const token = { _tokenKey: 'dedupe-token' }
    const pulse = new Keyframes('antPulse', {
      '0%': { opacity: 0.4 },
      '100%': { opacity: 1 },
    })

    const TestComponent = defineComponent({
      setup() {
        const info = ref({
          theme,
          token,
          path: ['.dedupe-box'],
          hashId: 'css-dedupe',
          layer: {
            name: 'antd-dedupe',
            dependencies: ['base'],
          },
        })
        useStyleRegister(info, () => ({
          '.dedupe-box': {
            animationName: pulse,
          },
        }))

        return () => h('div', { class: 'dedupe-box' }, 'content')
      },
    })

    const wrapper = mountWithStyleProvider(TestComponent, {
      cache: cacheA,
      defaultCache: false,
      container,
      layer: true,
    })

    const headEffectClone = document.createElement('style')
    const headLayerClone = document.createElement('style')
    try {
      const containerEffect = container.querySelector(`style[${ATTR_MARK}^="_effect-"]`)!
      const containerLayer = container.querySelector(`style[${ATTR_MARK}^="_layer-"]`)!
      expect(containerEffect).toBeTruthy()
      expect(containerLayer).toBeTruthy()

      headEffectClone.setAttribute(ATTR_MARK, containerEffect.getAttribute(ATTR_MARK)!)
      headLayerClone.setAttribute(ATTR_MARK, containerLayer.getAttribute(ATTR_MARK)!)
      document.head.appendChild(headEffectClone)
      document.head.appendChild(headLayerClone)

      createCache()

      expect(container.contains(containerEffect)).toBe(true)
      expect(container.contains(containerLayer)).toBe(true)
    }
    finally {
      wrapper.unmount()
      container.remove()
      headEffectClone.remove()
      headLayerClone.remove()
    }
  })

  it('still migrates unmarked SSR inline effect styles in document.body to document.head on createCache', () => {
    const ssrInlineStyle = document.createElement('style')
    ssrInlineStyle.setAttribute(ATTR_MARK, '_effect-ssrFade')
    ssrInlineStyle.textContent = '@keyframes ssrFade{from{opacity:0}to{opacity:1}}'
    document.body.appendChild(ssrInlineStyle)

    try {
      const cache = createCache()
      expect(document.head.contains(ssrInlineStyle)).toBe(true)
      expect((ssrInlineStyle as any)[CSS_IN_JS_INSTANCE]).toBe(cache.instanceId)
    }
    finally {
      ssrInlineStyle.remove()
    }
  })
})
