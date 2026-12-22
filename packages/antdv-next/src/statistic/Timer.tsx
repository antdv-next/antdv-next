import type { SlotsType } from 'vue'
import type { EmitsMap } from '../_util/type.ts'
import type { StatisticProps, StatisticSlots } from './Statistic.tsx'
import type { FormatConfig, valueType } from './utils.ts'
import raf from '@v-c/util/dist/raf'
import { omit } from 'es-toolkit'
import { computed, defineComponent, onMounted, shallowRef, toRaw, watch } from 'vue'
import { cloneElement } from '../_util/vueNode.ts'
import Statistic from './Statistic.tsx'

import { formatCounter } from './utils.ts'

export type TimerType = 'countdown' | 'countup'

export type StatisticTimerProps = FormatConfig & StatisticProps & {
  type: TimerType
  format?: string
}

export type StatisticTimeEmits = EmitsMap<{
  /**
   * Only to be called when the type is `countdown`.
   */
  finish: () => void
  change: (value: number) => void
}>

function getTime(value?: valueType) {
  return new Date(value as valueType).getTime()
}

const defaults = {
  value: 0,
  decimalSeparator: '.',
  groupSeparator: ',',
  loading: false,
  format: 'HH:mm:ss',
  title: undefined,
  suffix: undefined,
  prefix: undefined,
} as any
export interface InternalStatisticTimerProps extends StatisticTimerProps,
  /* @vue-ignore */
  StatisticTimeEmitsProps {}

export interface StatisticTimeEmitsProps {
  onFinish?: StatisticTimeEmits['finish']
  onChange?: StatisticTimeEmits['change']
}

const StatisticTimer = defineComponent<
  InternalStatisticTimerProps,
  StatisticTimeEmits,
  string,
  SlotsType<StatisticSlots>
>(
  (props = defaults, { slots, attrs, emit }) => {
    const down = computed(() => props.type === 'countdown')
    // We reuse state here to do same as `forceUpdate`
    const showTime = shallowRef<null | object>(null)
    const getText = (value?: valueType) => formatCounter(value as valueType, { format: props.format }, down.value)
    // The text of the last render, not reactive
    let renderedText: string | undefined
    // ======================== Update ========================
    const update = () => {
      const { value } = props
      const now = Date.now()
      const timestamp = getTime(value)
      // Runs every frame, while the text usually changes once a second
      if (getText(value) !== renderedText) {
        showTime.value = {}
      }
      const timeDiff = !down.value ? now - timestamp : timestamp - now
      emit('change', timeDiff)
      // Only countdown will trigger `onFinish`
      if (down.value && timestamp < now) {
        emit('finish')
        return false
      }
      return true
    }
    watch(
      [() => props.value, down],
      (_n, _o, onCleanup) => {
        let refId: number
        const clear = () => raf.cancel(refId!)
        const rafUpdate = () => {
          refId = raf(() => {
            if (update()) {
              rafUpdate()
            }
          })
        }
        rafUpdate()
        onCleanup(clear)
      },
      {
        immediate: true,
      },
    )
    onMounted(() => {
      showTime.value = {}
    })
    // ======================== Format ========================
    const formatter: StatisticProps['formatter'] = (formatValue) => {
      renderedText = showTime.value ? getText(formatValue) : undefined
      return renderedText ?? '-'
    }
    const valueRender: StatisticProps['valueRender'] = node =>
      cloneElement(node, { title: undefined })
    return () => {
      const rawProps = toRaw(props)
      // ======================== Render ========================
      return (
        <Statistic
          {...attrs}
          {...omit(rawProps, ['value', 'format', 'type'])}
          value={rawProps.value}
          valueRender={valueRender}
          formatter={formatter}
          v-slots={slots}
        />
      )
    }
  },
  {
    name: 'AStatisticTimer',
    inheritAttrs: false,
  },
)

export default StatisticTimer
