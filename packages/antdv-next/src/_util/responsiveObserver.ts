import type { GlobalToken } from '../theme'
import { computed, nextTick } from 'vue'
import { useToken } from '../theme/internal.ts'
import { addMediaQueryListener, removeMediaQueryListener } from './mediaQueryUtil.ts'

export const responsiveArray = ['xxxl', 'xxl', 'xl', 'lg', 'md', 'sm', 'xs'] as const
export const responsiveArrayReversed = [...responsiveArray].reverse()

export type Breakpoint = (typeof responsiveArray)[number]
export type BreakpointMap = Record<Breakpoint, string>
export type ScreenMap = Partial<Record<Breakpoint, boolean>>
export type ScreenSizeMap = Partial<Record<Breakpoint, number>>

type SubscribeFunc = (screens: ScreenMap) => void

function getResponsiveMap(token: GlobalToken): BreakpointMap {
  return {
    xs: `(max-width: ${token.screenXSMax}px)`,
    sm: `(min-width: ${token.screenSM}px)`,
    md: `(min-width: ${token.screenMD}px)`,
    lg: `(min-width: ${token.screenLG}px)`,
    xl: `(min-width: ${token.screenXL}px)`,
    xxl: `(min-width: ${token.screenXXL}px)`,
    xxxl: `(min-width: ${token.screenXXXL}px)`,
  }
}
/**
 * Ensures that the breakpoints token are valid, in good order
 * For each breakpoint : screenMin <= screen <= screenMax and screenMax <= nextScreenMin
 */
function validateBreakpoints(token: GlobalToken) {
  const indexableToken: any = token
  const revBreakpoints = [...responsiveArray].reverse()

  revBreakpoints.forEach((breakpoint, i) => {
    const breakpointUpper = breakpoint.toUpperCase()
    const screenMin = `screen${breakpointUpper}Min`
    const screen = `screen${breakpointUpper}`

    if (!(indexableToken[screenMin] <= indexableToken[screen])) {
      throw new Error(
        `${screenMin}<=${screen} fails : !(${indexableToken[screenMin]}<=${indexableToken[screen]})`,
      )
    }

    if (i < revBreakpoints.length - 1) {
      const screenMax = `screen${breakpointUpper}Max`

      if (!(indexableToken[screen] <= indexableToken[screenMax])) {
        throw new Error(
          `${screen}<=${screenMax} fails : !(${indexableToken[screen]}<=${indexableToken[screenMax]})`,
        )
      }

      const nextBreakpointUpperMin = (revBreakpoints as any)[i + 1].toUpperCase()
      const nextScreenMin = `screen${nextBreakpointUpperMin}Min`

      if (!(indexableToken[screenMax] <= indexableToken[nextScreenMin])) {
        throw new Error(
          `${screenMax}<=${nextScreenMin} fails : !(${indexableToken[screenMax]}<=${indexableToken[nextScreenMin]})`,
        )
      }
    }
  })
  return token
}

export function matchScreen(screens: ScreenMap, screenSizes?: ScreenSizeMap) {
  if (!screenSizes) {
    return
  }
  for (const breakpoint of responsiveArray) {
    if (screens[breakpoint] && screenSizes?.[breakpoint] !== undefined) {
      return screenSizes[breakpoint]
    }
  }
}
interface ResponsiveObserverType {
  responsiveMap: BreakpointMap
  dispatch: (map: ScreenMap) => boolean
  subscribe: (func: SubscribeFunc) => number
  unsubscribe: (token: number) => void
  register: () => void
  unregister: () => void
  matchHandlers: Record<
    PropertyKey,
    {
      mql: MediaQueryList
      listener: (this: MediaQueryList, ev: MediaQueryListEvent) => void
    }
  >
}

function createResponsiveObserver(responsiveMap: BreakpointMap): ResponsiveObserverType {
  const subscribers = new Map<number, SubscribeFunc>()
  let subUid = -1
  let screens: Partial<Record<Breakpoint, boolean>> = {}
  return {
    responsiveMap,
    matchHandlers: {},
    dispatch(pointMap: ScreenMap) {
      screens = pointMap
      subscribers.forEach(func => func(screens))
      return subscribers.size >= 1
    },
    subscribe(func: SubscribeFunc): number {
      if (!subscribers.size) {
        this.register()
      }
      subUid += 1
      subscribers.set(subUid, func)
      func(screens)
      return subUid
    },
    unsubscribe(paramToken: number) {
      subscribers.delete(paramToken)
      if (!subscribers.size) {
        this.unregister()
      }
    },
    register() {
      Object.entries(responsiveMap).forEach(([screen, mediaQuery]) => {
        const listener = ({ matches }: { matches: boolean }) => {
          this.dispatch({ ...screens, [screen]: matches })
        }
        const mql = window.matchMedia(mediaQuery)
        addMediaQueryListener(mql, listener)
        this.matchHandlers[mediaQuery] = { mql, listener }
        listener(mql)
      })
    },
    unregister() {
      Object.values(responsiveMap).forEach((mediaQuery) => {
        const handler: any = this.matchHandlers[mediaQuery]
        removeMediaQueryListener(handler?.mql, handler?.listener)
      })
      subscribers.clear()
    },
  }
}

// Observers created in the current tick, keyed by their media queries
let tickObservers: Map<string, ResponsiveObserverType> | undefined

/**
 * Components mounted together share one observer, so a list of them registers
 * its media queries once. Components mounted later get their own observer and
 * query the screen again.
 */
function getTickObserver(responsiveMap: BreakpointMap) {
  if (!tickObservers) {
    tickObservers = new Map()
    nextTick(() => {
      tickObservers = undefined
    })
  }
  const key = Object.values(responsiveMap).join()
  let observer = tickObservers.get(key)
  if (!observer) {
    observer = createResponsiveObserver(responsiveMap)
    tickObservers.set(key, observer)
  }
  return observer
}

function useResponsiveObserver() {
  const [,token] = useToken()

  return computed<ResponsiveObserverType>((prev) => {
    const responsiveMap = getResponsiveMap(validateBreakpoints(token.value))
    // Most token changes do not touch the breakpoints, keep the subscription then
    return prev && responsiveArray.every(screen => prev.responsiveMap[screen] === responsiveMap[screen])
      ? prev
      : getTickObserver(responsiveMap)
  })
}

export default useResponsiveObserver
