import type { PresetsItem } from '../interface'
import { describe, expect, it } from 'vitest'

type ExpectTrue<T extends true> = T

type Gradient = { color: string, percent: number }[]

type GradientPresets = {
  label: string
  colors: Gradient[]
  defaultOpen?: boolean
}[]

type StringPresets = { label: string, colors: string[] }[]

type GradientAccepted = GradientPresets extends PresetsItem[] ? true : false
type StringsAccepted = StringPresets extends PresetsItem[] ? true : false

const assertions: [
  ExpectTrue<GradientAccepted>,
  ExpectTrue<StringsAccepted>,
] = [true, true]

describe('color-picker.typescript', () => {
  it('accepts gradient preset colors in PresetsItem', () => {
    expect(assertions).toHaveLength(2)
  })
})
