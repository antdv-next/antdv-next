import type { ComputedRef, InjectionKey, Ref } from 'vue'
import type { Gap } from './hooks/useGutter.ts'
import { inject, provide } from 'vue'

export type RowContextGutter = readonly [Gap, Gap]

export interface RowContextState {
  gutter?: ComputedRef<RowContextGutter>
  wrap?: Ref<boolean | undefined>
}

const RowContext: InjectionKey<RowContextState> = Symbol('RowContext')

export function useRowContextProvider(value: RowContextState) {
  provide(RowContext, value)
}

export function useRowContext() {
  return inject(RowContext, {})
}
