import type { ComputedRef, Ref } from 'vue'
import type { Breakpoint, ScreenMap } from '../../_util/responsiveObserver.ts'
import type { RowProps } from '../row.tsx'
import { computed } from 'vue'
import { responsiveArray } from '../../_util/responsiveObserver.ts'

export type Gap = number | string | undefined

// `gutter="16"` means pixels, while `calc(16 / 2)` is not a valid length.
function normalizeGap(gap: Gap): Gap {
  return typeof gap === 'string' && gap.trim() !== '' && Number.isFinite(Number(gap))
    ? Number(gap)
    : gap
}

export default function useGutter(
  gutter: Ref<RowProps['gutter']>,
  screens: Ref<ScreenMap | null>,
): ComputedRef<[Gap, Gap]> {
  const normalizedGutter = computed(() => {
    return Array.isArray(gutter.value) ? gutter.value : [gutter.value, undefined]
  })
  // By default use as `xs`
  const mergedScreens = computed(() => {
    return screens.value || {
      xs: true,
      sm: true,
      md: true,
      lg: true,
      xl: true,
      xxl: true,
      xxxl: true,
    }
  })

  const results = computed<[Gap, Gap]>(() => {
    const nextResults: [Gap, Gap] = [undefined, undefined]
    normalizedGutter.value.forEach((g, index) => {
      if (typeof g === 'object' && g !== null) {
        for (let i = 0; i < responsiveArray.length; i++) {
          const breakpoint: Breakpoint = responsiveArray[i]!
          if (mergedScreens.value[breakpoint] && g[breakpoint] !== undefined) {
            nextResults[index] = normalizeGap(g[breakpoint] as number | string)
            break
          }
        }
      }
      else {
        nextResults[index] = normalizeGap(g)
      }
    })
    return nextResults
  })
  return results
}
