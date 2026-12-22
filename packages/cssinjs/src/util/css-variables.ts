import type { HashPriority } from '../StyleContext'
import { where } from '../util'

export function token2CSSVar(token: string, prefix = '') {
  return `--${prefix ? `${prefix}-` : ''}${token}`
    .replace(/([a-z0-9])([A-Z])/g, '$1-$2')
    .replace(/([A-Z]+)([A-Z][a-z0-9]+)/g, '$1-$2')
    .replace(/([a-z])([A-Z0-9])/g, '$1-$2')
    .toLowerCase()
}

interface CSSVarSelectorOptions {
  scope?: string | string[]
  hashCls?: string
  hashPriority?: HashPriority
}

export function getCSSVarSelector(hashId: string, options: CSSVarSelectorOptions = {}) {
  const { hashCls, hashPriority = 'low', scope } = options
  const baseSelector = `${where({ hashCls, hashPriority })}.${hashId}`
  const scopes = (Array.isArray(scope) ? scope : [scope]).filter(Boolean) as string[]
  return scopes.length
    ? scopes.map(scopeName => `${baseSelector}.${scopeName}`).join(', ')
    : baseSelector
}

export function serializeCSSVar<T extends Record<string, any>>(cssVars: T, hashId: string, options?: CSSVarSelectorOptions) {
  if (!Object.keys(cssVars).length) {
    return ''
  }

  return `${getCSSVarSelector(hashId, options)}{${Object.entries(cssVars)
    .map(([key, value]) => `${key}:${value};`)
    .join('')}}`
}

export type TokenWithCSSVar<
  V,
  T extends Record<string, V> = Record<string, V>,
> = {
  [key in keyof T]?: string | V;
}

export function transformToken<
  V,
  T extends Record<string, V> = Record<string, V>,
>(token: T, themeKey: string, config?: {
  prefix?: string
  ignore?: {
    [key in keyof T]?: boolean;
  }
  unitless?: {
    [key in keyof T]?: boolean;
  }
  preserve?: {
    [key in keyof T]?: boolean;
  }
  scope?: string | string[]
  hashCls?: string
  hashPriority?: HashPriority
}): [TokenWithCSSVar<V, T>, string] {
  const {
    hashCls,
    hashPriority = 'low',
    prefix,
    unitless,
    ignore,
    preserve,
  } = config || {}
  const cssVars: Record<string, string> = {}
  const result: TokenWithCSSVar<V, T> = {}
  Object.entries(token).forEach(([key, value]) => {
    if (preserve?.[key]) {
      result[key as keyof T] = value
    }
    else if (
      (typeof value === 'string' || typeof value === 'number')
      && !ignore?.[key]
    ) {
      const cssVar = token2CSSVar(key, prefix)
      cssVars[cssVar]
        = typeof value === 'number' && !unitless?.[key]
          ? `${value}px`
          : String(value)
      result[key as keyof T] = `var(${cssVar})`
    }
  })
  return [
    result,
    serializeCSSVar(cssVars, themeKey, {
      scope: config?.scope,
      hashCls,
      hashPriority,
    }),
  ]
}
