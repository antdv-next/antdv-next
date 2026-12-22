import type { Ref } from 'vue'
import type { ScreenMap } from '../../_util/responsiveObserver'
import canUseDom from '@v-c/util/dist/Dom/canUseDom'
import { nextTick, ref, unref, watchEffect } from 'vue'
import useResponsiveObserver from '../../_util/responsiveObserver'

export function useBreakpoint(
  refreshOnChange: boolean | Ref<boolean> = true,
  defaultScreens: ScreenMap | null | Ref<ScreenMap | null> = {} as ScreenMap,
  enabled: boolean | Ref<boolean> = true,
) {
  const screensRef = ref<ScreenMap | null>(unref(defaultScreens))
  const responsiveObserver = useResponsiveObserver()
  let skipped = false

  watchEffect((onCleanup) => {
    if (!canUseDom()) {
      return
    }
    // Nothing depends on the breakpoints: drop the last snapshot, a later subscription brings a fresh one
    if (!unref(enabled)) {
      screensRef.value = unref(defaultScreens)
      skipped = true
      return
    }
    // observer 在这里同步读取（主题断点变化时会重新订阅），cleanup 只用普通值：
    // 卸载时 onCleanup 在父组件的渲染 effect 中执行，若在其中读 computed，
    // 父组件会订阅到已卸载组件的 computed，导致其无法回收。
    const observer = responsiveObserver.value
    let token: number | undefined
    let cancelled = false
    const subscribe = () => {
      // 等待期间已被清理（如挂载后同一轮就卸载），不再订阅，避免订阅永远无法注销
      if (cancelled) {
        return
      }
      token = observer.subscribe(
        (supportScreens) => {
          screensRef.value = unref(supportScreens)
          if (unref(refreshOnChange)) {
            // TODO: trigger component update
          }
        },
      )
    }
    // Enabled by a later props change: subscribe before that render, so it already uses the right breakpoints
    if (skipped) {
      skipped = false
      subscribe()
    }
    else {
      nextTick(subscribe)
    }
    onCleanup(() => {
      cancelled = true
      if (token !== undefined) {
        observer.unsubscribe(token)
      }
    })
  })

  return screensRef
}

export default useBreakpoint
