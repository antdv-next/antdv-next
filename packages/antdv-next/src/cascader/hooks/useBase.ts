import type { Ref } from 'vue'
import type { DirectionType } from '../../config-provider/context'
import { computed } from 'vue'
import { useConfig } from '../../config-provider/context'
import { useConfigField } from '../../config-provider/hooks/useConfigField'

export default function useBase(
  customizePrefixCls: Ref<string | undefined>,
  direction?: Ref<DirectionType | undefined>,
) {
  const config = useConfig()
  const getPrefixCls = useConfigField(config, 'getPrefixCls')
  const contextDirection = useConfigField(config, 'direction')

  const mergedDirection = computed(() => direction?.value ?? contextDirection.value)
  const prefixCls = computed(() => getPrefixCls.value('select', customizePrefixCls.value))
  const cascaderPrefixCls = computed(() => getPrefixCls.value('cascader', customizePrefixCls.value))
  const renderEmpty = useConfigField(config, 'renderEmpty')

  return {
    prefixCls,
    cascaderPrefixCls,
    direction: mergedDirection,
    renderEmpty,
  }
}
