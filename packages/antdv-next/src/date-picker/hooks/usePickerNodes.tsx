import type { Ref } from 'vue'
import type { UseSuffixProps } from '../generatePicker/useSuffix'
import { computed } from 'vue'
import { reusableNode } from '../../_util/vueNode'
import useSuffix from '../generatePicker/useSuffix'
import { useIcons } from '../util'

type IconsArgs = Parameters<typeof useIcons>

/** Runs `fn` again only when one of the values in `deps` is another one */
function useLastResult<R>() {
  let prev: unknown[] | undefined
  let result: R
  return (deps: unknown[], fn: () => R): R => {
    if (!prev || deps.some((dep, index) => !Object.is(dep, prev![index]))) {
      result = fn()
      prev = deps
    }
    return result
  }
}

function isPrimitive(value: unknown) {
  return value === null || (typeof value !== 'object' && typeof value !== 'function')
}

/**
 * The nodes and objects a picker creates by itself. They stay the same between renders, because
 * the inner picker renders again (with everything in it) when one of its props is a new object.
 *
 * A kept node can be removed and shown again, so icons have to go through `reusableNode`.
 *
 * Custom content (slots, vnodes, config objects) is not kept: it can depend on anything.
 */
export default function usePickerNodes(prefixCls: Ref<string>) {
  const navIcons = computed(() => ({
    prevIcon: <span class={`${prefixCls.value}-prev-icon`} />,
    nextIcon: <span class={`${prefixCls.value}-next-icon`} />,
    superPrevIcon: <span class={`${prefixCls.value}-super-prev-icon`} />,
    superNextIcon: <span class={`${prefixCls.value}-super-next-icon`} />,
  }))

  const lastIcons = useLastResult<ReturnType<typeof useIcons>>()
  const getIcons = (...args: IconsArgs) => {
    const [props, prefix, context, label] = args
    const deps = [props.allowClear, props.clearIcon, props.removeIcon, context?.allowClear, context?.clearIcon, prefix, label]
    return deps.every(isPrimitive) ? lastIcons(deps, () => useIcons(...args)) : useIcons(...args)
  }

  const lastSuffix = useLastResult<ReturnType<typeof useSuffix>>()
  // `multiple` renders the suffix in another place. A vnode must not be mounted twice there.
  const getSuffix = (info: UseSuffixProps, multiple?: boolean) => {
    const { picker, hasFeedback, feedbackIcon, suffix } = info
    return isPrimitive(suffix)
      ? lastSuffix([picker, hasFeedback, feedbackIcon, suffix, !!multiple], () => reusableNode(useSuffix(info)))
      : useSuffix(info)
  }

  return { navIcons, getIcons, getSuffix }
}
