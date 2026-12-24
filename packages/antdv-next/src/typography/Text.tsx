import type { SlotsType } from 'vue'
import type { BlockProps, EllipsisConfig, TypographyBaseEmits, TypographySlots } from './interface'
import { omit } from 'es-toolkit'
import { computed, defineComponent, toRaw, watchEffect } from 'vue'
import { devUseWarning, isDev } from '../_util/warning'

import Base from './Base'

export type TypographyBaseEmitsProps = {
  [K in keyof TypographyBaseEmits as `on${Capitalize<string & K>}`]?: TypographyBaseEmits[K]
}

export interface TextProps extends BlockProps,
  /* @vue-ignore */
  TypographyBaseEmitsProps {
  ellipsis?: boolean | Omit<EllipsisConfig, 'expandable' | 'rows' | 'onExpand'>
}

const Text = defineComponent<
  TextProps,
  TypographyBaseEmits,
  string,
  SlotsType<TypographySlots>
>(
  (props, { slots, attrs, emit }) => {
    const mergedEllipsis = computed(() => {
      const ellipsis = props.ellipsis
      if (ellipsis && typeof ellipsis === 'object') {
        return omit(ellipsis as EllipsisConfig, ['expandable', 'rows'])
      }
      return ellipsis
    })

    if (isDev) {
      const warning = devUseWarning('Typography.Text')
      watchEffect(() => {
        const ellipsis = props.ellipsis as any
        warning(
          typeof ellipsis !== 'object'
          || !ellipsis
          || (!('expandable' in ellipsis) && !('rows' in ellipsis)),
          'usage',
          '`ellipsis` do not support `expandable` or `rows` props.',
        )
      })
    }

    const listeners = {
      'onClick': (e: MouseEvent) => emit('click', e),
      'onCopy': (e?: MouseEvent) => emit('copy', e as any),
      'onExpand': (expanded: boolean, e: MouseEvent) => emit('expand', expanded, e),
      'onEdit:start': () => emit('edit:start'),
      'onEdit:change': (val: string) => emit('edit:change', val),
      'onEdit:cancel': () => emit('edit:cancel'),
      'onEdit:end': () => emit('edit:end'),
      'onUpdate:expanded': (val: boolean) => emit('update:expanded', val),
      'onUpdate:editing': (val: boolean) => emit('update:editing', val),
    }

    return () => {
      const rawProps = toRaw(props)
      const restAttrs = omit(attrs as any, [
        'onClick',
        'onCopy',
        'onExpand',
        'onEdit:start',
        'onEdit:change',
        'onEdit:cancel',
        'onEdit:end',
        'onUpdate:expanded',
        'onUpdate:editing',
      ])
      return (
        <Base
          {...(restAttrs as any)}
          {...rawProps}
          ellipsis={mergedEllipsis.value as any}
          component="span"
          v-slots={slots}
          {...listeners}
        />
      )
    }
  },
  {
    name: 'ATypographyText',
    inheritAttrs: false,
  },
)

export default Text
