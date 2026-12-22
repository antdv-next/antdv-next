import type { App, AppContext, SlotsType, VNodeChild } from 'vue'
import type { Locale } from '../locale'
import type { ConfigConsumerProps, Theme, ThemeConfig } from './context'
import type { ConfigProviderProps as BaseConfigProviderProps, ConfigProviderEmits, ConfigProviderSlots } from './define'
import { createTheme, useStyleContext } from '@antdv-next/cssinjs'
import { IconContextProvider } from '@antdv-next/icons'
import { computed, defineComponent, shallowReactive, toRaw } from 'vue'
import { useWarningProvider } from '../_util/warning.ts'
import { ANT_MARK, LocaleProvider, useLocaleContext } from '../locale'
import { defaultTheme, DesignTokenProvider } from '../theme/context.ts'
import defaultSeedToken from '../theme/themes/seed'
import { UniqueProvider } from '../tooltip'
import { defaultIconPrefixCls, defaultPrefixCls, useConfig, useConfigProvider } from './context'
import { DisabledContextProvider } from './DisabledContext.tsx'
import { createFieldRefresh } from './hooks/createFieldRefresh.ts'
import { useExportConfig } from './hooks/useConfig.ts'
import { useTheme } from './hooks/useTheme.ts'
import { SizeProvider } from './SizeContext'

import useStyle from './style'

export type { CSPConfig } from './context'

interface ConfigProviderEmitsProps {
  [key: string]: ConfigProviderEmits[string]
}

interface ProviderChildrenProps extends BaseConfigProviderProps,
  /* @vue-ignore */
  ConfigProviderEmitsProps {
  parentContext: ConfigConsumerProps
  legacyLocale?: Locale
}

// These props is used by `useContext` directly in sub component
const PASSED_PROPS: Exclude<
  keyof ConfigConsumerProps,
    'rootPrefixCls' | 'getPrefixCls' | 'warning'
>[] = [
  'getTargetContainer',
  'getPopupContainer',
  'renderEmpty',
  'wave',
  'input',
  'pagination',
  'transfer',
  'splitter',
  'mentions',
  'form',
  'autoComplete',
  'select',
  'treeSelect',
  'button',
  'alert',
  'affix',
  'app',
  'cascader',
  'borderBeam',
  'transformCellText',
  'progress',
  'modal',
  'switch',
  'dropdown',
  'colorPicker',
  'checkbox',
  'radio',
  'tag',
  'avatar',
  'badge',
  'card',
  'drawer',
  'empty',
  'floatButton',
  'floatButtonGroup',
  'image',
  'inputNumber',
  'layout',
  'listy',
  'menu',
  'message',
  'notification',
  'popconfirm',
  'popover',
  'qrcode',
  'rangePicker',
  'rate',
  'result',
  'segmented',
  'skeleton',
  'slider',
  'spin',
  'statistic',
  'steps',
  'table',
  'tabs',
  'textArea',
  'timeline',
  'timePicker',
  'tooltip',
  'tour',
  'tree',
  'upload',
  'datePicker',
  'breadcrumb',
  'masonry',
  'descriptions',
  'divider',
  'flex',
  'typography',
  'collapse',
  'inputSearch',
  'inputPassword',
  'otp',
  'anchor',
]

// Not read while rendering, so they need no refresh
const CALLED_ON_DEMAND = new Set<keyof ConfigConsumerProps>(['getTargetContainer', 'getPopupContainer'])

const providerDefaultProps: any = {
  componentDisabled: undefined,
}

type holderRenderType = (children: VNodeChild) => VNodeChild
type WrappedLocale = Locale & { default?: Locale }

let globalPrefixCls: string
let globalIconPrefixCls: string
let globalTheme: Theme | ThemeConfig
let globalHolderRender: holderRenderType | undefined

export interface GlobalConfigProps {
  prefixCls?: string
  iconPrefixCls?: string
  theme?: Theme | ThemeConfig
  locale?: Locale
  holderRender?: holderRenderType
  appContext?: AppContext
}

const globalConfigData = shallowReactive<GlobalConfigProps>({})

function getGlobalPrefixCls() {
  return globalConfigData.prefixCls || globalPrefixCls || defaultPrefixCls
}

function getGlobalIconPrefixCls() {
  return globalConfigData.iconPrefixCls || globalIconPrefixCls || defaultIconPrefixCls
}

function setGlobalConfig(props: GlobalConfigProps) {
  const { prefixCls, iconPrefixCls, theme, locale, holderRender, appContext } = props
  if (prefixCls !== undefined) {
    globalPrefixCls = prefixCls
    globalConfigData.prefixCls = prefixCls
  }
  if (iconPrefixCls !== undefined) {
    globalIconPrefixCls = iconPrefixCls
    globalConfigData.iconPrefixCls = iconPrefixCls
  }
  if (appContext) {
    globalConfigData.appContext = appContext
  }
  if ('holderRender' in props) {
    globalHolderRender = holderRender
    globalConfigData.holderRender = holderRender
  }
  if (theme) {
    globalTheme = theme
    globalConfigData.theme = theme
  }
  if ('locale' in props) {
    globalConfigData.locale = locale
  }
}

function unwrapLocale(locale?: Locale): Locale | undefined {
  const wrappedLocale = locale as WrappedLocale | undefined

  if (
    wrappedLocale
    && typeof wrappedLocale === 'object'
    && Object.prototype.hasOwnProperty.call(wrappedLocale, 'default')
    && wrappedLocale.default?.locale
  ) {
    return wrappedLocale.default
  }

  return locale
}

function isShallowEqual(prev: ConfigConsumerProps, next: ConfigConsumerProps) {
  const keys = Object.keys(next) as (keyof ConfigConsumerProps)[]
  return keys.length === Object.keys(prev).length
    && keys.every(key => key in prev && prev[key] === next[key])
}

const ProviderChildren = defineComponent<
  ProviderChildrenProps,
  ConfigProviderEmits,
  string,
  SlotsType<ConfigProviderSlots>
>(
  (props = providerDefaultProps, { slots }) => {
    const theme = computed(() => props.theme)
    const parentTheme = computed(() => props.parentContext?.theme)
    const locale = computed(() => unwrapLocale(props.locale))
    // =================================== Context ===================================
    const getPrefixCls = (suffixCls: string, customizePrefixCls?: string) => {
      const { prefixCls, parentContext } = props

      if (customizePrefixCls) {
        return customizePrefixCls
      }

      const mergedPrefixCls = prefixCls || parentContext.getPrefixCls('')

      return suffixCls ? `${mergedPrefixCls}-${suffixCls}` : mergedPrefixCls
    }
    const iconPrefixCls = computed(() => props.iconPrefixCls ?? props?.parentContext?.iconPrefixCls ?? defaultIconPrefixCls)
    const csp = computed(() => props.csp ?? props?.parentContext?.csp)
    const mergedTheme = useTheme(
      theme,
      parentTheme,
      computed(() => {
        return {
          prefixCls: getPrefixCls(''),
        }
      }),
    )
    // Same as `genStyleHooks`: read `zeroRuntime` once, the hook can not be registered conditionally later.
    if (!mergedTheme.value?.zeroRuntime) {
      useStyle(iconPrefixCls, csp)
    }
    const refreshField = createFieldRefresh()
    const memoedConfig = computed<ConfigConsumerProps>((prevConfig) => {
      // An inline theme is new on every parent render, even if `mergedTheme` stays the same
      void props.theme
      const parentConfig = {
        ...props.parentContext,
      }
      const baseConfig = {
        csp: csp.value,
        getPrefixCls,
        iconPrefixCls: iconPrefixCls.value,
        theme: mergedTheme.value,
        direction: props.direction,
        virtual: props.virtual,
        popupMatchSelectWidth: props.popupMatchSelectWidth,
        popupOverflow: props.popupOverflow,
        locale: locale.value || props.legacyLocale,
        space: refreshField('space', props.space),
        variant: props.variant,
        calendar: refreshField('calendar', props.calendar),
        carousel: refreshField('carousel', props.carousel),
        cardMeta: refreshField('cardMeta', props.cardMeta),
        ribbon: refreshField('ribbon', props.ribbon),
        watermark: refreshField('watermark', props.watermark),
        warning: props.warning,
      } as ConfigConsumerProps

      const config: ConfigConsumerProps = {
        ...parentConfig,
      }

      ;(Object.keys(baseConfig) as (keyof typeof baseConfig)[]).forEach((key) => {
        if (baseConfig[key] !== undefined) {
          (config as any)[key] = baseConfig[key]
        }
      })
      // Pass the props used by `useContext` directly with child component.
      // These props should merged into `config`.
      PASSED_PROPS.forEach((propName) => {
        const propValue = (props as any)[propName]
        if (propValue) {
          (config as any)[propName] = CALLED_ON_DEMAND.has(propName) ? propValue : refreshField(propName, propValue)
        }
      })

      return prevConfig && isShallowEqual(prevConfig, config) ? prevConfig : config
    })
    const styleContext = useStyleContext()
    const layer = computed(() => styleContext.value.layer)

    // Icon Support
    const memoIconContextValue = computed(() => ({ prefixCls: iconPrefixCls.value, csp: csp.value, layer: layer.value ? 'antd' : undefined, zeroRuntime: !!layer.value || mergedTheme.value?.zeroRuntime }))

    // ================================ Dynamic theme ================================
    const memoTheme = computed(() => {
      const { algorithm, token, components, cssVar, ...rest } = mergedTheme.value ?? {}
      const themeObj = algorithm && (!Array.isArray(algorithm) || algorithm.length > 0) ? createTheme(algorithm) : defaultTheme
      const parsedComponents: any = {}
      Object.entries(components || {}).forEach(([componentName, componentToken]) => {
        const parsedToken: typeof componentToken & { theme?: typeof defaultTheme } = {
          ...componentToken,
        }
        if ('algorithm' in parsedToken) {
          if (parsedToken.algorithm === true) {
            parsedToken.theme = themeObj
          }
          else if (
            Array.isArray(parsedToken.algorithm)
            || typeof parsedToken.algorithm === 'function'
          ) {
            parsedToken.theme = createTheme(parsedToken.algorithm)
          }
          delete parsedToken.algorithm
        }
        parsedComponents[componentName] = parsedToken
      })

      const mergedToken = {
        ...defaultSeedToken,
        ...token,
      }
      return {
        ...rest,
        theme: themeObj,

        token: mergedToken,
        components: parsedComponents,
        override: {
          override: mergedToken,
          ...parsedComponents,
        },
        cssVar: cssVar as Exclude<ThemeConfig['cssVar'], true>,
      }
    })

    useConfigProvider(memoedConfig)
    // warning provider
    const strict = computed(() => memoedConfig.value?.warning?.strict)
    useWarningProvider({
      strict,
    })
    return () => {
      const rawProps = toRaw(props)
      let childNode = slots?.default?.()

      if (locale.value) {
        childNode = (
          <LocaleProvider locale={locale.value} _ANT_MARK__={ANT_MARK}>
            {childNode}
          </LocaleProvider>
        )
      }

      if (iconPrefixCls.value || csp.value) {
        childNode = <IconContextProvider {...memoIconContextValue.value}>{childNode}</IconContextProvider>
      }
      if (rawProps.componentSize) {
        childNode = <SizeProvider size={rawProps.componentSize}>{childNode}</SizeProvider>
      }

      // ================================ Tooltip Unique ===============================
      if (rawProps?.tooltip?.unique) {
        childNode = <UniqueProvider>{childNode}</UniqueProvider>
      }

      if (rawProps.theme) {
        childNode = <DesignTokenProvider value={memoTheme.value}>{childNode}</DesignTokenProvider>
      }

      // =================================== Render ===================================
      if (rawProps?.componentDisabled !== undefined) {
        childNode = <DisabledContextProvider disabled={rawProps.componentDisabled}>{childNode}</DisabledContextProvider>
      }

      return childNode
    }
  },
  {
    inheritAttrs: false,
  },
)

export interface InternalConfigProviderProps extends BaseConfigProviderProps,
  /* @vue-ignore */
  ConfigProviderEmitsProps {}

const ConfigProvider = defineComponent<
  InternalConfigProviderProps,
  ConfigProviderEmits,
  string,
  SlotsType<ConfigProviderSlots>
>(
  (props = providerDefaultProps, { slots }) => {
    const context = useConfig()
    const { locale } = useLocaleContext() ?? {}
    return () => {
      const rawProps = toRaw(props)
      const renderEmpty = slots?.renderEmpty ?? rawProps?.renderEmpty
      const transformCellText = slots?.transformCellText ?? rawProps?.transformCellText
      return (
        <ProviderChildren
          parentContext={context.value}
          {...rawProps}
          renderEmpty={renderEmpty}
          transformCellText={transformCellText}
          legacyLocale={locale?.value}
          v-slots={slots}
        />
      )
    }
  },
  {
    name: 'AConfigProvider',
    inheritAttrs: false,
  },
)

;(ConfigProvider as any).config = setGlobalConfig
;(ConfigProvider as any).useConfig = useExportConfig

;(ConfigProvider as any).install = (app: App) => {
  app.component(ConfigProvider.name, ConfigProvider)
}

export default ConfigProvider as typeof ConfigProvider & {
  config: (props: GlobalConfigProps) => void
  useConfig: typeof useExportConfig
}

export type ConfigProviderProps = InternalConfigProviderProps

export function globalConfig() {
  return {
    getPrefixCls: (suffixCls?: string, customizePrefixCls?: string) => {
      if (customizePrefixCls) {
        return customizePrefixCls
      }
      return suffixCls ? `${getGlobalPrefixCls()}-${suffixCls}` : getGlobalPrefixCls()
    },
    getIconPrefixCls: getGlobalIconPrefixCls,
    getRootPrefixCls: () => {
      // If Global prefixCls provided, use this
      if (globalConfigData.prefixCls || globalPrefixCls) {
        return globalConfigData.prefixCls || globalPrefixCls
      }

      // Fallback to default prefixCls
      return getGlobalPrefixCls()
    },
    getTheme: () => globalTheme,
    theme: computed(() => globalConfigData.theme || globalTheme),
    locale: globalConfigData.locale,
    holderRender: globalHolderRender,
    get appContext() {
      return globalConfigData.appContext
    },
  }
}

export { useConfig, useExportConfig }
