import type { CellRenderInfo } from '@v-c/picker/dist/interface'
import type { Dayjs } from 'dayjs'
import type { CalendarProps, CalendarSlots } from '../generateCalendar'
import { describe, expect, it } from 'vitest'

type IsAny<T> = 0 extends (1 & T) ? true : false
type ExpectTrue<T extends true> = T
type ExpectFalse<T extends false> = T
type Equal<X, Y> = (<T>() => T extends X ? 1 : 2) extends (<T>() => T extends Y ? 1 : 2)
  ? true
  : false

type PropInfo<K extends 'cellRender' | 'fullCellRender'> = Parameters<
  NonNullable<CalendarProps<Dayjs>[K]>
>[1]

type SlotInfo<K extends 'cellRender' | 'fullCellRender'> = Parameters<
  NonNullable<CalendarSlots<Dayjs>[K]>
>[0]['info']

const cellRenderInfoAssertions: [
  ExpectFalse<IsAny<PropInfo<'cellRender'>>>,
  ExpectFalse<IsAny<PropInfo<'fullCellRender'>>>,
  ExpectFalse<IsAny<SlotInfo<'cellRender'>>>,
  ExpectFalse<IsAny<SlotInfo<'fullCellRender'>>>,
  ExpectTrue<Equal<PropInfo<'cellRender'>, CellRenderInfo<Dayjs>>>,
  ExpectTrue<Equal<PropInfo<'fullCellRender'>, CellRenderInfo<Dayjs>>>,
  ExpectTrue<Equal<SlotInfo<'cellRender'>, CellRenderInfo<Dayjs>>>,
  ExpectTrue<Equal<SlotInfo<'fullCellRender'>, CellRenderInfo<Dayjs>>>,
] = [false, false, false, false, true, true, true, true]

describe('calendar.typescript', () => {
  it('types cellRender and fullCellRender info as CellRenderInfo', () => {
    expect(cellRenderInfoAssertions).toHaveLength(8)
  })
})
