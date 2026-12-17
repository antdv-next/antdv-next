import type { Dayjs } from 'dayjs'
import type { DatePickerEmits, DatePickerProps, RangePickerProps } from '..'
import type { RangePickerEmits } from '../generatePicker/generateRangePicker'
import dayjs from 'dayjs'
import { describe, expect, it, vi } from 'vitest'
import DatePicker, { DateMonthPicker, DateQuarterPicker, DateRangePicker, DateWeekPicker, DateYearPicker } from '..'
import TimePicker, { TimeRangePicker } from '../../time-picker'
import { mount } from '/@tests/utils'

describe('date-picker.typescript', () => {
  it('should support DatePicker ref methods', () => {
    const datePicker = (
      <DatePicker
        ref={(picker: any) => {
          picker?.focus?.()
          picker?.blur?.()
        }}
      />
    )

    expect(datePicker).toBeTruthy()
  })

  it('should support RangePicker ref methods', () => {
    const rangePicker = (
      <DatePicker.RangePicker
        ref={(picker: any) => {
          picker?.focus?.()
          picker?.blur?.()
        }}
      />
    )

    expect(rangePicker).toBeTruthy()
  })

  it('should support popupClassName on DatePicker and RangePicker', () => {
    const datePicker = <DatePicker popupClassName="popupClassName" />
    const rangePicker = <DatePicker.RangePicker popupClassName="popupClassName" />

    expect(datePicker).toBeTruthy()
    expect(rangePicker).toBeTruthy()
  })

  it('should type single picker props', () => {
    const props: DatePickerProps<Dayjs, false> = {
      value: dayjs(),
      defaultValue: dayjs(),
    }

    const node = <DatePicker {...props} />
    expect(node).toBeTruthy()
  })

  it('should type single picker emits listeners in JSX', () => {
    const onChange: DatePickerEmits<Dayjs>['change'] = (value, dateString) => {
      const _value: Dayjs | Dayjs[] | null = value
      const _dateString: string | string[] = dateString
      return [_value, _dateString]
    }
    const onOk: DatePickerEmits<Dayjs>['ok'] = (value) => {
      const _value: Dayjs | Dayjs[] = value
      return _value
    }

    const node = <DatePicker onChange={onChange} onOk={onOk} />
    expect(node).toBeTruthy()
  })

  it('should type multiple picker props', () => {
    const props: DatePickerProps<Dayjs, true> = {
      multiple: true,
      value: [dayjs()],
      defaultValue: [dayjs()],
    }

    const node = <DatePicker {...props} />
    expect(node).toBeTruthy()
  })

  it('should type multiple picker emits listeners in JSX', () => {
    const onChange: DatePickerEmits<Dayjs>['change'] = (value, dateString) => {
      const _value: Dayjs | Dayjs[] | null = value
      const _dateString: string | string[] = dateString
      return [_value, _dateString]
    }
    const onOk: DatePickerEmits<Dayjs>['ok'] = (value) => {
      const _value: Dayjs | Dayjs[] = value
      return _value
    }

    const node = <DatePicker multiple onChange={onChange} onOk={onOk} />
    expect(node).toBeTruthy()
  })

  it('should type RangePicker props', () => {
    const props: RangePickerProps = {
      value: [dayjs(), dayjs()],
      popupClassName: 'popupClassName',
    }

    const node = <DatePicker.RangePicker {...props} />
    expect(node).toBeTruthy()
  })

  it('should type RangePicker emits listeners in JSX', () => {
    const onChange: RangePickerEmits<Dayjs>['change'] = (dates, dateStrings) => {
      const _dates: Dayjs[] | null = dates
      const _strings: [string, string] = dateStrings
      return [_dates, _strings]
    }

    const node = <DatePicker.RangePicker onChange={onChange} />
    expect(node).toBeTruthy()
  })

  it('should accept keydown listeners with one or two arguments', async () => {
    const spy = vi.fn()
    const both = (event: KeyboardEvent, preventDefault: VoidFunction) => {
      spy(event.key, typeof preventDefault)
    }
    const one = (event: KeyboardEvent) => event.key

    const single = [
      <DatePicker onKeydown={one} />,
      <DateRangePicker onKeydown={one} />,
      <DateWeekPicker onKeydown={one} />,
      <DateMonthPicker onKeydown={one} />,
      <DateQuarterPicker onKeydown={one} />,
      <DateYearPicker onKeydown={one} />,
      <TimePicker onKeydown={one} />,
      <TimeRangePicker onKeydown={one} />,
    ]
    expect(single).toHaveLength(8)

    const wrapper = mount(() => [
      <DatePicker onKeydown={both} />,
      <DateRangePicker onKeydown={both} />,
      <DateWeekPicker onKeydown={both} />,
      <DateMonthPicker onKeydown={both} />,
      <DateQuarterPicker onKeydown={both} />,
      <DateYearPicker onKeydown={both} />,
      <TimePicker onKeydown={both} />,
      <TimeRangePicker onKeydown={both} />,
    ])
    const pickers = wrapper.findAll('.ant-picker')
    expect(pickers).toHaveLength(8)
    for (const picker of pickers) {
      spy.mockClear()
      await picker.find('input').trigger('keydown', { key: 'x' })
      expect(spy.mock.calls).toEqual([['x', 'function']])
    }
  })
})
