import type {
  ButtonEmits,
  ButtonProps,
  ButtonSemanticName,
  ButtonSlots,
  LegacyButtonType,
} from '..'
import type {
  ButtonEmits as ComponentsButtonEmits,
  ButtonSemanticName as ComponentsButtonSemanticName,
  ButtonSlots as ComponentsButtonSlots,
  LegacyButtonType as ComponentsLegacyButtonType,
} from '../../components'
import { describe, expect, it } from 'vitest'

type ExpectTrue<T extends true> = T
type Equal<A, B> = (
  (<T>() => T extends A ? 1 : 2) extends (<T>() => T extends B ? 1 : 2)
    ? true
    : false
)

const buttonExportAssertions: [
  ExpectTrue<Equal<ButtonEmits, ComponentsButtonEmits>>,
  ExpectTrue<Equal<ButtonSlots, ComponentsButtonSlots>>,
  ExpectTrue<Equal<ButtonSemanticName, ComponentsButtonSemanticName>>,
  ExpectTrue<Equal<LegacyButtonType, ComponentsLegacyButtonType>>,
] = [
  true,
  true,
  true,
  true,
]

const buttonNativeEventAssertions: [
  ExpectTrue<Equal<NonNullable<ButtonProps['onMouseenter']>, (event: MouseEvent) => void>>,
  ExpectTrue<Equal<NonNullable<ButtonProps['onMousedown']>, (event: MouseEvent) => void>>,
  ExpectTrue<Equal<NonNullable<ButtonProps['onFocus']>, (event: FocusEvent) => void>>,
  ExpectTrue<Equal<NonNullable<ButtonProps['onClick']>, (event: MouseEvent) => void>>,
] = [
  true,
  true,
  true,
  true,
]

describe('button.typescript', () => {
  it('exports button helper types through barrel files', () => {
    expect(buttonExportAssertions).toHaveLength(4)
    expect(buttonNativeEventAssertions).toHaveLength(4)
  })
})
