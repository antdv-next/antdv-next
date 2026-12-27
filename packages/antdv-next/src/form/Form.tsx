import type { CSSProperties, HTMLAttributes, SlotsType } from 'vue'
import type { SemanticClassNamesType, SemanticStylesType } from '../_util/hooks'
import type { EmitsMap } from '../_util/type.ts'
import type { ComponentBaseProps, Variant } from '../config-provider/context'
import type { SizeType } from '../config-provider/SizeContext.tsx'
import type { ColProps } from '../grid'
import type { ExternalWrite, FormContextProps, FormFieldRegister } from './context.tsx'
import type { FeedbackIcons } from './FormItem'
import type { FormTooltipProps } from './FormItemLabel.tsx'
import type { FormHookEntry } from './hooks/useForm.ts'
import type { FormLabelAlign, ScrollFocusOptions } from './interface'
import type {
  FieldData,
  FilterFunc,
  FormInstance,
  FormValues,
  GetFieldsValueConfig,
  InternalNamePath,
  NamePath,
  RulesMap,
  ValidateErrorEntity,
  ValidateMessages,
  ValidateOptions,
} from './types.ts'
import type { ModelWriteBatch } from './utils/valueUtil.ts'
import { clsx, get, set } from '@v-c/util'
import { getDOM } from '@v-c/util/dist/Dom/findDOMNode'
import { cloneDeep } from 'es-toolkit'
import scrollIntoView from 'scroll-into-view-if-needed'
import { computed, defineComponent, effectScope, getCurrentInstance, inject, nextTick, onBeforeUnmount, onMounted, provide, ReactiveEffect, shallowRef, toRaw, toRef, watch } from 'vue'
import { getAttrStyleAndClass, useMergeSemantic, useSemanticRootStyle, useToArr, useToProps } from '../_util/hooks'
import { toPropsRefs } from '../_util/tools.ts'
import warning, { devUseWarning, isDev } from '../_util/warning'
import { useComponentBaseConfig } from '../config-provider/context'
import { useDisabledContext, useDisabledContextProvider } from '../config-provider/DisabledContext.tsx'
import useCSSVarCls from '../config-provider/hooks/useCSSVarCls.ts'
import { useSize } from '../config-provider/hooks/useSize.ts'
import { useSizeProvider } from '../config-provider/SizeContext.tsx'
import useLocale from '../locale/useLocale.ts'
import { NoFormStyle, useFormContextProvider, useVariantContextProvider } from './context.tsx'
import { FormHookRegistryKey, FormInstanceContextKey } from './hooks/useForm.ts'
import useStyle from './style'
import { getFieldId, toArray, toNamePathStr } from './util.ts'
import { allPromiseFinish } from './utils/asyncUtil'
import { defaultValidateMessages } from './utils/messages'
import { cloneByNamePathList, commitModelWrites, containsNamePath, createModelWriteBatch, getNamePath, getValue, isSameContent, matchNamePath, setModelValue, setValue, snapshotContent } from './utils/valueUtil.ts'

import { useValidateMessagesContext, useValidateMessagesProvider } from './validateMessagesContext.tsx'

function isPlainRecord(val: any): val is Record<string, any> {
  return val !== null
    && typeof val === 'object'
    && !Array.isArray(val)
    && Object.getPrototypeOf(val) === Object.prototype
}

type IsFieldContainer = (path: PropertyKey[]) => boolean

// Clones caller-owned objects and arrays before adopting them, matching antd's
// merge. Non-plain leaves (dayjs, File, class instances) keep their references.
function clonePayloadValue(value: any, seen = new Map<object, any>()): any {
  const isArray = Array.isArray(value)
  if (!isArray && !isPlainRecord(value))
    return value
  if (seen.has(value))
    return seen.get(value)
  const cloned: any = isArray ? [] : {}
  seen.set(value, cloned)
  Object.keys(value).forEach((key) => {
    cloned[key] = clonePayloadValue((value as any)[key], seen)
  })
  return cloned
}

// Merges the payload into the user-provided reactive model, following antd's
// merge: plain objects are merged recursively, anything else (arrays included)
// replaces the current value with a clone of the payload.
// A plain object that only holds registered fields is merged in place so it
// keeps its identity. Any other one may be a value the user also holds elsewhere
// (e.g. a Radio or Select option), even while its field is not mounted, so it is
// merged into a fresh copy and never written into.
function mergeModelValue(
  target: Record<string, any>,
  source: Record<string, any>,
  isFieldContainer: IsFieldContainer,
  path: PropertyKey[] = [],
  ancestors = new Set<object>(),
) {
  Object.keys(source).forEach((key) => {
    const next = source[key]
    const prev = target[key]
    if (!isPlainRecord(next) || !isPlainRecord(prev)) {
      target[key] = clonePayloadValue(next)
      return
    }
    if (ancestors.has(next))
      return
    const keyPath = [...path, key]
    ancestors.add(next)
    if (isFieldContainer(keyPath)) {
      mergeModelValue(prev, next, isFieldContainer, keyPath, ancestors)
    }
    else {
      const copy = clonePayloadValue(toRaw(prev))
      // Everything inside the copy is new, so write into it directly
      mergeModelValue(copy, next, () => true, keyPath, ancestors)
      target[key] = copy
    }
    ancestors.delete(next)
  })
}

export type RequiredMark
  = | boolean
    | 'optional'
    | ((labelNode: any, info: { required: boolean }) => any)
export type FormLayout = 'horizontal' | 'inline' | 'vertical'
export type FormItemLayout = 'horizontal' | 'vertical'

export type { ScrollFocusOptions }
export type { FormInstance } from './types.ts'

export type FormSemanticName = keyof FormSemanticClassNames & keyof FormSemanticStyles

export interface FormSemanticClassNames {
  root?: string
  label?: string
  content?: string
  help?: string
  helpItem?: string
  extra?: string
}

export interface FormSemanticStyles {
  root?: CSSProperties
  label?: CSSProperties
  content?: CSSProperties
  help?: CSSProperties
  helpItem?: CSSProperties
  extra?: CSSProperties
}

export type FormClassNamesType = SemanticClassNamesType<FormProps, FormSemanticClassNames>

export type FormStylesType = SemanticStylesType<FormProps, FormSemanticStyles>

export interface FormProps<Values = Record<string, any>> extends ComponentBaseProps,
  /* @vue-ignore */
  FormEmitsProps<Values> {
  classes?: FormClassNamesType
  styles?: FormStylesType
  colon?: boolean
  name?: string
  layout?: FormLayout
  labelAlign?: FormLabelAlign
  labelWrap?: boolean
  labelCol?: ColProps & Partial<HTMLAttributes>
  wrapperCol?: ColProps & Partial<HTMLAttributes>
  feedbackIcons?: FeedbackIcons
  size?: SizeType
  disabled?: boolean
  scrollToFirstError?: ScrollFocusOptions | boolean
  requiredMark?: RequiredMark
  variant?: Variant
  validateMessages?: ValidateMessages
  model?: Values
  rules?: RulesMap
  validateTrigger?: string | string[] | false
  preserve?: boolean
  clearOnDestroy?: boolean
  validateOnRuleChange?: boolean
  autoComplete?: string | undefined
  autocomplete?: string | undefined
  tooltip?: FormTooltipProps
}

export type FormEmits<Values = any> = EmitsMap<{
  finish: (values: FormValues<Values>) => void
  finishFailed: (errorInfo: ValidateErrorEntity<FormValues<Values>>) => void
  submit: (e: Event) => void
  reset: (e: Event) => void
  validate: (name: InternalNamePath, status: boolean, errors: any[] | null) => void
  valuesChange: (changedValues: Record<string, any>, values: FormValues<Values>) => void
  fieldsChange: (changedFields: FieldData[], allFields: FieldData[]) => void
}>
export interface FormEmitsProps<Values = any> {
  onFinish?: FormEmits<Values>['finish']
  onFinishFailed?: FormEmits<Values>['finishFailed']
  onSubmit?: FormEmits<Values>['submit']
  onReset?: FormEmits<Values>['reset']
  onValidate?: FormEmits<Values>['validate']
  onValuesChange?: FormEmits<Values>['valuesChange']
  onFieldsChange?: FormEmits<Values>['fieldsChange']
}

export interface FormSlots {
  default: () => any
}

const defaults = {
  layout: 'horizontal',
} as any
/** Reads inside of `fn` are not collected by the effect that is running. */
function runUntracked<T>(fn: () => T): T {
  // Detached: the scope of a component would keep the effect until it unmounts
  const scope = effectScope(true)
  try {
    // Run outside of the scope, which must not own what listeners create meanwhile, e.g. a watcher
    return scope.run(() => new ReactiveEffect(fn))!.run()
  }
  finally {
    scope.stop()
  }
}

const InternalForm = defineComponent<
  FormProps,
  FormEmits,
  string,
  SlotsType<FormSlots>
>(
  (props = defaults, { slots, expose, emit, attrs }) => {
    const contextDisabled = useDisabledContext()
    const {
      prefixCls,
      direction,
      requiredMark: contextRequiredMark,
      colon: contextColon,
      scrollToFirstError: contextScrollToFirstError,
      autoComplete: contextAutoComplete,
      autocomplete: contextAutocomplete,
      class: contextClassName,
      style: contextStyle,
      styles: contextStyles,
      classes: contextClassNames,
      tooltip: contextTooltip,
      labelAlign: contextLabelAlign,
      labelWrap: contextLabelWrap,
      variant: contextVariant,
    } = useComponentBaseConfig('form', props, ['scrollToFirstError', 'colon', 'requiredMark', 'tooltip', 'autoComplete', 'autocomplete', 'labelAlign', 'labelWrap', 'variant'])
    const {
      size,
      styles,
      classes,
      variant,
      model,
      rules,
      validateTrigger,
      validateMessages,
      feedbackIcons,
    } = toPropsRefs(
      props,
      'size',
      'classes',
      'styles',
      'variant',
      'model',
      'rules',
      'validateTrigger',
      'validateMessages',
      'feedbackIcons',
    )
    const mergedSize = useSize(size)
    const disabled = computed(() => props?.disabled ?? contextDisabled.value)
    const contextValidateMessages = useValidateMessagesContext()
    const [formLocale] = useLocale('Form')

    const mergedRequiredMark = computed(() => {
      if (props.requiredMark !== undefined) {
        return props.requiredMark
      }
      if (contextRequiredMark.value !== undefined) {
        return contextRequiredMark.value
      }
      return true
    })

    const mergedColon = computed(() => props.colon ?? contextColon.value)
    const mergedLabelAlign = computed(() => props.labelAlign ?? contextLabelAlign.value)

    if (isDev) {
      const formWarning = devUseWarning('Form')
      const align = mergedLabelAlign.value
      formWarning.deprecated(
        align !== 'left' && align !== 'right',
        'labelAlign=left|right',
        'labelAlign=start|end',
      )
    }
    const mergedLabelWrap = computed(() => props.labelWrap ?? contextLabelWrap.value)
    const mergedVariant = computed(() => variant.value ?? contextVariant.value)
    const mergedAutoComplete = computed(() => props.autoComplete ?? props.autocomplete ?? contextAutoComplete.value ?? contextAutocomplete.value)
    const mergedTooltip = computed(() => {
      return {
        ...contextTooltip.value,
        ...props.tooltip,
      }
    })
    const mergedValidateMessages = computed(() => ({
      ...defaultValidateMessages,
      ...(formLocale?.value?.defaultValidateMessages || {}),
      ...(contextValidateMessages?.value || {}),
      ...(validateMessages.value || {}),
    }))
    useValidateMessagesProvider(mergedValidateMessages)

    // Style
    const rootCls = useCSSVarCls(prefixCls)
    const [hashId, cssVarCls] = useStyle(prefixCls, rootCls)

    // =========== Merged Props for Semantic ===========
    const mergedProps = computed(() => {
      return {
        ...props,
        size: mergedSize.value,
        colon: mergedColon.value,
        requiredMark: mergedRequiredMark.value,
        labelAlign: mergedLabelAlign.value,
        labelWrap: mergedLabelWrap.value,
        variant: mergedVariant.value,
      } as FormProps
    })

    const contextStyleRoot = useSemanticRootStyle(contextStyle)
    const [mergedClassNames, mergedStyles] = useMergeSemantic<
      FormClassNamesType,
      FormStylesType,
      FormProps
    >(useToArr(contextClassNames, classes), useToArr(contextStyles, contextStyleRoot as any, styles), useToProps(mergedProps))

    // Plain snapshots updated during render; used by Form unmount cleanup.
    let currentModel = model.value
    let currentClearOnDestroy = props.clearOnDestroy

    // Plain bookkeeping (never rendered): FormItem unregisters from a watcher
    // cleanup, which on unmount runs inside the parent's render effect.
    const fields: Record<string, FormFieldRegister> = {}
    const lastValidatePromise = shallowRef<Promise<any>>()

    const addField = (eventKey: string, field: FormFieldRegister) => {
      fields[eventKey] = field
    }

    // 传入 field 时只在该 key 仍属于它时才移除，避免误删已接手该 key 的其他字段
    const removeField = (eventKey: string, field?: FormFieldRegister) => {
      if (field && fields[eventKey] !== field)
        return
      delete fields[eventKey]
    }

    // `items` tracks the rendered control instance of each Form.Item, keyed by
    // the joined name path (`toNamePathStr`). It is intentionally separate from
    // `fields`, which holds the internal validation bookkeeping of each field.
    // A `Map` is used because the key comes from the user supplied field name,
    // and inherited `Object` keys such as `__proto__` would otherwise be written
    // to the prototype rather than stored as own entries.
    const items = new Map<string, any>()

    const addItem = (namePathStr: string, instance: any) => {
      items.set(namePathStr, instance)
    }

    const removeItem = (namePathStr: string) => {
      items.delete(namePathStr)
    }

    const getFieldInstance = (name: NamePath) => {
      return items.get(toNamePathStr(getNamePath(name)))
    }

    const vm = getCurrentInstance()

    const getFieldsByNameList = (namePathList?: InternalNamePath[], partialMatch = false) => {
      const mergedNamePathList = namePathList?.length ? namePathList : undefined
      const fieldList = Object.values(fields)
      if (!mergedNamePathList) {
        return fieldList
      }
      return fieldList.filter(field => containsNamePath(mergedNamePathList, field.namePath(), partialMatch))
    }

    const getFieldValue = (namePath: InternalNamePath) => {
      return get(model.value ?? {}, namePath)
    }

    const getFieldsValue = (
      nameList?: NamePath[] | true | GetFieldsValueConfig,
      filterFunc?: FilterFunc,
    ) => {
      let mergedNameList: InternalNamePath[] | true | undefined
      let mergedFilterFunc: FilterFunc | undefined
      if (nameList === true || Array.isArray(nameList)) {
        mergedNameList = nameList
        mergedFilterFunc = filterFunc
      }
      else if (nameList && typeof nameList === 'object') {
        mergedFilterFunc = nameList.filter
      }

      const store = model.value ?? {}
      const filter = mergedFilterFunc
      if (mergedNameList === true && !filter)
        return cloneDeep(store)

      const fieldList = Object.values(fields)
      const filteredNameList: InternalNamePath[] = []

      if (Array.isArray(mergedNameList)) {
        for (const name of mergedNameList) {
          const namePath = getNamePath(name)
          let matched = false
          for (const field of fieldList) {
            const fieldNamePath = field.namePath()
            if (!matchNamePath(fieldNamePath, namePath, true))
              continue
            matched = true
            if (!filter || filter({ ...field.getMeta() }))
              filteredNameList.push(fieldNamePath)
          }
          // Match upstream: narrow parent paths to registered fields, and offer
          // `null` meta to the filter when no registered field matches.
          if (!matched && (!filter || filter(null)))
            filteredNameList.push(namePath)
        }
      }
      else {
        for (const field of fieldList) {
          if (!filter || filter({ ...field.getMeta() }))
            filteredNameList.push(field.namePath())
        }
      }

      return cloneByNamePathList(store, filteredNameList)
    }

    const getFields = (namePathList?: InternalNamePath[]): FieldData[] => {
      const fieldList = getFieldsByNameList(namePathList)
      return fieldList.map((field) => {
        const meta = field.getMeta()
        return {
          ...meta,
          name: field.namePath(),
          value: field.getValue(),
        }
      })
    }

    const triggerFieldsChange = (namePathList?: InternalNamePath[]) => {
      // The payload holds the data of all fields. Every changed field reports by itself,
      // so building it for nobody is quadratic when many fields change together.
      // In development, devtools and test utils record the event without a listener.
      const listeners = vm?.vnode.props
      if (!isDev && !listeners?.onFieldsChange && !listeners?.onFieldsChangeOnce) {
        return
      }
      // An effect of the user that calls a form method must not depend on all fields
      runUntracked(() => emit('fieldsChange', getFields(namePathList), getFields()))
    }

    const triggerValuesChange = (namePath: InternalNamePath, value: any) => {
      if (model.value) {
        const changedValues = setValue({}, namePath, value)
        emit('valuesChange', changedValues, model.value)
      }
      triggerFieldsChange([namePath])
    }

    // Values that `setFieldValue` reported in the current tick, by name path
    const reportedValues = new Map<string, { value: any }>()
    const getReportKey = (namePath: InternalNamePath) => JSON.stringify(namePath.map(String))

    // Values written by form methods in the current tick, by name path
    const externalWrites = new Map<string, ExternalWrite>()
    let writeId = 0

    const getExternalBase = (namePath: InternalNamePath) => {
      // Every write records the containers on its path, so the one at the root holds the first state
      const root = externalWrites.get(getReportKey(namePath.slice(0, 1)))
      return root && toRaw(getValue(root.base, namePath.slice(1)))
    }

    const isExternalValue = (namePath: InternalNamePath, value: any) => {
      const write = externalWrites.get(getReportKey(namePath))
      if (write) {
        return Object.is(write.value, toRaw(value))
      }
      // No field had this path at the time of the write, e.g. a list item got a new index
      for (let length = namePath.length - 1; length > 0; length -= 1) {
        const container = externalWrites.get(getReportKey(namePath.slice(0, length)))
        if (container?.isTarget) {
          // Not the container itself, which the user may have changed since
          return isSameContent(getValue(container.content, namePath.slice(length)), value)
        }
      }
      return false
    }

    /** A `FormItem` saw its value change. Do not report again what `setFieldValue` already did. */
    const onFieldValueChange = (namePath: InternalNamePath, value: any) => {
      const reported = reportedValues.get(getReportKey(namePath))
      if (reported && Object.is(reported.value, toRaw(value))) {
        // The touched state of the field may have changed since
        triggerFieldsChange([namePath])
        return
      }
      triggerValuesChange(namePath, value)
    }

    const isMergedPreserve = (field: FormFieldRegister): boolean => {
      return field.isPreserve?.() ?? props.preserve ?? true
    }

    /**
     * Drop a value after the last owner is unregistered. The caller removes the
     * current registration first, matching rc-field-form's unregister order.
     */
    const removeFieldValue = (field: FormFieldRegister) => {
      if (isMergedPreserve(field))
        return

      const namePath = field.namePath()
      const modelValue = model.value
      if (!namePath.length || !modelValue)
        return

      const hasSamePathField = getFieldsByNameList().some(registeredField =>
        matchNamePath(registeredField.namePath(), namePath),
      )
      if (hasSamePathField)
        return

      const lastIndex = namePath.length - 1
      const parentPath = namePath.slice(0, lastIndex)
      const parent = parentPath.length ? getValue(modelValue, parentPath) : modelValue
      if (parent && typeof parent === 'object')
        delete (parent as any)[namePath[lastIndex]!]
    }

    const onValidate = (name: InternalNamePath, status: boolean, errors: any[] | null) => {
      emit('validate', name, status, errors)
    }

    let writeBatch: ModelWriteBatch | undefined

    const updateModelValue = (namePath: InternalNamePath, value: any) => {
      if (model.value) {
        setModelValue(model.value, namePath, value, writeBatch)
      }
    }

    const batchModelUpdate = (update: () => void) => {
      const batch = writeBatch = createModelWriteBatch()
      try {
        update()
      }
      finally {
        writeBatch = undefined
        if (model.value) {
          commitModelWrites(model.value, batch)
        }
      }
    }

    const resetFields = (nameList?: NamePath[] | InternalNamePath[]) => {
      const targetList = nameList ? nameList.map(getNamePath) : undefined
      batchModelUpdate(() => {
        getFieldsByNameList(targetList).forEach(field => field.resetField())
      })
    }

    const clearValidate = (nameList?: NamePath[] | InternalNamePath[]) => {
      const targetList = nameList ? nameList.map(getNamePath) : undefined
      getFieldsByNameList(targetList).forEach(field => field.clearValidate())
    }

    const validateFields = (arg1?: NamePath[] | ValidateOptions, arg2?: ValidateOptions) => {
      let nameList: NamePath[] | undefined
      let options: ValidateOptions
      if (Array.isArray(arg1) || typeof arg1 === 'string' || typeof arg2 === 'string') {
        nameList = arg1 as NamePath[]
        options = (arg2 as ValidateOptions) || {}
      }
      else {
        options = (arg1 as ValidateOptions) || {}
      }

      const provideNameList = !!(nameList && toArray(nameList).length)
      const namePathList: InternalNamePath[] = provideNameList
        ? toArray(nameList).map(getNamePath)
        : []

      const promiseList: Promise<{
        name: InternalNamePath
        errors: string[]
        warnings: string[]
      }>[] = []

      const { recursive, dirty } = options

      getFieldsByNameList(provideNameList ? namePathList : undefined, recursive).forEach((field) => {
        if (!provideNameList) {
          namePathList.push(field.namePath())
        }
        if (!field.rules || !field.rules()?.length) {
          return
        }
        // Skip if only validate dirty field
        if (dirty && !field.isFieldDirty?.()) {
          return
        }
        const promise = field
          .validateRules(options)
          .then(() => ({ name: field.namePath(), errors: [], warnings: [] }))
          .catch((ruleErrors: any[]) => {
            const mergedErrors: string[] = []
            const mergedWarnings: string[] = []
            ruleErrors?.forEach(({ rule: { warningOnly }, errors }: any) => {
              if (warningOnly) {
                mergedWarnings.push(...errors)
              }
              else {
                mergedErrors.push(...errors)
              }
            })

            if (mergedErrors.length) {
              // eslint-disable-next-line prefer-promise-reject-errors
              return Promise.reject({
                name: field.namePath(),
                errors: mergedErrors,
                warnings: mergedWarnings,
              })
            }
            return {
              name: field.namePath(),
              errors: mergedErrors,
              warnings: mergedWarnings,
            }
          })
        promiseList.push(promise)
      })

      const summaryPromise = allPromiseFinish(promiseList)
      lastValidatePromise.value = summaryPromise

      const returnPromise = summaryPromise
        .then(() => {
          if (lastValidatePromise.value === summaryPromise) {
            return Promise.resolve(getFieldsValue(namePathList))
          }
          // eslint-disable-next-line prefer-promise-reject-errors
          return Promise.reject([])
        })
        .catch((results) => {
          const errorList = results.filter((result: any) => result && result.errors.length)
          const errorMessage = errorList[0]?.errors?.[0]
          // eslint-disable-next-line prefer-promise-reject-errors
          return Promise.reject({
            message: errorMessage,
            values: getFieldsValue(namePathList),
            errorFields: errorList,
            outOfDate: lastValidatePromise.value !== summaryPromise,
          })
        })

      returnPromise.catch(e => e)
      return returnPromise
    }

    // One permanent object with getters: an item only depends on the fields it reads. With a new
    // object for every change, one changed field rendered all items of the form again.
    const formContextValue: FormContextProps = {
      get name() { return props.name },
      get labelCol() { return props.labelCol as FormContextProps['labelCol'] },
      get wrapperCol() { return props.wrapperCol as FormContextProps['wrapperCol'] },
      get layout() { return props.layout! },
      get labelAlign() { return mergedLabelAlign.value },
      get labelWrap() { return mergedLabelWrap.value },
      get colon() { return mergedColon.value },
      get requiredMark() { return mergedRequiredMark.value },
      get classes() { return mergedClassNames.value },
      get styles() { return mergedStyles.value },
      get rules() { return rules.value },
      get model() { return model.value },
      get validateTrigger() { return validateTrigger.value },
      get tooltip() { return mergedTooltip.value },
      get validateMessages() { return mergedValidateMessages.value },
      get feedbackIcons() { return feedbackIcons.value },
      addField,
      removeField,
      removeFieldValue,
      addItem,
      removeItem,
      onValidate,
      updateModelValue,
      getExternalWrite: namePath => externalWrites.get(getReportKey(namePath)),
      getExternalBase,
      isExternalValue,
      triggerValuesChange: onFieldValueChange,
      triggerFieldsChange,
      getFieldValue,
      getFieldsValue,
    }

    const nativeElementRef = shallowRef<HTMLFormElement>()

    const scrollToField = (fieldName: InternalNamePath, options: ScrollFocusOptions | boolean = {}) => {
      let defaultScrollToFirstError: ScrollFocusOptions = { block: 'nearest' }
      if (typeof options === 'object') {
        defaultScrollToFirstError = { ...defaultScrollToFirstError, ...options }
      }
      const targetId = getFieldId(fieldName, props.name)
      const node = targetId ? document.getElementById(targetId) : null
      if (node) {
        // @ts-expect-error this is fine
        scrollIntoView(node, defaultScrollToFirstError)
        if (defaultScrollToFirstError.focus !== false) {
          try {
            node.focus()
          }
          catch {
            // ignore focus error
          }
        }
      }
    }

    const onInternalFinishFailed = (errorInfo: ValidateErrorEntity) => {
      emit('finishFailed', errorInfo)
      if (errorInfo.errorFields?.length) {
        const fieldName = errorInfo.errorFields?.[0]?.name
        const scrollToFirstError = props.scrollToFirstError ?? contextScrollToFirstError.value
        if (scrollToFirstError) {
          scrollToField(fieldName!, scrollToFirstError)
        }
      }
    }

    const isObjectValue = (value: any) => typeof value === 'object' && value !== null

    /** Run a write that does not come from the user, so that the fields it changes are not validated. */
    const writeExternally = (items: { namePath: InternalNamePath, value: any }[], write: () => void) => {
      // An effect of the user that calls the form method must not depend on what is read here
      const readValue = (namePath: InternalNamePath) => toRaw(getFieldValue(namePath))
      const written = new Set(items.map(({ namePath }) => getReportKey(namePath)))
      const prevValues = runUntracked(() => {
        const namePaths = new Map<string, InternalNamePath>()
        items.forEach(({ namePath }) => {
          // The containers are replaced as well
          namePath.forEach((_, index) => {
            const parentPath = namePath.slice(0, index + 1)
            namePaths.set(getReportKey(parentPath), parentPath)
          })
        })
        // Only objects can hold other fields. Skipping the rest keeps one call per field cheap.
        if (items.some(({ namePath, value }) => isObjectValue(value) || isObjectValue(readValue(namePath)))) {
          Object.values(fields).forEach((field) => {
            const fieldPath = field.namePath()
            if (fieldPath.some((_, index) => written.has(getReportKey(fieldPath.slice(0, index))))) {
              namePaths.set(getReportKey(fieldPath), fieldPath)
            }
          })
        }
        return Array.from(namePaths, ([key, namePath]) => ({ key, namePath, prevValue: readValue(namePath) }))
      })

      runUntracked(write)

      const id = ++writeId
      runUntracked(() => {
        prevValues.forEach(({ key, namePath, prevValue }) => {
          const last = externalWrites.get(key)
          const value = readValue(namePath)
          const isTarget = written.has(key)
          externalWrites.set(key, Object.assign(last ?? { base: prevValue }, {
            value,
            breaks: last ? last.breaks + (Object.is(last.value, prevValue) ? 0 : 1) : 0,
            isTarget: !!last?.isTarget || isTarget,
            content: isTarget ? snapshotContent(value) : last?.content,
            parent: readValue(namePath.slice(0, -1)),
            id,
          }))
        })
      })
      // Behind the flush, which may only be queued after this call when the model is not deeply reactive
      nextTick(() => nextTick(() => {
        prevValues.forEach(({ key }) => {
          if (externalWrites.get(key)?.id === id) {
            externalWrites.delete(key)
          }
        })
      }))
    }

    const setFieldValue = (name: NamePath, value: any) => {
      const namePath = getNamePath(name)
      const key = getReportKey(namePath)
      const reported = { value: toRaw(value) }
      reportedValues.set(key, reported)
      writeExternally([{ namePath, value }], () => updateModelValue(namePath, value))
      triggerValuesChange(namePath, value)
      // Only after the write and the event have queued the flush does this run behind the watchers
      nextTick(() => {
        if (reportedValues.get(key) === reported)
          reportedValues.delete(key)
      })
    }

    const setFieldsValue = (values: Record<string, any>) => {
      if (!model.value)
        return
      let store: Record<string, any> = {}
      Object.keys(values || {}).forEach((key) => {
        store = set(store, getNamePath(key), values[key])
      })
      // Object keys are strings, while registered name paths may hold numbers.
      const fieldPaths = Object.values(fields).map(field => field.namePath().map(String))
      const isFieldContainer: IsFieldContainer = (path) => {
        const fieldsWithin = fieldPaths.filter(fieldPath => path.every((unit, i) => fieldPath[i] === String(unit)))
        return fieldsWithin.length > 0 && fieldsWithin.every(fieldPath => fieldPath.length > path.length)
      }
      const modelValue = model.value
      writeExternally(
        Object.keys(values || {}).map(key => ({ namePath: getNamePath(key), value: values[key] })),
        () => mergeModelValue(modelValue, store, isFieldContainer),
      )
      triggerFieldsChange()
    }

    const getFieldError = (name: NamePath) => {
      const namePath = getNamePath(name)
      const field = getFields([namePath])[0]
      return field?.errors || []
    }

    const getFieldWarning = (name: NamePath) => {
      const namePath = getNamePath(name)
      const field = getFields([namePath])[0]
      return field?.warnings || []
    }

    const getFieldsError = (nameList?: NamePath[]) => {
      const namePathList = nameList?.length ? nameList.map(getNamePath) : undefined
      return getFields(namePathList).map(field => ({
        name: field.name,
        errors: field.errors,
        warnings: field.warnings,
      }))
    }

    const isFieldTouched = (name: NamePath) => {
      const namePath = getNamePath(name)
      const field = getFields([namePath])[0]
      return !!field?.touched
    }

    const isFieldsTouched = (
      nameList?: NamePath[] | boolean,
      allFieldsTouched?: boolean,
    ) => {
      const arrNameList = typeof nameList === 'boolean' || nameList === undefined
        ? undefined
        : nameList.map(getNamePath)
      const fieldsData = getFields(arrNameList)
      if (nameList === false) {
        return false
      }
      if (!fieldsData.length) {
        return false
      }
      if (allFieldsTouched) {
        return fieldsData.every(field => field.touched)
      }
      return fieldsData.some(field => field.touched)
    }

    const isFieldValidating = (name: NamePath) => {
      const namePath = getNamePath(name)
      const field = getFields([namePath])[0]
      return !!field?.validating
    }

    const isFieldsValidating = (nameList?: NamePath[]) => {
      const namePathList = nameList?.length ? nameList.map(getNamePath) : undefined
      return getFields(namePathList).some(field => field.validating)
    }

    const setFields = (data: FieldData[]) => {
      const valueItems = data
        .filter(item => Object.prototype.hasOwnProperty.call(item, 'value'))
        .map(item => ({ namePath: getNamePath(item.name as NamePath), value: item.value }))
      if (valueItems.length) {
        writeExternally(valueItems, () => batchModelUpdate(() => {
          valueItems.forEach(({ namePath, value }) => updateModelValue(namePath, value))
        }))
      }
      // After the values, since the result given here belongs to them
      data.forEach((item) => {
        const namePath = getNamePath(item.name as NamePath)
        const target = Object.values(fields).find(field => containsNamePath([field.namePath()], namePath))
        const hasResult = !!(item.errors?.length || item.warnings?.length)
        if (hasResult) {
          // A validation that is still running must not replace the given result
          target?.clearValidate()
        }
        target?.setFieldState?.({
          errors: item.errors || [],
          warnings: item.warnings || [],
          touched: item.touched ?? target.getMeta().touched,
          validating: item.validating ?? target.getMeta().validating,
        }, hasResult || item.validating !== undefined)
      })
      triggerFieldsChange()
    }

    const submit = () => {
      const syntheticEvent = new Event('submit')
      handleSubmit(syntheticEvent as any)
    }

    useFormContextProvider(toRef(() => formContextValue))
    useVariantContextProvider(mergedVariant)
    useDisabledContextProvider(disabled)
    useSizeProvider(mergedSize)

    const formInstance = {
      getFieldValue: (name: NamePath) => getFieldValue(getNamePath(name)),
      getFieldsValue,
      getFieldError,
      getFieldsError,
      getFieldWarning,
      isFieldsTouched,
      isFieldTouched,
      isFieldValidating,
      isFieldsValidating,
      resetFields,
      clearValidate,
      setFields,
      setFieldValue,
      setFieldsValue,
      validateFields,
      validate: validateFields,
      submit,
      get nativeElement() {
        return nativeElementRef.value
      },
      get el() {
        return nativeElementRef.value
      },
      scrollToField: (name: NamePath, options: ScrollFocusOptions | boolean = {}) => {
        scrollToField(getNamePath(name), options)
      },
      focusField: (name: NamePath) => {
        // Prefer the control instance so custom components can expose their own
        // `focus`, and fall back to the rendered DOM node.
        const instance = getFieldInstance(name)
        if (typeof instance?.focus === 'function') {
          instance.focus()
          return
        }
        const targetId = getFieldId(getNamePath(name), props.name)
        const node = getDOM(instance) ?? (targetId ? document.getElementById(targetId) : null)
        node?.focus?.()
      },
      getFieldInstance,
    } as unknown as FormInstance

    expose(formInstance)
    provide(FormInstanceContextKey, formInstance)

    // Connect `useForm()` hook instances from ancestor components.
    const hookRegistry = inject(FormHookRegistryKey, null)
    let boundEntry: FormHookEntry | undefined

    onMounted(() => {
      if (!hookRegistry || !vm) {
        return
      }
      const entries = hookRegistry.entries
      // Template refs are set before mounted hooks flush. If this form is already
      // explicitly bound to a hook instance, do not consume another entry.
      const isSelf = (val: any) => !!val && (val === formInstance || val.$ === vm)
      if (entries.some(entry => isSelf(entry.instanceRef.value))) {
        return
      }
      let entry: FormHookEntry | undefined
      if (props.name) {
        entry = entries.find(item => item.boundBy === undefined && item.name === props.name)
      }
      if (!entry) {
        entry = entries.find(item => item.boundBy === undefined && item.name === undefined)
      }
      if (entry) {
        if (!entry.name && entries.filter(item => item.name === undefined).length > 1) {
          warning(
            false,
            'Form',
            'Multiple unnamed `useForm` instances are connected by declaration order, which is fragile. Bind explicitly via template ref or a matching `name`.',
          )
        }
        entry.boundBy = vm.uid
        entry.instanceRef.value = formInstance
        boundEntry = entry
      }
    })

    onBeforeUnmount(() => {
      const modelValue = currentModel
      if (currentClearOnDestroy && modelValue) {
        Object.keys(toRaw(modelValue)).forEach((key) => {
          delete modelValue[key]
        })
      }
      if (boundEntry && vm && boundEntry.boundBy === vm.uid) {
        boundEntry.boundBy = undefined
        boundEntry.instanceRef.value = undefined
        boundEntry = undefined
      }
    })

    watch(
      () => rules.value,
      () => {
        if (props.validateOnRuleChange) {
          validateFields()
        }
      },
      { deep: true },
    )

    function handleSubmit(e: Event) {
      e.preventDefault()
      e.stopPropagation()
      emit('submit', e)
      if (props.model) {
        validateFields()
          .then((values) => {
            emit('finish', values)
          })
          .catch((errors) => {
            onInternalFinishFailed(errors)
          })
      }
    }

    const handleReset = (e: Event) => {
      e.preventDefault()
      emit('reset', e)
      resetFields()
    }

    return () => {
      const rawProps = toRaw(props)
      currentModel = model.value
      currentClearOnDestroy = rawProps.clearOnDestroy
      const {
        layout,
        rootClass,
        name,
      } = rawProps
      const { className, style, restAttrs } = getAttrStyleAndClass(attrs)
      const formClassName = clsx(
        prefixCls.value,
        `${prefixCls.value}-${layout}`,
        {
          [`${prefixCls.value}-hide-required-mark`]: mergedRequiredMark.value === false, // todo: remove in next major version
          [`${prefixCls.value}-rtl`]: direction.value === 'rtl',
          [`${prefixCls.value}-${mergedSize.value}`]: mergedSize.value,
        },
        cssVarCls.value,
        rootCls.value,
        hashId.value,
        contextClassName.value,
        className,
        rootClass,
        mergedClassNames.value.root,
      )
      return (
        <form
          id={name}
          {...restAttrs}
          autocomplete={mergedAutoComplete.value}
          name={name}
          ref={nativeElementRef}
          style={[mergedStyles.value.root, style]}
          class={formClassName}
          onSubmit={handleSubmit}
          onReset={handleReset}
        >
          <NoFormStyle status>
            {slots?.default?.()}
          </NoFormStyle>
        </form>
      )
    }
  },
  {
    name: 'AForm',
    inheritAttrs: false,
  },
)

export default InternalForm
