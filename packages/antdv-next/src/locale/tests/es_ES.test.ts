import { describe, expect, it } from 'vitest'
import esES from '../es_ES'

// https://github.com/ant-design/ant-design/pull/60449
describe('locale es_ES actions', () => {
  it('says that selectNone clears the Table selection, not the table', () => {
    expect(esES.Table?.selectNone).toBe('Deseleccionar todo')
  })

  it('uses a verb for the Typography collapse action', () => {
    expect(esES.Text?.collapse).toBe('Contraer')
  })

  it('spells the empty ColorPicker preset label correctly', () => {
    expect(esES.ColorPicker?.presetEmpty).toBe('Vacío')
  })
})
