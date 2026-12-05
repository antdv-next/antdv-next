import type { Dayjs } from 'dayjs'
import dayjs from 'dayjs'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { defineComponent, h, nextTick, ref } from 'vue'
import DatePicker from '..'
import { mount, resetMockDate, setMockDate } from '/@tests/utils'

function clickInViewCell(text: string) {
  const cells = Array.from(
    document.querySelectorAll<HTMLElement>(
      '.ant-picker-dropdown .ant-picker-cell-in-view .ant-picker-cell-inner',
    ),
  )
  const cell = cells.find(el => el.textContent?.trim() === text)
  if (!cell) {
    throw new Error(`Cell "${text}" not found in the picker panel.`)
  }
  cell.dispatchEvent(new MouseEvent('mousedown', { bubbles: true }))
  cell.dispatchEvent(new MouseEvent('click', { bubbles: true }))
}

describe('date-picker.multiple', () => {
  beforeEach(() => {
    setMockDate('2016-11-22T00:00:00')
  })

  afterEach(() => {
    resetMockDate()
  })

  it('emits update:value and change once with null when clearing', async () => {
    const onChange = vi.fn()
    const onUpdateValue = vi.fn()
    const value = ref<any>([dayjs('2016-11-21'), dayjs('2016-11-22')])
    const open = ref(true)
    const wrapper = mount(defineComponent({
      setup() {
        return () => h(DatePicker, {
          multiple: true,
          open: open.value,
          value: value.value,
          'onUpdate:value': (v: any) => {
            onUpdateValue(v)
            value.value = v
          },
          'onUpdate:open': (v: boolean) => {
            open.value = v
          },
          onChange,
        })
      },
    }), { attachTo: document.body })
    await nextTick()

    const clearBtn = wrapper.find('.ant-picker-clear')
    expect(clearBtn.exists()).toBe(true)
    await clearBtn.trigger('mousedown')
    await clearBtn.trigger('click')
    await nextTick()

    expect(onUpdateValue).toHaveBeenCalledTimes(1)
    expect(onUpdateValue).toHaveBeenCalledWith(null)
    expect(onChange).toHaveBeenCalledTimes(1)
    expect(onChange.mock.calls[0]![0]).toBeNull()

    open.value = false
    await nextTick()
    wrapper.unmount()
  })

  it('only emits calendarChange while selecting and change once on popup close', async () => {
    const onChange = vi.fn()
    const onCalendarChange = vi.fn()
    const value = ref<any>([])
    const open = ref(true)
    const wrapper = mount(defineComponent({
      setup() {
        return () => h(DatePicker, {
          multiple: true,
          open: open.value,
          value: value.value,
          'onUpdate:value': (v: any) => {
            value.value = v
          },
          'onUpdate:open': (v: boolean) => {
            open.value = v
          },
          onChange,
          onCalendarChange,
        })
      },
    }), { attachTo: document.body })
    await nextTick()

    clickInViewCell('15')
    await nextTick()

    expect(onCalendarChange).toHaveBeenCalled()
    expect(onChange).not.toHaveBeenCalled()

    open.value = false
    await nextTick()

    expect(onChange).toHaveBeenCalledTimes(1)
    const dates = onChange.mock.calls[0]![0] as Dayjs[]
    expect(dates.map(date => date.format('YYYY-MM-DD'))).toEqual(['2016-11-15'])

    wrapper.unmount()
  })
})
