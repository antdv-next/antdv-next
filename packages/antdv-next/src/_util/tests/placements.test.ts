import { describe, expect, it } from 'vitest'
import { getOverflowOptions } from '../placements'

// https://github.com/ant-design/ant-design/pull/60005
describe('getOverflowOptions', () => {
  const arrowOffset = { arrowOffsetHorizontal: 12, arrowOffsetVertical: 8 } as any

  it('disables horizontal flipping on topLeft and keeps the vertical default', () => {
    expect(getOverflowOptions('topLeft', arrowOffset, 4, { adjustX: 0, adjustY: undefined }))
      .toEqual({ adjustX: false, adjustY: true })
  })

  it('allows both axes to override the defaults on top', () => {
    expect(getOverflowOptions('top', arrowOffset, 4, { adjustX: 1, adjustY: 0 }))
      .toMatchObject({ adjustX: true, adjustY: false })
  })

  it('keeps the defaults without explicit adjustments', () => {
    expect(getOverflowOptions('topLeft', arrowOffset, 4, true)).toEqual({ adjustX: true, adjustY: true })
    expect(getOverflowOptions('top', arrowOffset, 4, {})).toEqual({ shiftX: 28, shiftY: true, adjustY: true })
    expect(getOverflowOptions('left', arrowOffset, 4, {})).toEqual({ shiftX: true, shiftY: 20, adjustX: true })
  })
})
