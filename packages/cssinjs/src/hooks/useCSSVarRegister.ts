import type { Ref } from 'vue'
import type { StyleContextProps } from '../StyleContext'
import type { Nonce } from '../util'
import type { TokenWithCSSVar } from '../util/css-variables'
import type { RegisterMemo } from '../util/generateMemo'
import type { ExtractStyle, OnCacheRemove } from './useGlobalCache'
import canUseDom from '@v-c/util/dist/Dom/canUseDom'
import { removeCSS, updateCSS } from '@v-c/util/dist/Dom/dynamicCSS'
import { computed } from 'vue'
import { collectStyleText } from '../ssr/styleCollector'
import { ATTR_MARK, ATTR_TOKEN, CSS_IN_JS_INSTANCE, useStyleContext } from '../StyleContext'
import { injectCSPNonce, isClientSide, toStyleStr } from '../util'
import { transformToken } from '../util/css-variables'
import { canGenerateMemo } from '../util/generateMemo'
import { createGlobalCache, useGlobalCacheEntry } from './useGlobalCache'
import { uniqueHash } from './useStyleRegister'

export const CSS_VAR_PREFIX = 'cssVar'

export type GeneratedCSSVar<V, T extends Record<string, V> = Record<string, V>> = [
    cssVarToken: TokenWithCSSVar<V, T>,
    cssVarStr: string,
    styleId: string,
]

export type CSSVarCacheValue<V, T extends Record<string, V> = Record<string, V>> = [
  ...GeneratedCSSVar<V, T>,
    cssVarKey: string,
]

export interface CSSVarRegisterConfig {
  path: string[]
  key: string
  prefix?: string
  unitless?: Record<string, boolean>
  ignore?: Record<string, boolean>
  preserve?: Record<string, boolean>
  scope?: string | string[]
  token: any
  hashId?: string
  nonce?: Nonce
}

// Module-level on purpose: see `OnCacheRemove` in useGlobalCache.ts.
const removeCSSVarCache: OnCacheRemove<CSSVarCacheValue<any>> = (cacheValue, _fromHMR, context) => {
  const [, , styleId] = cacheValue
  if (isClientSide) {
    removeCSS(styleId, { mark: ATTR_MARK, attachTo: context.container })
  }
}

export const extract: ExtractStyle<CSSVarCacheValue<any>> = (
  cache,
  _effectStyles,
  options,
) => {
  const [, styleStr, styleId, cssVarKey] = cache
  const { plain } = options || {}

  if (!styleStr) {
    return null
  }

  const order = -999

  // ====================== Style ======================
  // Used for rc-util
  const sharedAttrs = {
    'data-vc-order': 'prependQueue',
    'data-vc-priority': `${order}`,
  }

  const styleText = toStyleStr(
    styleStr,
    cssVarKey,
    styleId,
    sharedAttrs,
    plain,
  )

  return [order, styleId, styleText]
}

export default function useCSSVarRegister<V, T extends Record<string, V>>(
  config: Ref<CSSVarRegisterConfig>,
  fn: () => T,
  /** @private Internal usage. */
  registerMemo?: RegisterMemo<GeneratedCSSVar<V, T>>,
) {
  return useGlobalCacheEntry(createCSSVarRegister<V, T>(useStyleContext(), config, fn, registerMemo))
}

/** The CSS variable entry without the binding to a component, so instances can share one. */
export function createCSSVarRegister<V, T extends Record<string, V>>(
  styleContext: Ref<StyleContextProps>,
  config: Ref<CSSVarRegisterConfig>,
  fn: () => T,
  /** @private Internal usage. */
  registerMemo?: RegisterMemo<GeneratedCSSVar<V, T>>,
) {
  const stylePath = computed<any[]>(() => {
    const { key, scope, token } = config.value
    const tokenKey = token?._tokenKey
    const scopeKey = Array.isArray(scope) ? scope.join('@@') : scope
    return [
      ...config.value.path,
      key,
      scopeKey,
      tokenKey,
    ]
  })

  return createGlobalCache<CSSVarCacheValue<V, T>>(
    styleContext,
    CSS_VAR_PREFIX,
    stylePath,
    () => {
      const { key, prefix, unitless, ignore, preserve, hashId, scope } = config.value
      const context = styleContext.value
      const hashPriority = context.hashPriority!
      const generate = (): GeneratedCSSVar<V, T> => {
        const originToken = fn()
        const [mergedToken, cssVarsStr] = transformToken<V, T>(originToken, key, {
          prefix,
          unitless,
          ignore,
          preserve,
          scope,
          hashPriority,
          hashCls: hashId,
        })
        const styleId = uniqueHash(stylePath.value, cssVarsStr)
        return [mergedToken, cssVarsStr, styleId]
      }

      const deps = canGenerateMemo(context) ? registerMemo?.getDeps() : undefined
      const generated = deps
        ? registerMemo!.memo(
            context.cache,
            JSON.stringify([stylePath.value, prefix, hashId, hashPriority, deps]),
            generate,
          )
        : generate()

      return [...generated, key]
    },
    removeCSSVarCache,
    (cacheValue) => {
      const [, cssVarsStr, styleId] = cacheValue
      if (!canUseDom()) {
        const extracted = extract(cacheValue, {}, { plain: false })
        if (extracted) {
          const [, , styleText] = extracted
          collectStyleText(styleText)
        }
        return
      }
      if (!cssVarsStr) {
        return
      }

      const context = styleContext.value
      let mergedCSSConfig: Parameters<typeof updateCSS>[2] = {
        mark: ATTR_MARK,
        prepend: 'queue',
        attachTo: context.container,
        priority: -999,
      }

      mergedCSSConfig = injectCSPNonce(mergedCSSConfig, config.value.nonce)

      const style = updateCSS(cssVarsStr, styleId, mergedCSSConfig)

      ;(style as any)[CSS_IN_JS_INSTANCE] = context.cache.instanceId
      // Used for `useCacheToken` to remove on batch when token removed
      style.setAttribute(ATTR_TOKEN, config.value.key)
    },
  )
}
