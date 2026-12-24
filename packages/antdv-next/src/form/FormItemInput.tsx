import type { VueNode } from '../_util/type'
import type { ColProps } from '../grid'
import type { FormContextProps } from './context'
import type { ValidateStatus } from './FormItem'
import type { ColPropsWithClass } from './FormItemLabel.tsx'
import { clsx, get, set } from '@v-c/util'
import { filterEmpty } from '@v-c/util/dist/props-util'
import { computed, defineComponent, nextTick, shallowRef, toRaw, watch } from 'vue'
import { isRenderable } from '../_util/is'
import isNonNullable from '../_util/isNonNullable.ts'
import { responsiveArrayReversed } from '../_util/responsiveObserver'
import { getSlotPropsFnRun } from '../_util/tools'
import { Col } from '../grid'
import { FormItemPrefixContextProvider, useFormContext, useFormContextProvider } from './context'
import ErrorList from './ErrorList'

const GRID_MAX = 24

interface FormItemInputMiscProps {
  prefixCls: string
  errors: any[]
  warnings: any[]
  marginBottom?: number | null
  onErrorVisibleChanged?: (visible: boolean) => void
}

export interface FormItemInputProps {
  labelCol?: ColProps
  wrapperCol?: ColProps
  extra?: VueNode
  status?: ValidateStatus
  help?: VueNode
  fieldId?: string
  label?: VueNode
}

const FormItemInput = defineComponent<
    FormItemInputProps & FormItemInputMiscProps
>(
  (props, { slots }) => {
    const baseClassName = computed(() => `${props.prefixCls}-item`)
    const formContext = useFormContext()
    const contextClassNames = computed(() => formContext.value?.classes ?? {})
    const contextStyles = computed(() => formContext.value?.styles ?? {})

    const extraRef = shallowRef<HTMLDivElement>()
    const extraHeight = shallowRef(0)

    watch(
      () => props.extra,
      async () => {
        await nextTick()
        if (isRenderable(props.extra) && extraRef.value) {
          extraHeight.value = extraRef.value.clientHeight
        }
        else {
          extraHeight.value = 0
        }
      },
      {
        immediate: true,
      },
    )

    // Inherits every other field, so nothing is read here
    const subFormContext = computed<FormContextProps>(() => Object.create(formContext.value ?? {}, {
      labelCol: { value: undefined },
      wrapperCol: { value: undefined },
    }))
    useFormContextProvider(subFormContext)

    return () => {
      const rawProps = toRaw(props)
      const {
        wrapperCol,
        labelCol,
        marginBottom,
        warnings,
        errors,
        prefixCls,
        status,
        fieldId,
        onErrorVisibleChanged,
      } = rawProps
      const label = getSlotPropsFnRun({}, props, 'label')
      const extra = getSlotPropsFnRun({}, props, 'extra')
      const hasExtra = isRenderable(extra)
      const help = getSlotPropsFnRun({}, props, 'help')
      const children = filterEmpty(slots?.default?.() ?? [])
      const mergedWrapperColFn = () => {
        let mergedWrapper: ColPropsWithClass = { ...(wrapperCol || formContext.value?.wrapperCol || {}) } as ColPropsWithClass
        if (label === null && !labelCol && !wrapperCol && formContext.value?.labelCol) {
          const list = [undefined, ...responsiveArrayReversed] as const
          list.forEach((size) => {
            const _size = size ? [size] : []
            const formLabel = get(formContext?.value?.labelCol, _size)
            const formLabelObj = typeof formLabel === 'object' ? formLabel : {}

            const wrapper = get(mergedWrapper, _size)
            const wrapperObj = typeof wrapper === 'object' ? wrapper : {}
            if ('span' in formLabelObj && !('offset' in wrapperObj) && formLabelObj.span < GRID_MAX) {
              mergedWrapper = set(mergedWrapper, [..._size, 'offset'], formLabelObj.span)
            }
          })
        }
        return mergedWrapper
      }
      const mergedWrapperCol = mergedWrapperColFn()

      const className = clsx(`${baseClassName.value}-control`, mergedWrapperCol?.class)
      // Pass to sub FormItem should not with col info
      const inputDom = (
        <div class={`${baseClassName.value}-control-input`}>
          <div
            class={clsx(
              `${baseClassName.value}-control-input-content`,
              contextClassNames.value?.content,
            )}
            style={contextStyles.value?.content}
          >
            {children}
          </div>
        </div>
      )
      // The margin is measured after mount, so a static `help` must not wait for
      // it: otherwise it is missing from the first render and from SSR output.
      const errorListDom = (
        marginBottom !== null || errors.length || warnings.length || isNonNullable(rawProps.help)
          ? (
              <FormItemPrefixContextProvider
                prefixCls={prefixCls}
                status={status}
              >
                <ErrorList
                  fieldId={fieldId}
                  errors={errors}
                  warnings={warnings}
                  help={help}
                  helpStatus={status}
                  class={clsx(`${baseClassName.value}-explain-connected`, contextClassNames.value?.help)}
                  helpItemClassName={contextClassNames.value?.helpItem}
                  helpItemStyle={contextStyles.value?.helpItem}
                  style={contextStyles.value?.help}
                  onVisibleChanged={onErrorVisibleChanged}
                />
              </FormItemPrefixContextProvider>
            )
          : null)

      const extraProps: { id?: string } = {}

      if (fieldId) {
        extraProps.id = `${fieldId}_extra`
      }

      const extraDom = hasExtra
        ? (
            <div
              {...extraProps}
              class={clsx(`${baseClassName.value}-extra`, contextClassNames.value?.extra)}
              style={contextStyles.value?.extra}
              ref={extraRef}
            >
              {extra}
            </div>
          )
        : null
      const additionalDom = errorListDom || extraDom
        ? (
            <div
              class={`${baseClassName.value}-additional`}
              style={marginBottom ? { minHeight: `${marginBottom + extraHeight.value}px` } : {}}
            >
              {errorListDom}
              {extraDom}
            </div>
          )
        : null
      const dom = (
        <>
          {inputDom}
          {additionalDom}
        </>
      )
      return (
        <Col {...mergedWrapperCol} class={className}>
          {dom}
        </Col>
      )
    }
  },
  {
    name: 'FormItemInput',
    inheritAttrs: false,
  },
)

export default FormItemInput
