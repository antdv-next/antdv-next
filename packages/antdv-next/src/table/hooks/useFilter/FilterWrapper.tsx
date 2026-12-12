import type { SlotsType } from 'vue'
import type { EmptyEmit } from '../../../_util/type.ts'
import KeyCode from '@v-c/util/dist/KeyCode'
import { defineComponent, toRaw } from 'vue'

export interface FilterDropdownMenuWrapperProps {
  class?: string
  className?: string
}

const FilterDropdownMenuWrapper = defineComponent<
  FilterDropdownMenuWrapperProps,
  EmptyEmit,
  string,
  SlotsType<{ default?: () => any }>
>(
  (props, { slots }) => {
    const onKeydown = (event: KeyboardEvent) => {
      if ((event as any).keyCode === KeyCode.ENTER) {
        event.stopPropagation()
      }
    }

    return () => {
      const rawProps = toRaw(props)
      return (
        <div
          class={rawProps.className || rawProps.class}
          onClick={e => e.stopPropagation()}
          onKeydown={onKeydown}
          role="presentation"
        >
          {slots.default?.()}
        </div>
      )
    }
  },
  {
    name: 'FilterDropdownMenuWrapper',
  },
)

export default FilterDropdownMenuWrapper
