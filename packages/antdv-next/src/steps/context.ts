import type { InjectionKey, Ref } from 'vue'
import { inject, provide, ref } from 'vue'

export interface InternalContextProps {
  rootComponent: string
  itemComponent: string
}

const InternalContext: InjectionKey<Ref<InternalContextProps | null>> = Symbol('InternalContext')

export function provideInternalContext(value: Ref<InternalContextProps | null>) {
  provide(InternalContext, value)
}
/**
 * When use this context. Will trade as sub component instead of root Steps component.
 */
export function useInternalContext() {
  return inject(InternalContext, ref(null))
}
