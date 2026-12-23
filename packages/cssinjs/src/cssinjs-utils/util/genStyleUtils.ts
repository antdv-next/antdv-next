import type { ComputedRef, Ref } from 'vue'
import type { GeneratedCSSVar } from '../../hooks/useCSSVarRegister'
import type { GlobalCacheEntry } from '../../hooks/useGlobalCache'
import type { GeneratedStyle, StyleRegisterInfo } from '../../hooks/useStyleRegister'
import type { AbstractCalculator, CSSInterpolation, CSSObject, TokenType } from '../../index'
import type { UseCSP } from '../hooks/useCSP'
import type { UsePrefix } from '../hooks/usePrefix'

import type { UseToken, UseTokenReturn } from '../hooks/useToken'
import type {
  ComponentTokenKey,
  GlobalTokenWithComponent,
  TokenMap,
  TokenMapKey,
} from '../interface'
import { computed, defineComponent, effectScope } from 'vue'

import {
  createCSSVarRegister,
  createStyleRegister,
  genCalc,
  token2CSSVar,
  useSharedCacheEntries,
  useStyleContext,
} from '../../index'
import { createGenerateMemo, getContentHash } from '../../util/generateMemo'
import useUniqueMemo from '../_util/hooks/useUniqueMemo'
import useDefaultCSP from '../hooks/useCSP'

import getComponentToken from './getComponentToken'
import getCompVarPrefix from './getCompVarPrefix'
import getDefaultComponentToken from './getDefaultComponentToken'
import genMaxMin from './maxmin'
import statisticToken, { merge as mergeToken } from './statistic'

type LayerConfig = StyleRegisterInfo['layer']

export interface StyleInfo {
  hashId: string
  prefixCls: string
  rootPrefixCls: string
  iconPrefixCls: string
}

export interface CSSUtil {
  calc: (number: any) => AbstractCalculator
  max: (...values: (number | string)[]) => number | string
  min: (...values: (number | string)[]) => number | string
}

export type TokenWithCommonCls<T> = T & {
  /** Wrap component class with `.` prefix */
  componentCls: string
  /** Origin prefix which do not have `.` prefix */
  prefixCls: string
  /** Wrap icon class with `.` prefix */
  iconCls: string
  /** Wrap ant prefixCls class with `.` prefix */
  antCls: string
} & CSSUtil

export type FullToken<
  CompTokenMap extends TokenMap,
  AliasToken extends TokenType,
  C extends TokenMapKey<CompTokenMap>,
> = TokenWithCommonCls<GlobalTokenWithComponent<CompTokenMap, AliasToken, C>>

export type GenStyleFn<
  CompTokenMap extends TokenMap,
  AliasToken extends TokenType,
  C extends TokenMapKey<CompTokenMap>,
> = (token: FullToken<CompTokenMap, AliasToken, C>, info: StyleInfo) => CSSInterpolation

export type GetDefaultTokenFn<
  CompTokenMap extends TokenMap,
  AliasToken extends TokenType,
  C extends TokenMapKey<CompTokenMap>,
> = (token: AliasToken & Partial<CompTokenMap[C]>) => CompTokenMap[C]

export type GetDefaultToken<
  CompTokenMap extends TokenMap,
  AliasToken extends TokenType,
  C extends TokenMapKey<CompTokenMap>,
> = null | CompTokenMap[C] | GetDefaultTokenFn<CompTokenMap, AliasToken, C>

export interface SubStyleComponentProps {
  prefixCls: string
  rootCls?: string
}

export interface CSSVarRegisterProps {
  rootCls: string
  component: string
  cssVar: {
    prefix?: string
    key?: string
  }
}

interface GetResetStylesConfig {
  prefix: ReturnType<UsePrefix>
  csp: ReturnType<UseCSP>
}

export type GetResetStyles<AliasToken extends TokenType> = (token: AliasToken, config?: GetResetStylesConfig) => CSSInterpolation

export type GetCompUnitless<CompTokenMap extends TokenMap, AliasToken extends TokenType> = <
  C extends TokenMapKey<CompTokenMap>,
>(
  component: C | [C, string],
) => Partial<Record<ComponentTokenKey<CompTokenMap, AliasToken, C>, boolean>>

/**
 * `cssVar.key` only depends on the (shared) cssVar ref, so derive it once per
 * ref instead of once per component instance.
 */
const cssVarKeyCache = new WeakMap<object, ComputedRef<string | undefined>>()

function getCssVarKeyRef(cssVar: Ref<{ key?: string } | undefined> | undefined) {
  if (!cssVar) {
    return computed(() => undefined)
  }
  let keyRef = cssVarKeyCache.get(cssVar)
  if (!keyRef) {
    keyRef = effectScope(true).run(() => computed(() => cssVar.value?.key))!
    cssVarKeyCache.set(cssVar, keyRef)
  }
  return keyRef
}

type CacheEntries = GlobalCacheEntry<any>[]

const NO_REF = {}

/**
 * Share the cache entries of a style hook between all component instances that use the same
 * providers and the same class names. `scope` holds the refs from the providers: the entries
 * live exactly as long as those.
 */
function createEntriesStore() {
  const root = new WeakMap<object, any>()
  return (scope: (object | undefined)[], key: string, create: () => CacheEntries): CacheEntries => {
    let level = root
    scope.forEach((ref, index) => {
      let next = level.get(ref ?? NO_REF)
      if (!next) {
        next = index === scope.length - 1 ? new Map() : new WeakMap()
        level.set(ref ?? NO_REF, next)
      }
      level = next
    })
    const byKey = level as unknown as Map<string, CacheEntries>
    let entries = byKey.get(key)
    if (!entries) {
      // Detached: the entries must outlive the component that happens to create them first
      entries = effectScope(true).run(create)!
      byKey.set(key, entries)
    }
    return entries
  }
}

/**
 * Reads the refs of a component instance when the getter runs.
 *
 * Keep this outside of the functions that create the shared entries. Closures from one scope
 * share everything any of them captures, so an entry would keep the refs, and with them the
 * whole component, of the instance that created it.
 */
function bindGetter<A, B, R>(lookup: (a: A, b: B) => R, a: Ref<A>, b?: Ref<B>): () => R {
  return () => lookup(a.value, b?.value as B)
}

function genStyleUtils<
  CompTokenMap extends TokenMap,
  AliasToken extends TokenType,
  DesignToken extends TokenType,
>(config: {
  usePrefix: UsePrefix
  useToken: UseToken<CompTokenMap, AliasToken, DesignToken>
  useCSP?: UseCSP
  getResetStyles?: GetResetStyles<AliasToken>
  getCommonStyle?: (
    token: AliasToken,
    componentPrefixCls: string,
    rootCls?: string,
    resetFont?: boolean,
  ) => CSSObject
  getCompUnitless?: GetCompUnitless<CompTokenMap, AliasToken>
  layer?: LayerConfig
}) {
  // Dependency inversion for preparing basic config.
  const {
    useCSP = useDefaultCSP,
    useToken,
    usePrefix,
    getResetStyles,
    getCommonStyle,
    getCompUnitless,
  } = config

  type TokenResult = UseTokenReturn<CompTokenMap, AliasToken, DesignToken>

  // The reset style is the same for every component.
  const resetStyleMemo = createGenerateMemo<GeneratedStyle>()

  /** `undefined` when the token has no key to tell its content. */
  function getTokenDeps({ token, realToken, cssVar }: TokenResult) {
    const tokenKey = realToken?.value?._tokenKey
    return tokenKey
      ? [tokenKey, getContentHash(realToken.value!), getContentHash(token.value), cssVar?.value?.prefix]
      : undefined
  }

  function genStyleHooks<C extends TokenMapKey<CompTokenMap>>(
    component: C | [C, string],
    styleFn: GenStyleFn<CompTokenMap, AliasToken, C>,
    getDefaultToken?: GetDefaultToken<CompTokenMap, AliasToken, C>,
    options?: {
      resetStyle?: boolean
      resetFont?: boolean
      deprecatedTokens?: [
        ComponentTokenKey<CompTokenMap, AliasToken, C>,
        ComponentTokenKey<CompTokenMap, AliasToken, C>,
      ][]
      /**
       * Component tokens that do not need unit.
       */
      unitless?: Partial<Record<ComponentTokenKey<CompTokenMap, AliasToken, C>, boolean>>
      /**
       * Only use component style in client side. Ignore in SSR.
       */
      clientOnly?: boolean
      /**
       * Set order of component style.
       * @default -999
       */
      order?: number
      /**
       * Whether generate styles
       * @default true
       */
      injectStyle?: boolean
      /**
       * Extra prefixCls to inject CSS variables.
       *
       * @example
       * ```typescript
       * {
       *   extraCssVarPrefixCls: ['my-comp-compact', 'my-comp-large']
       * }
       * // or
       * {
       *   extraCssVarPrefixCls: ({ prefixCls, rootCls }) => [`${prefixCls}-container`]
       * }
       * ```
       */
      extraCssVarPrefixCls?:
        | string[]
        | ((info: { prefixCls: string, rootCls: string }) => string[])
    },
  ) {
    const componentName = Array.isArray(component) ? component[0] : component

    function prefixToken(key: string) {
      return `${String(componentName)}${key.slice(0, 1).toUpperCase()}${key.slice(1)}`
    }

    // Fill unitless
    let compUnitless: any
    const getMergedUnitless = () => {
      if (!compUnitless) {
        const originUnitless = options?.unitless || {}

        const originCompUnitless
          = typeof getCompUnitless === 'function' ? getCompUnitless(component) : {}

        compUnitless = {
          ...originCompUnitless,
          [prefixToken('zIndexPopup')]: true,
        }
        Object.keys(originUnitless).forEach((key) => {
          compUnitless[prefixToken(key)]
            = originUnitless[key as keyof ComponentTokenKey<CompTokenMap, AliasToken, C>]
        })
      }
      return compUnitless
    }

    // Options
    const mergedOptions = {
      ...options,
      // Only read while generating styles. Keep it lazy since some components
      // create their hooks once per instance.
      get unitless() {
        return getMergedUnitless()
      },
      prefixToken,
    }

    // Hooks
    const useStyleEntries = genStyleEntries(component, styleFn, getDefaultToken, mergedOptions)

    const useCSSVarEntries = genCSSVarEntries(componentName, getDefaultToken, mergedOptions)

    return (
      prefixCls: Ref<string>,
      rootCls: Ref<string | undefined> = prefixCls,
      // Resolve the token once and share it between the style and the CSS var hook.
      tokenResult: TokenResult = useToken(),
    ) => {
      const getStyleEntries = useStyleEntries(prefixCls, rootCls, tokenResult)

      const extraPrefixCls = options?.extraCssVarPrefixCls
      const getCSSVarEntries = useCSSVarEntries(
        extraPrefixCls
          ? computed(() => {
              // Resolve function type to get dynamic extra prefix
              const resolvedExtraPrefixCls = typeof extraPrefixCls === 'function'
                ? extraPrefixCls({ prefixCls: prefixCls.value, rootCls: rootCls.value! })
                : extraPrefixCls

              return resolvedExtraPrefixCls?.length
                ? [rootCls.value!, ...resolvedExtraPrefixCls]
                : rootCls.value
            })
          : rootCls,
        tokenResult,
      )

      useSharedCacheEntries(() => [...getStyleEntries(), ...getCSSVarEntries()])

      return [tokenResult.hashId!, getCssVarKeyRef(tokenResult.cssVar)] as const
    }
  }

  function genCSSVarEntries<C extends TokenMapKey<CompTokenMap>>(
    component: C,
    getDefaultToken: GetDefaultToken<CompTokenMap, AliasToken, C> | undefined,
    options: {
      unitless?: Partial<Record<ComponentTokenKey<CompTokenMap, AliasToken, C>, boolean>>
      ignore?: Partial<Record<keyof AliasToken, boolean>>
      deprecatedTokens?: [
        ComponentTokenKey<CompTokenMap, AliasToken, C>,
        ComponentTokenKey<CompTokenMap, AliasToken, C>,
      ][]
      injectStyle?: boolean
      prefixToken: (key: string) => string
    },
  ) {
    const { prefixToken, ignore } = options
    const cssVarMemo = createGenerateMemo<GeneratedCSSVar<any, any>>()
    const getSharedEntries = createEntriesStore()

    return (rootCls: Ref<string | string[] | undefined>, tokenResult: TokenResult) => {
      const { cssVar, realToken } = tokenResult
      const csp = useCSP()
      const styleContext = useStyleContext()

      const createEntries = (scope: string | string[] | undefined) => [createCSSVarRegister(
        styleContext,
        computed(() => {
          const _cssVar = cssVar!.value!
          return {
            path: [component],
            prefix: _cssVar?.prefix,
            key: _cssVar.key,
            get unitless() {
              return options.unitless
            },
            ignore,
            token: realToken?.value,
            scope,
            nonce: () => csp.value.nonce!,
          } as any
        }),
        () => {
          const defaultToken = getDefaultComponentToken<CompTokenMap, AliasToken, C>(
            component,
            realToken!.value!,
            getDefaultToken as any,
          )
          const componentToken = getComponentToken<CompTokenMap, AliasToken, C>(
            component,
            realToken!.value!,
            defaultToken as any,
            {
              deprecatedTokens: options?.deprecatedTokens,
            },
          )
          if (defaultToken) {
            Object.keys(defaultToken).forEach((key) => {
              componentToken[prefixToken(key)] = componentToken[key]
              delete componentToken[key]
            })
          }
          return componentToken
        },
        {
          memo: cssVarMemo,
          getDeps: () => getTokenDeps(tokenResult),
        },
      )]

      return bindGetter((scope: string | string[] | undefined) => getSharedEntries(
        [styleContext, csp, cssVar, realToken],
        Array.isArray(scope) ? scope.join('@@') : String(scope),
        () => createEntries(scope),
      ), rootCls)
    }
  }

  /** Returns a hook that resolves the style entries of a component, without holding a reference to them */
  function genStyleEntries<C extends TokenMapKey<CompTokenMap>>(
    componentName: C | [C, string],
    styleFn: GenStyleFn<CompTokenMap, AliasToken, C>,
    getDefaultToken?: GetDefaultToken<CompTokenMap, AliasToken, C>,
    options: {
      resetStyle?: boolean
      resetFont?: boolean
      // Deprecated token key map [["oldTokenKey", "newTokenKey"], ["oldTokenKey", "newTokenKey"]]
      deprecatedTokens?: [
        ComponentTokenKey<CompTokenMap, AliasToken, C>,
        ComponentTokenKey<CompTokenMap, AliasToken, C>,
      ][]
      /**
       * Only use component style in client side. Ignore in SSR.
       */
      clientOnly?: boolean
      /**
       * Set order of component style. Default is -999.
       */
      order?: number
      injectStyle?: boolean
      unitless?: Partial<Record<ComponentTokenKey<CompTokenMap, AliasToken, C>, boolean>>
    } = {},
  ) {
    const cells = (
      Array.isArray(componentName) ? componentName : [componentName, componentName]
    ) as [C, string]

    const [component] = cells
    const concatComponent = cells.join('-')

    const mergedLayer = config.layer || {
      name: 'antd',
    }

    const styleMemo = createGenerateMemo<GeneratedStyle>()
    const getSharedEntries = createEntriesStore()

    return (
      prefixClsRef: Ref<string>,
      rootClsRef: Ref<string | undefined> | undefined,
      tokenResult: TokenResult,
    ): (() => CacheEntries) => {
      const { theme, hashId, token, realToken, cssVar, zeroRuntime } = tokenResult

      // Update of `disabledRuntimeStyle` would cause React hook error, so read it once and never update.
      if (zeroRuntime?.value) {
        return () => []
      }

      const prefix = usePrefix()
      const csp = useCSP()
      const styleContext = useStyleContext()

      const type = 'css'

      // Use unique memo to share the result across all instances
      const getCalc = () => useUniqueMemo(() => {
        const unitlessCssVar = new Set<string>()
        Object.keys(options.unitless || {}).forEach((key) => {
          // Some component proxy the AliasToken (e.g. Image) and some not (e.g. Modal)
          // We should both pass in `unitlessCssVar` to make sure the CSSVar can be unitless.
          unitlessCssVar.add(token2CSSVar(key, cssVar?.value?.prefix))
          unitlessCssVar.add(token2CSSVar(key, getCompVarPrefix(component, cssVar?.value?.prefix)))
        })

        return genCalc(type, unitlessCssVar)
      }, [type, component, cssVar?.value?.prefix])

      const { max, min } = genMaxMin(type)

      // Shared config
      const getSharedConfig = () => ({
        theme: theme?.value,
        token: token.value,
        hashId: hashId?.value,
        nonce: () => csp.value.nonce!,
        clientOnly: options.clientOnly,
        layer: mergedLayer,

        // antd is always at top of styles
        order: options.order || -999,
      })

      const createEntries = (prefixCls: string, rootCls: string | undefined) => {
        const entries: CacheEntries = []
        // This if statement is safe, as it will only be used if the generator has the function. It's not dynamic.
        if (typeof getResetStyles === 'function') {
          // Generate style for all need reset tags.
          entries.push(createStyleRegister(
            styleContext,
            computed(() => ({
              ...getSharedConfig(),
              clientOnly: false,
              path: ['Shared', prefix.value?.rootPrefixCls],
            } as any)),
            () => getResetStyles(
              token.value,
              {
                prefix,
                csp,
              },
            ),
            {
              memo: resetStyleMemo,
              getDeps: () => {
                const deps = getTokenDeps(tokenResult)
                const { rootPrefixCls, iconPrefixCls } = prefix.value
                return deps && [...deps, rootPrefixCls, iconPrefixCls, csp.value.nonce]
              },
            },
          ))
        }
        entries.push(createStyleRegister(
          styleContext,
          computed(() => {
            return {
              ...getSharedConfig(),
              path: [concatComponent, prefixCls, prefix.value.iconPrefixCls],
            } as any
          }),
          () => {
            if (options.injectStyle === false) {
              return []
            }

            const { token: proxyToken, flush } = statisticToken(token.value)
            const tokenForCalc = realToken?.value || proxyToken
            const defaultComponentToken = getDefaultComponentToken<CompTokenMap, AliasToken, C>(
              component,
              tokenForCalc,
              getDefaultToken as any,
            )

            const componentCls = `.${prefixCls}`
            const componentToken = getComponentToken<CompTokenMap, AliasToken, C>(
              component,
              tokenForCalc,
              defaultComponentToken as any,
              { deprecatedTokens: options.deprecatedTokens },
            )

            // A new object: `defaultComponentToken` may be the object given by the
            // caller, which also provides the values of the CSS variables.
            const componentVarToken: Record<string, string> = {}
            if (defaultComponentToken && typeof defaultComponentToken === 'object') {
              Object.keys(defaultComponentToken).forEach((key) => {
                componentVarToken[key] = `var(${token2CSSVar(
                  key,
                  getCompVarPrefix(component, cssVar?.value?.prefix),
                )})`
              })
            }
            const mergedToken = mergeToken<any>(
              proxyToken,
              {
                componentCls,
                prefixCls,
                iconCls: `.${prefix.value.iconPrefixCls}`,
                antCls: `.${prefix.value.rootPrefixCls}`,
                calc: getCalc(),
                max,
                min,
              },
              componentVarToken,
            )

            const styleInterpolation = styleFn(mergedToken, {
              hashId: hashId!.value!,
              prefixCls,
              rootPrefixCls: prefix.value.rootPrefixCls,
              iconPrefixCls: prefix.value.iconPrefixCls,
            })
            flush(component, componentToken)
            const commonStyle
              = typeof getCommonStyle === 'function'
                ? getCommonStyle(mergedToken, prefixCls, rootCls, options.resetFont)
                : null
            return [options.resetStyle === false ? null : commonStyle, styleInterpolation]
          },
          {
            memo: styleMemo,
            getDeps: () => {
              const deps = getTokenDeps(tokenResult)
              const { rootPrefixCls, iconPrefixCls } = prefix.value
              return deps && [...deps, rootPrefixCls, iconPrefixCls, prefixCls, rootCls]
            },
          },
        ))
        return entries
      }

      return bindGetter((prefixCls: string, rootCls: string | undefined) => getSharedEntries(
        [styleContext, prefix, csp, theme, token, realToken, hashId, cssVar],
        `${prefixCls}|${rootCls}`,
        () => createEntries(prefixCls, rootCls),
      ), prefixClsRef, rootClsRef)
    }
  }

  function genComponentStyleHook<C extends TokenMapKey<CompTokenMap>>(
    componentName: C | [C, string],
    styleFn: GenStyleFn<CompTokenMap, AliasToken, C>,
    getDefaultToken?: GetDefaultToken<CompTokenMap, AliasToken, C>,
    options: {
      resetStyle?: boolean
      resetFont?: boolean
      // Deprecated token key map [["oldTokenKey", "newTokenKey"], ["oldTokenKey", "newTokenKey"]]
      deprecatedTokens?: [
        ComponentTokenKey<CompTokenMap, AliasToken, C>,
        ComponentTokenKey<CompTokenMap, AliasToken, C>,
      ][]
      /**
       * Only use component style in client side. Ignore in SSR.
       */
      clientOnly?: boolean
      /**
       * Set order of component style. Default is -999.
       */
      order?: number
      injectStyle?: boolean
      unitless?: Partial<Record<ComponentTokenKey<CompTokenMap, AliasToken, C>, boolean>>
    } = {},
  ) {
    const useStyleEntries = genStyleEntries(componentName, styleFn, getDefaultToken, options)

    // Return new style hook
    return (
      prefixCls: Ref<string>,
      rootCls?: Ref<string | undefined>,
      tokenResult: TokenResult = useToken(),
    ) => {
      useSharedCacheEntries(useStyleEntries(prefixCls, rootCls, tokenResult))
      return tokenResult.hashId!
    }
  }

  function genSubStyleComponent<C extends TokenMapKey<CompTokenMap>>(
    componentName: C | [C, string],
    styleFn: GenStyleFn<CompTokenMap, AliasToken, C>,
    getDefaultToken?: GetDefaultToken<CompTokenMap, AliasToken, C>,
    options: {
      resetStyle?: boolean
      resetFont?: boolean
      // Deprecated token key map [["oldTokenKey", "newTokenKey"], ["oldTokenKey", "newTokenKey"]]
      deprecatedTokens?: [
        ComponentTokenKey<CompTokenMap, AliasToken, C>,
        ComponentTokenKey<CompTokenMap, AliasToken, C>,
      ][]
      /**
       * Only use component style in client side. Ignore in SSR.
       */
      clientOnly?: boolean
      /**
       * Set order of component style. Default is -999.
       */
      order?: number
      injectStyle?: boolean
      unitless?: Partial<Record<ComponentTokenKey<CompTokenMap, AliasToken, C>, boolean>>
    } = {},
  ) {
    const useStyle = genComponentStyleHook(componentName, styleFn, getDefaultToken, {
      resetStyle: false,

      // Sub Style should default after root one
      order: -998,
      ...options,
    })

    return defineComponent({
      props: {
        prefixCls: String,
        rootCls: String,
      },
      setup(props) {
        useStyle(computed(() => props.prefixCls!), computed(() => props.rootCls ?? props.prefixCls))
        return () => {
          return null
        }
      },
      name: `SubStyle_${String(
        Array.isArray(componentName) ? componentName.join('.') : componentName,
      )}`,
    })
  }

  return { genStyleHooks, genSubStyleComponent, genComponentStyleHook }
}

export default genStyleUtils
