import type { App as AppVue } from 'vue'
import type { ComponentBaseProps } from '../config-provider/context'
import type { AppConfig, useAppProps } from './context'
import { clsx } from '@v-c/util'
import { computed, defineComponent, Fragment, toRaw } from 'vue'
import { getAttrStyleAndClass } from '../_util/hooks'
import { devUseWarning } from '../_util/warning'
import { useComponentBaseConfig } from '../config-provider/context'
import { useMessage } from '../message'
import { useModal } from '../modal'
import { useNotification } from '../notification'
import { AppConfigProvider, useAppConfig, useAppContextProvider } from './context'
import useStyle from './style'

export interface AppProps extends ComponentBaseProps, AppConfig {
  component?: any
}

export type AppRef = useAppProps

const App = defineComponent<AppProps>(
  (props, { slots, attrs, expose }) => {
    const {
      direction,
      prefixCls,
      class: contextClassName,
      style: contextStyle,
    } = useComponentBaseConfig('app', props)
    const [hashId, cssVarCls] = useStyle(prefixCls)

    const appConfig = useAppConfig()

    const mergedAppConfig = computed(() => {
      return {
        message: { ...appConfig.message, ...props?.message },
        notification: { ...appConfig.notification, ...props?.notification },
      }
    })

    const [messageApi, MessageContextHolder] = useMessage(computed(() => mergedAppConfig?.value?.message) as any)

    const [notificationApi, NotificationContextHolder] = useNotification(computed(() => mergedAppConfig?.value?.notification) as any)
    const [ModalApi, ModalContextHolder] = useModal()

    useAppContextProvider({
      message: messageApi,
      notification: notificationApi,
      modal: ModalApi,
    })

    // Expose imperative API so consumers can call e.g. ref.value.message.success().
    // Mirrors ant-design 6.4.0 PR #56951.
    const exposed: AppRef = {
      message: messageApi,
      notification: notificationApi,
      modal: ModalApi,
    }
    expose(exposed)

    return () => {
      const rawProps = toRaw(props)
      const { rootClass } = rawProps
      const { className, style, restAttrs } = getAttrStyleAndClass(attrs)
      const hasRootProps = Boolean(
        className || rootClass || style || contextClassName.value || contextStyle.value,
      )
      const customClassName = clsx(
        hashId.value,
        prefixCls.value,
        className,
        rootClass,
        cssVarCls.value,
        {
          [`${prefixCls.value}-rtl`]: direction.value === 'rtl',
        },
      )
      const { component = 'div' } = rawProps

      // https://github.com/ant-design/ant-design/issues/48802#issuecomment-2097813526
      // https://github.com/ant-design/ant-design/issues/58876
      devUseWarning('App')(
        !(cssVarCls.value && component === false && hasRootProps),
        'usage',
        'When using cssVar, ensure `component` is assigned a valid Vue component string.',
      )
      // ============================ Render ============================
      const Component = component === false ? Fragment : component
      const rootProps = {
        ...restAttrs,
        class: clsx(contextClassName.value, customClassName),
        style: { ...contextStyle.value, ...style },
      }
      return (
        <AppConfigProvider {...mergedAppConfig.value}>
          <Component {...(component === false ? undefined : rootProps)}>
            <MessageContextHolder />
            <NotificationContextHolder />
            <ModalContextHolder />
            { slots?.default?.()}
          </Component>
        </AppConfigProvider>
      )
    }
  },
  {
    name: 'AApp',
    inheritAttrs: false,
  },
)

;(App as any).install = (app: AppVue) => {
  app.component(App.name, App)
}

export default App
