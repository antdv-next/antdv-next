import type { SlotsType } from 'vue'
import type { EmitsMap, VueNode } from '../_util/type'
import { SearchOutlined } from '@antdv-next/icons'
import { defineComponent, toRaw } from 'vue'
import Input from '../input/Input'

export interface TransferSearchProps extends
  /* @vue-ignore */
  TransferSearchEmitsProps {
  prefixCls?: string
  placeholder?: string
  value?: string
  disabled?: boolean
}

export type TransferSearchEmits = EmitsMap<{
  change: (e: Event) => void
  clear: () => void
}>

export interface TransferSearchEmitsProps {
  onChange?: TransferSearchEmits['change']
  onClear?: TransferSearchEmits['clear']
}

export interface TransferSearchSlots {
  prefix?: () => VueNode
}

const Search = defineComponent<
  TransferSearchProps,
  TransferSearchEmits,
  string,
  SlotsType<TransferSearchSlots>
>(
  (props, { emit, slots }) => {
    const handleChange = (e: Event) => {
      if (e.type === 'click') {
        emit('clear')
      }
      else {
        emit('change', e)
      }
    }

    return () => {
      const rawProps = toRaw(props)
      return (
        <Input
          placeholder={rawProps.placeholder || ''}
          class={rawProps.prefixCls}
          value={rawProps.value}
          onChange={handleChange}
          disabled={rawProps.disabled}
          allowClear
          prefix={slots?.prefix?.() ?? <SearchOutlined />}
        />
      )
    }
  },
  {
    name: 'ATransferSearch',
    inheritAttrs: false,
  },
)

export default Search
