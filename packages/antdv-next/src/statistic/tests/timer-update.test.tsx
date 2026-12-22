import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { nextTick, reactive } from 'vue'
import { StatisticTimer } from '..'
import { mount } from '/@tests/utils'

describe('Statistic.Timer updates', () => {
  beforeEach(() => {
    vi.useFakeTimers()
    vi.setSystemTime(new Date('2026-01-01T00:00:00.000Z'))
  })

  afterEach(() => {
    vi.useRealTimers()
  })

  function mountTimer(props: Record<string, any>) {
    let updates = 0
    const wrapper = mount(() => <StatisticTimer {...props as any} />, {
      global: { mixins: [{ updated: () => { updates += 1 } }] },
    })
    const text = () => wrapper.find('.ant-statistic-content-value').text()
    return {
      text,
      takeUpdates: () => {
        const count = updates
        updates = 0
        return count
      },
    }
  }

  async function runFrames(duration: number) {
    for (let time = 0; time < duration; time += 16) {
      vi.advanceTimersByTime(16)
      await nextTick()
    }
  }

  it('renders once per visible text change and still emits change every frame', async () => {
    const onChange = vi.fn()
    const { takeUpdates, text } = mountTimer({ type: 'countdown', value: Date.now() + 10_500, onChange })
    await runFrames(16)
    expect(text()).toBe('00:00:10')
    takeUpdates()
    onChange.mockClear()

    await runFrames(3000)

    expect(text()).toBe('00:00:07')
    expect(takeUpdates()).toBe(3)
    expect(onChange.mock.calls.length).toBeGreaterThan(100)
  })

  it('renders every frame when the format shows milliseconds', async () => {
    const { takeUpdates, text } = mountTimer({ type: 'countup', value: Date.now(), format: 'ss.SSS' })
    await runFrames(160)
    expect(text()).toBe('00.160')
    takeUpdates()
    await runFrames(160)
    expect(text()).toBe('00.320')
    expect(takeUpdates()).toBe(10)
  })

  it('applies prop changes and shows the final text on finish', async () => {
    const onFinish = vi.fn()
    const props = reactive<any>({ type: 'countdown', value: Date.now() + 60_500, onFinish })
    const { text } = mountTimer(props)
    await runFrames(16)
    expect(text()).toBe('00:01:00')

    props.format = 'mm:ss'
    await nextTick()
    expect(text()).toBe('01:00')

    props.value = Date.now() + 1500
    await nextTick()
    expect(text()).toBe('00:01')

    await runFrames(1600)
    expect(text()).toBe('00:00')
    expect(onFinish).toHaveBeenCalledTimes(1)

    props.type = 'countup'
    await runFrames(1016)
    expect(text()).toBe('00:01')
  })
})
