import type { SliderDynamicProps, SliderRangeProps, SliderSingleProps } from '..'
import { describe, expect, it } from 'vitest'
import { h } from 'vue'
import Slider from '..'

type IsExact<A, B> = (<T>() => T extends A ? 1 : 2) extends (<T>() => T extends B ? 1 : 2)
  ? true
  : false

type ChangeValue<Props> = Props extends { onChange?: (...args: infer Args) => any } ? Args[0] : never

export function renderSingleSlider() {
  const props: SliderSingleProps = {
    range: false,
    value: 10,
    onChange: (_value) => {
      const valueIsNumber: IsExact<typeof _value, number> = true
      return valueIsNumber
    },
    onChangeComplete: (_value) => {
      const valueIsNumber: IsExact<typeof _value, number> = true
      return valueIsNumber
    },
    'onUpdate:value': (_value) => {
      const valueIsNumber: IsExact<typeof _value, number> = true
      return valueIsNumber
    },
  }
  return h(Slider, props)
}

export function renderRangeSlider() {
  const props: SliderRangeProps = {
    range: true,
    value: [10, 20],
    onChange: (_value) => {
      const valueIsArray: IsExact<typeof _value, number[]> = true
      return valueIsArray
    },
    onChangeComplete: (_value) => {
      const valueIsArray: IsExact<typeof _value, number[]> = true
      return valueIsArray
    },
    'onUpdate:value': (_value) => {
      const valueIsArray: IsExact<typeof _value, number[]> = true
      return valueIsArray
    },
  }
  return h(Slider, props)
}

export function renderDynamicSlider(range: boolean) {
  const props: SliderDynamicProps = {
    range,
    onChange: (_value) => {
      const valueIsUnion: IsExact<typeof _value, number | number[]> = true
      return valueIsUnion
    },
    onChangeComplete: (_value) => {
      const valueIsUnion: IsExact<typeof _value, number | number[]> = true
      return valueIsUnion
    },
    'onUpdate:value': (_value) => {
      const valueIsUnion: IsExact<typeof _value, number | number[]> = true
      return valueIsUnion
    },
  }
  return h(Slider, props)
}

export function renderSliderWithImplicitRange() {
  return h(Slider, {
    onChange: (_value) => {
      const valueIsUnion: IsExact<typeof _value, number | number[]> = true
      return valueIsUnion
    },
  })
}

export const singleProps: SliderSingleProps = { range: false, value: 10 }
export const rangeProps: SliderRangeProps = { range: true, value: [10, 20] }
export const dynamicProps: SliderDynamicProps = { range: Math.random() > 0.5, value: [10, 20] }

export const invalidSingleValue: SliderSingleProps = {
  range: false,
  // @ts-expect-error single mode accepts a number
  value: [10, 20],
}

export const invalidRangeValue: SliderRangeProps = {
  range: true,
  // @ts-expect-error range mode accepts an array
  value: 10,
}

declare const SliderCtor: typeof Slider

export function constructTypedSliders() {
  const _single = new SliderCtor({ range: false, value: 10 })
  const _range = new SliderCtor({ range: { draggableTrack: true }, value: [10, 20] })
  const _dynamic = new SliderCtor({ range: Math.random() > 0.5, value: 10 })

  const singleValue: IsExact<ChangeValue<(typeof _single)['$props']>, number> = true
  const rangeValue: IsExact<ChangeValue<(typeof _range)['$props']>, number[]> = true
  const dynamicValue: IsExact<ChangeValue<(typeof _dynamic)['$props']>, number | number[]> = true

  return singleValue && rangeValue && dynamicValue
}

// vue-tsc checks a template as `new Slider({ ...attrs })` and keeps `aria-*` and `data-*` hyphenated
export function constructSlidersWithExtraAttrs(props: SliderSingleProps) {
  const _single = new SliderCtor({ 'value': 10, 'data-x': '1', 'aria-label-for-handle': 'x' })
  const _range = new SliderCtor({ 'range': true, 'value': [10, 20], 'data-x': '1', 'aria-label-for-handle': 'x' })
  // A variable typed as an interface is not assignable to `Record<string, unknown>`
  const _typed = new SliderCtor(props)
  // @ts-expect-error extra attributes do not loosen the declared props
  const _invalid = new SliderCtor({ 'value': 'nope', 'data-x': '1' })

  const singleValue: IsExact<ChangeValue<(typeof _single)['$props']>, number> = true
  const rangeValue: IsExact<ChangeValue<(typeof _range)['$props']>, number[]> = true
  const typedValue: IsExact<ChangeValue<(typeof _typed)['$props']>, number> = true

  return singleValue && rangeValue && typedValue
}

describe('slider types', () => {
  it('keeps the event payload aligned with range mode', () => {
    expect(typeof renderSingleSlider).toBe('function')
    expect(typeof renderRangeSlider).toBe('function')
    expect(typeof renderDynamicSlider).toBe('function')
    expect(typeof renderSliderWithImplicitRange).toBe('function')
    expect(typeof constructTypedSliders).toBe('function')
    expect(typeof constructSlidersWithExtraAttrs).toBe('function')
  })
})
