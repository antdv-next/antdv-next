/**
 * Type-level regression tests: Transfer generic support.
 * `TransferProps<RecordType>` must stay generic (it was exported as a
 * non-generic alias before), `h(Transfer, props)` must resolve, and the
 * construct signature must infer RecordType for template/Volar usage.
 *
 * Runtime here is trivial on purpose — the real assertions are compile-time
 * and are verified by `vue-tsc`. Keep this file free of `@ts-expect-error`
 * suppressions around the `h()` calls.
 */
import type { TransferProps } from '..'
import type { TransferConfig } from '../../config-provider/context'
import { describe, expect, it } from 'vitest'
import { h } from 'vue'
import Transfer from '..'
import ConfigProvider from '../../config-provider'

interface RecordType {
  key: string
  title: string
  description: string
}

type IsExact<A, B> = (<T>() => T extends A ? 1 : 2) extends (<T>() => T extends B ? 1 : 2)
  ? true
  : false

declare const typedProps: TransferProps<RecordType>

export function renderTyped() {
  return h(Transfer, { ...typedProps })
}

export function renderWithTypedCallbacks() {
  return h(Transfer, {
    dataSource: [] as RecordType[],
    render: item => item.title,
    filterOption: (inputValue, item) => item.description.includes(inputValue),
    rowKey: record => record.key,
  })
}

declare const TransferCtor: typeof Transfer

export function constructTyped() {
  const _instance = new TransferCtor({ dataSource: [] as RecordType[] })
  type InferredRecord = NonNullable<(typeof _instance)['$props']['dataSource']>[number]
  const genericInferenceKept: IsExact<InferredRecord, RecordType> = true

  // slot ctx must keep the record generic
  type RenderSlotItem = Parameters<NonNullable<(typeof _instance)['$slots']['render']>>[0]
  const renderSlotTyped: IsExact<RenderSlotItem, RecordType> = true

  return genericInferenceKept && renderSlotTyped
}

export function renderSideSemantics() {
  const classes: TransferProps<RecordType>['classes'] = {
    item: 'item',
    source: { item: 'source-item' },
    target: { header: 'target-header' },
  }
  const classesFn: TransferProps<RecordType>['classes'] = ({ props }) => ({
    source: { item: props.disabled ? 'disabled' : undefined },
  })
  const configClasses: TransferConfig['classes'] = classes
  const configClassesFn: TransferConfig['classes'] = classesFn
  const wrongSide: TransferProps<RecordType>['classes'] = {
    // @ts-expect-error `root` belongs to the whole Transfer
    source: { root: 'root' },
  }
  return [
    h(Transfer, { classes }),
    h(Transfer, { classes: classesFn }),
    h(ConfigProvider, { transfer: { classes: configClasses } }),
    h(ConfigProvider, { transfer: { classes: configClassesFn } }),
    wrongSide,
  ]
}

describe('transfer types', () => {
  it('type-only assertions compile', () => {
    expect(typeof renderTyped).toBe('function')
    expect(typeof renderWithTypedCallbacks).toBe('function')
    expect(typeof constructTyped).toBe('function')
    expect(typeof renderSideSemantics).toBe('function')
  })
})
