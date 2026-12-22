import { filterEmpty } from '@v-c/util/dist/props-util'
import { defineComponent } from 'vue'
import { useNoFormStyle } from '../form/context.tsx'
import { useNoCompactStyle } from '../space/Compact.tsx'

export interface ContextIsolatorOptions {
  space?: boolean
  form?: boolean
}

/**
 * Isolates everything the calling component renders. For components that isolate their whole
 * content, so they do not need a wrapper component that renders again with them.
 */
export function useContextIsolator({ space, form }: ContextIsolatorOptions) {
  if (form) {
    useNoFormStyle({ override: true, status: true })
  }
  if (space) {
    useNoCompactStyle()
  }
}

/** `space` and `form` are read once: they are always written as constants. */
export const ContextIsolator = defineComponent<ContextIsolatorOptions>(
  (props, { slots }) => {
    useContextIsolator(props)
    return () => {
      const children = filterEmpty(slots?.default?.())
      return children.length === 0 ? null : children
    }
  },
)
