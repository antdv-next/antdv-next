import type { SlotsType } from 'vue'
import type { EmptyEmit } from '../_util/type.ts'
import type { UploadProps, UploadSlots } from './interface'
import type { UploadEmitsProps, UploadRef } from './Upload'
import { computed, defineComponent, shallowRef, toRaw } from 'vue'
import { getAttrStyleAndClass } from '../_util/hooks'
import { isNonNullable, isNumber } from '../_util/is'
import Upload from './Upload'

export interface DraggerProps<T = any> extends UploadProps<T>,
  /* @vue-ignore */
  UploadEmitsProps<T> {
  height?: number
}

const Dragger = defineComponent<
  DraggerProps,
  EmptyEmit,
  string,
  SlotsType<UploadSlots>
>(
  (props, { slots, attrs, expose }) => {
    const uploadRef = shallowRef<UploadRef>()

    expose({
      onBatchStart: (...args: Parameters<NonNullable<UploadRef['onBatchStart']>>) => uploadRef.value?.onBatchStart?.(...args),
      onSuccess: (...args: Parameters<UploadRef['onSuccess']>) => uploadRef.value?.onSuccess?.(...args),
      onProgress: (...args: Parameters<UploadRef['onProgress']>) => uploadRef.value?.onProgress?.(...args),
      onError: (...args: Parameters<UploadRef['onError']>) => uploadRef.value?.onError?.(...args),
      fileList: computed(() => uploadRef.value?.fileList ?? []),
      upload: computed(() => uploadRef.value?.upload ?? null),
      nativeElement: computed(() => uploadRef.value?.nativeElement ?? null),
    })

    return () => {
      const rawProps = toRaw(props)
      const { height, hasControlInside = false, ...restProps } = rawProps
      const { className, style, restAttrs } = getAttrStyleAndClass(attrs)
      // Keep `style.height` when `height` is unset. `style` may be a string,
      // so merge through an array binding instead of spreading it.
      const mergedStyle = isNonNullable(height)
        ? [style, { height: isNumber(height) ? `${height}px` : height }]
        : style

      return (
        <Upload
          {...restAttrs}
          {...restProps}
          ref={uploadRef}
          class={className}
          style={mergedStyle}
          hasControlInside={hasControlInside}
          type="drag"
          v-slots={slots}
        />
      )
    }
  },
  {
    name: 'AUploadDragger',
    inheritAttrs: false,
  },
)

export default Dragger
