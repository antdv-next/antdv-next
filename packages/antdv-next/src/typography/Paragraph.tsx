import type { SlotsType } from 'vue'
import type { BlockProps, TypographyBaseEmits, TypographySlots } from './interface'
import { omit } from 'es-toolkit'
import { defineComponent, toRaw } from 'vue'

import Base from './Base'

export type TypographyBaseEmitsProps = {
  [K in keyof TypographyBaseEmits as `on${Capitalize<string & K>}`]?: TypographyBaseEmits[K]
}

export interface ParagraphProps extends BlockProps,
  /* @vue-ignore */
  TypographyBaseEmitsProps {}

const Paragraph = defineComponent<
  ParagraphProps,
  TypographyBaseEmits,
  string,
  SlotsType<TypographySlots>
>(
  (props, { slots, attrs, emit }) => {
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
      const restAttrs = omit(
        attrs as any,
        [
          'onClick',
          'onCopy',
          'onExpand',
          'onEdit:start',
          'onEdit:change',
          'onEdit:cancel',
          'onEdit:end',
          'onUpdate:expanded',
          'onUpdate:editing',
        ],
      )
      return (
        <Base
          {...(restAttrs as any)}
          {...rawProps}
          component="div"
          v-slots={slots}
          {...listeners}
        />
      )
    }
  },
  {
    name: 'ATypographyParagraph',
    inheritAttrs: false,
  },
)

export default Paragraph
