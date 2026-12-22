import type { ComputedRef, Ref, UnwrapRef } from 'vue'
import type { GeneratedCSSVar } from '../../hooks/useCSSVarRegister'
import type { GeneratedStyle } from '../../hooks/useStyleRegister'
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

import { genCalc, token2CSSVar, useCSSVarRegister, useStyleRegister } from '../../index'
import { createGenerateMemo, getContentHash } from '../../util/generateMemo'
import useUniqueMemo from '../_util/hooks/useUniqueMemo'
import useDefaultCSP from '../hooks/useCSP'

import getComponentToken from './getComponentToken'
import getCompVarPrefix from './getCompVarPrefix'
import getDefaultComponentToken from './getDefaultComponentToken'
import genMaxMin from './maxmin'
import statisticToken, { merge as mergeToken } from './statistic'

type LayerConfig = UnwrapRef<Parameters<typeof useStyleRegister>[0]>['layer']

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
    const useStyle = genComponentStyleHook(component, styleFn, getDefaultToken, mergedOptions)

    const useCSSVar = genCSSVarRegister(componentName, getDefaultToken, mergedOptions)

    return (
      prefixCls: Ref<string>,
      rootCls: Ref<string | undefined> = prefixCls,
      // Resolve the token once and share it between the style and the CSS var hook.
      tokenResult: TokenResult = useToken(),
    ) => {
      const hashId = useStyle(prefixCls, rootCls, tokenResult)

      const extraPrefixCls = options?.extraCssVarPrefixCls
      const cssVarCls = useCSSVar(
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

      return [hashId, cssVarCls] as const
    }
  }

  function genCSSVarRegister<C extends TokenMapKey<CompTokenMap>>(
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

    return (rootCls: Ref<string | string[] | undefined>, tokenResult: TokenResult = useToken()) => {
      const { cssVar, realToken } = tokenResult
      const csp = useCSP()
      useCSSVarRegister(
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
            scope: rootCls.value,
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
      )

      return getCssVarKeyRef(cssVar)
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
    const cells = (
      Array.isArray(componentName) ? componentName : [componentName, componentName]
    ) as [C, string]

    const [component] = cells
    const concatComponent = cells.join('-')

    const mergedLayer = config.layer || {
      name: 'antd',
    }

    const styleMemo = createGenerateMemo<GeneratedStyle>()

    // Return new style hook
    return (
      prefixCls: Ref<string>,
      rootCls?: Ref<string | undefined>,
      tokenResult: TokenResult = useToken(),
    ) => {
      const { theme, hashId, token, realToken, cssVar, zeroRuntime } = tokenResult

      // Update of `disabledRuntimeStyle` would cause React hook error, so read it once and never update.
      if (zeroRuntime?.value) {
        return hashId!
      }

      const prefix = usePrefix()
      const csp = useCSP()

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

      // This if statement is safe, as it will only be used if the generator has the function. It's not dynamic.
      if (typeof getResetStyles === 'function') {
        // Generate style for all need reset tags.
        useStyleRegister(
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
        )
      }
      useStyleRegister(
        computed(() => {
          return {
            ...getSharedConfig(),
            path: [concatComponent, prefixCls.value, prefix.value.iconPrefixCls],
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

          const componentCls = `.${prefixCls.value}`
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
              prefixCls: prefixCls.value,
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
            prefixCls: prefixCls.value,
            rootPrefixCls: prefix.value.rootPrefixCls,
            iconPrefixCls: prefix.value.iconPrefixCls,
          })
          flush(component, componentToken)
          const commonStyle
            = typeof getCommonStyle === 'function'
              ? getCommonStyle(mergedToken, prefixCls.value, rootCls?.value, options.resetFont)
              : null
          return [options.resetStyle === false ? null : commonStyle, styleInterpolation]
        },
        {
          memo: styleMemo,
          getDeps: () => {
            const deps = getTokenDeps(tokenResult)
            const { rootPrefixCls, iconPrefixCls } = prefix.value
            return deps && [...deps, rootPrefixCls, iconPrefixCls, prefixCls.value, rootCls?.value]
          },
        },
      )

      return hashId!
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
