import { describe, expect, it } from 'vitest'
import azAZ from '../az_AZ'

// https://github.com/ant-design/ant-design/pull/60319
describe('locale az_AZ units and time range', () => {
  it('asks for times instead of dates in the TimePicker range', () => {
    expect(azAZ.TimePicker?.rangePlaceholder).toEqual(['Başlama vaxtı', 'Bitmə vaxtı'])
    // The DatePicker range still asks for dates
    expect(azAZ.DatePicker?.lang.rangePlaceholder).toEqual(['Başlama tarixi', 'Bitmə tarixi'])
  })

  it('translates the Transfer item unit', () => {
    expect(azAZ.Transfer?.itemUnit).toBe('element')
    expect(azAZ.Transfer?.itemsUnit).toBe('element')
  })
})
