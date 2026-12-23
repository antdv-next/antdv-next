import type { ComputedRef, Ref } from 'vue'
import type { ConfigConsumerProps } from '../context'
import { computed, effectScope } from 'vue'

type ConfigFields = Map<keyof ConfigConsumerProps, ComputedRef<any>>

const fieldsCache = new WeakMap<object, ConfigFields>()

/**
 * Read one field of the injected config ref.
 *
 * ConfigProvider replaces the whole config object when any field changes, so
 * reading `config.value.xxx` in a render subscribes the component to every
 * field. The computed returned here only triggers when its own field changes.
 * It is created once per config ref and shared by all component instances.
 */
export function useConfigField<K extends keyof ConfigConsumerProps>(
  config: Ref<ConfigConsumerProps>,
  field: K,
): Readonly<Ref<ConfigConsumerProps[K]>> {
  let fields = fieldsCache.get(config)
  if (!fields) {
    fields = new Map()
    fieldsCache.set(config, fields)
  }
  let result = fields.get(field)
  if (!result) {
    // Detached scope: the computed must outlive the component that happens to
    // create it first.
    result = effectScope(true).run(() => computed(() => config.value?.[field]))!
    fields.set(field, result)
  }
  return result
}
