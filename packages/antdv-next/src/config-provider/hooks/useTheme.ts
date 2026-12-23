import type { Ref } from 'vue'
import type { OverrideToken } from '../../theme/interface'
import type { ThemeConfig } from '../context.ts'
import { isEqual } from 'es-toolkit'
import { computed } from 'vue'
import { defaultConfig } from '../../theme/context.ts'
import useThemeKey from './useThemeKey.ts'

function copyAlgorithm<T extends { algorithm?: unknown }>(config: T): T {
  if (Array.isArray(config.algorithm)) {
    config.algorithm = [...config.algorithm]
  }
  return config
}

export function useTheme(
  theme?: Ref<ThemeConfig | undefined>,
  parentTheme?: Ref<ThemeConfig | undefined>,
  config?: Ref<{
    prefixCls?: string
  }>,
) {
  const themeConfig = computed(() => theme?.value ?? {})
  const parentThemeConfig = computed<ThemeConfig>(() => {
    if (themeConfig.value.inherit === false || !parentTheme?.value) {
      return {
        ...defaultConfig,
        hashed: parentTheme?.value?.hashed ?? defaultConfig.hashed,
        cssVar: parentTheme?.value?.cssVar,
        zeroRuntime: parentTheme?.value?.zeroRuntime,
      }
    }
    return parentTheme.value
  })
  const themeKey = useThemeKey()
  return computed<ThemeConfig | undefined>((prevTheme) => {
    if (!theme || !theme.value) {
      return parentTheme?.value
    }

    // Override
    const mergedComponents = {
      ...parentThemeConfig.value?.components,
    }
    const themeComponents = theme?.value?.components ?? {}

    Object.keys(themeComponents as (keyof OverrideToken)[]).forEach((componentName) => {
      (mergedComponents as any)[componentName] = copyAlgorithm({
        ...(mergedComponents as any)[componentName],
        ...(theme?.value?.components as any)[componentName],
      })
    })
    const cssVarKey = `css-var-${themeKey.replace(/:/g, '')}`
    const mergedCssVar = {
      prefix: config?.value?.prefixCls,
      ...(typeof parentThemeConfig.value.cssVar === 'object' && parentThemeConfig.value.cssVar),
      ...(typeof themeConfig.value.cssVar === 'object' && themeConfig.value.cssVar),
      key: (typeof themeConfig.value.cssVar === 'object' && themeConfig.value.cssVar?.key) || cssVarKey,
    }
    // Base token
    const mergedTheme = copyAlgorithm<ThemeConfig>({
      ...parentThemeConfig.value,
      ...themeConfig.value,

      token: {
        ...parentThemeConfig.value.token,
        ...themeConfig.value.token,
      },
      components: mergedComponents,
      cssVar: mergedCssVar,
    })

    // An inline `theme` is a new object on every parent render. Keep the previous
    // result when the content is the same, so consumers are not invalidated.
    // Everything users may mutate in place is copied above, `prevTheme` never
    // shares it.
    return prevTheme && isEqual(prevTheme, mergedTheme) ? prevTheme : mergedTheme
  })
}
