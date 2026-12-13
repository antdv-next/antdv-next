import type { VNode } from 'vue'
import type { ModalFuncProps } from './interface'
import { createVNode, defineComponent, render, toRaw, watch } from 'vue'
import { getVueInstance } from '../_util/instance'
import { devUseWarning, isDev } from '../_util/warning'
import ConfigProvider, { globalConfig } from '../config-provider'
import ConfirmDialog from './ConfirmDialog'
import destroyFns from './destroyFns'

let defaultRootPrefixCls = ''

function getRootPrefixCls() {
  return defaultRootPrefixCls
}

export type ConfigUpdate = ModalFuncProps | ((prevConfig: ModalFuncProps) => ModalFuncProps)

export type ModalFunc = (props: ModalFuncProps) => {
  destroy: () => void
  update: (configUpdate: ConfigUpdate) => void
}

export type ModalStaticFunctions = Record<NonNullable<ModalFuncProps['type']>, ModalFunc>

const ConfirmDialogWrapper = defineComponent<ModalFuncProps>(
  (props) => {
    return () => {
      // Copy the raw props: a lone `{...rawProps}` compiles to
      // `createVNode(ConfirmDialog, rawProps)`, and Vue only clones proxies. The vnode
      // would share the object Vue updates in place, so old and new props would always
      // compare equal and the dialog would stop updating.
      const dialogProps = { ...toRaw(props) }
      return <ConfirmDialog {...dialogProps as any} />
    }
  },
)

export default function confirm(config: ModalFuncProps) {
  const global = globalConfig()

  const warning = devUseWarning('Modal')
  if (isDev && config.getContainer === false) {
    warning(false, 'usage', 'Static method not support `getContainer` to be `false` since it do not have context env.')
  }

  const container = document.createElement('div')
  document.body.appendChild(container)
  let currentConfig = { ...config, close, open: true } as ModalFuncProps & { close: any }

  // Re-render with the latest global theme. Registered once per instance and
  // stopped in `destroy`, since `confirm` runs outside any component scope.
  const stopThemeWatch = watch(
    () => global.theme.value,
    () => renderWithProps(currentConfig),
  )

  let closing = false
  let destroyed = false
  let rendering = false

  function destroy() {
    if (destroyed) {
      return
    }
    destroyed = true
    const index = destroyFns.indexOf(close)
    if (index !== -1) {
      destroyFns.splice(index, 1)
    }
    stopThemeWatch()
    // Without motion `afterClose` fires while the closing render is still patching this
    // tree. Unmounting it right now would break that patch, `renderWithProps` does it after.
    if (!rendering) {
      unmount()
    }
  }

  function unmount() {
    render(null, container)
    container.parentNode?.removeChild(container)
  }

  function renderWithProps(props: ModalFuncProps) {
    if (destroyed) {
      return
    }
    const rootPrefixCls = global.getPrefixCls(undefined, getRootPrefixCls())
    const iconPrefixCls = global.getIconPrefixCls?.()
    const theme = global.theme.value
    const appContext = props?.appContext ?? getVueInstance() ?? null
    const prefixCls = props.prefixCls ?? `${rootPrefixCls}-modal`
    const holderNode = createVNode(ConfirmDialogWrapper, {
      ...props,
      prefixCls,
      rootPrefixCls,
      iconPrefixCls,
      theme,
      afterClose: () => {
        // `update` may have replaced it since this render
        currentConfig.afterClose?.()
        if (closing) {
          destroy()
        }
      },
    })
    const nextVnode = createVNode(
      ConfigProvider,
      {
        prefixCls: rootPrefixCls,
        iconPrefixCls,
        theme,
        locale: global.locale,
      },
      {
        default: () => (global.holderRender ? global.holderRender(holderNode) : holderNode),
      },
    ) as VNode
    nextVnode.appContext = appContext
    // `afterClose` may call `update` or `destroy` while this is still rendering
    const nested = rendering
    rendering = true
    try {
      render(nextVnode, container)
    }
    finally {
      rendering = nested
      if (destroyed && !rendering) {
        unmount()
      }
    }
  }

  function close(...args: any[]) {
    // A second click during the leave motion must not cancel again
    const triggerCancel = currentConfig.open !== false && args.some(param => param?.triggerCancel)
    closing = true
    currentConfig = { ...currentConfig, open: false }
    try {
      if (triggerCancel) {
        // Hand a promise back to the emitter, so Vue reports its rejection
        return currentConfig.onCancel?.(() => {}, ...args.slice(1))
      }
    }
    finally {
      renderWithProps(currentConfig)
    }
  }

  function update(configUpdate: ConfigUpdate) {
    currentConfig = typeof configUpdate === 'function'
      ? configUpdate(currentConfig)
      : { ...currentConfig, ...configUpdate } as any
    renderWithProps(currentConfig)
  }

  renderWithProps(currentConfig)
  destroyFns.push(close)

  return {
    destroy: close,
    update,
  }
}

export function withWarn(props: ModalFuncProps): ModalFuncProps {
  return {
    ...props,
    type: 'warning',
  }
}

export function withInfo(props: ModalFuncProps): ModalFuncProps {
  return {
    ...props,
    type: 'info',
  }
}

export function withSuccess(props: ModalFuncProps): ModalFuncProps {
  return {
    ...props,
    type: 'success',
  }
}

export function withError(props: ModalFuncProps): ModalFuncProps {
  return {
    ...props,
    type: 'error',
  }
}

export function withConfirm(props: ModalFuncProps): ModalFuncProps {
  return {
    ...props,
    type: 'confirm',
  }
}

export function modalGlobalConfig({ rootPrefixCls }: { rootPrefixCls: string }) {
  defaultRootPrefixCls = rootPrefixCls
}
