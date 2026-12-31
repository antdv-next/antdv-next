import type { InputRef } from '@v-c/input'
import type { Ref } from 'vue'
import { onBeforeUnmount, onMounted } from 'vue'

/**
 * Clear the `value` attribute of password inputs to avoid browser autofill flashes.
 */
export default function useRemovePasswordTimeout(
  inputRef: Ref<InputRef | null | undefined>,
  triggerOnMount = false,
) {
  let timer: ReturnType<typeof setTimeout> | null = null

  const removePasswordTimeout = () => {
    if (timer !== null) {
      return
    }

    timer = setTimeout(() => {
      timer = null
      const input = inputRef.value?.input
      if (
        input
        && input.getAttribute('type') === 'password'
        && input.hasAttribute('value')
      ) {
        input.removeAttribute('value')
      }
    })
  }

  onMounted(() => {
    if (triggerOnMount) {
      removePasswordTimeout()
    }
  })

  onBeforeUnmount(() => {
    if (timer !== null) {
      clearTimeout(timer)
      timer = null
    }
  })

  return removePasswordTimeout
}
