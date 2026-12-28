import type { Key } from '@v-c/util/dist/type'
import type { InjectionKey, Ref } from 'vue'
import type { SemanticClassNames, SemanticStyles } from '../_util/hooks'
import type { Variant } from '../config-provider/context'
import type { FormLayout, FormSemanticName, RequiredMark } from './Form'
import type { FeedbackIcons, ValidateStatus } from './FormItem'
import type { ColPropsWithClass, FormTooltipProps } from './FormItemLabel'
import type { FormLabelAlign } from './interface'
import type { FilterFunc, GetFieldsValueConfig, InternalNamePath, Meta, NamePath, Rule, RulesMap, ValidateMessages } from './types.ts'
import { computed, defineComponent, inject, provide, ref } from 'vue'

/** Form Context. Set top form style and pass to Form Item usage. */
export interface FormFieldRegister {
  namePath: () => InternalNamePath
  getValue: () => any
  getMeta: () => Meta
  rules?: () => Rule[]
  isFieldDirty?: () => boolean
  isPreserve?: () => boolean | undefined
  validateRules: (options?: Record<string, any>) => Promise<void>
  getInitialValue: () => any
  /** `getInitialValue`: of the first field, when several share the name */
  resetField: (getInitialValue?: () => any) => void
  /** Whether the list had the row of this field when the field was updated last */
  hadRow: () => boolean
  clearValidate: () => void
  /**
   * `hasResult`: the state holds a result for the current value.
   * `isTouchedGiven`: a value written in the same tick does not change `touched`.
   */
  setFieldState?: (
    state: Partial<Meta> & { errors?: any[], warnings?: any[], value?: any },
    hasResult?: boolean,
    isTouchedGiven?: boolean,
  ) => void
}

/** What form methods wrote to a path in the current tick. */
export interface ExternalWrite {
  /** The value before the first write */
  base: any
  /** The value after the last write */
  value: any
  /** How often something else, e.g. the user, changed the value between two writes */
  breaks: number
  /** The value that the last of these changes left */
  brokenValue?: any
  /** The path itself was set, and not only something inside of it */
  isTarget: boolean
  /** A copy of the value after the last write to the path itself */
  content?: any
  /** What held the value after the last write, e.g. a row of a list */
  parent: any
  /** Number of the last write */
  id: number
  /** Number of the last reset, and the `breaks` by then */
  reset?: { id: number, breaks: number }
}

export interface FormContextProps {
  classes?: SemanticClassNames<FormSemanticName>
  styles?: SemanticStyles<FormSemanticName>
  layout: FormLayout
  name?: string
  colon?: boolean
  labelAlign?: FormLabelAlign
  labelWrap?: boolean
  labelCol?: ColPropsWithClass
  wrapperCol?: ColPropsWithClass
  requiredMark?: RequiredMark
  feedbackIcons?: FeedbackIcons
  model?: Record<string, any>
  rules?: RulesMap
  validateTrigger?: string | string[] | false
  validateMessages?: ValidateMessages
  addField?: (eventKey: string, field: FormFieldRegister) => void
  removeField?: (eventKey: string, field: FormFieldRegister) => void
  removeFieldValue?: (field: FormFieldRegister) => void
  addItem?: (namePathStr: string, instance: any) => void
  removeItem?: (namePathStr: string) => void
  onValidate?: (name: InternalNamePath, status: boolean, errors: any[] | null) => void
  /** Used by `resetField`. During `resetFields` the values are written after all fields were reset. */
  updateModelValue?: (namePath: InternalNamePath, value: any) => void
  /** What `setFieldValue`, `setFieldsValue` and `setFields` wrote to the path in the current tick */
  getExternalWrite?: (namePath: InternalNamePath) => ExternalWrite | undefined
  /** The value of the path before form methods wrote to the model in the current tick */
  getExternalBase?: (namePath: InternalNamePath) => any
  /** Whether the value of the path is the one that a form method wrote in the current tick */
  isExternalValue?: (namePath: InternalNamePath, value: any) => boolean
  triggerValuesChange?: (namePath: InternalNamePath, value: any) => void
  triggerFieldsChange?: (namePathList: InternalNamePath[]) => void
  getFieldValue?: (namePath: InternalNamePath) => any
  getFieldsValue?: (nameList?: NamePath[] | true | GetFieldsValueConfig, filterFunc?: FilterFunc) => any
  tooltip?: FormTooltipProps
}

const FormContextKey: InjectionKey<Ref<FormContextProps>> = Symbol('FormContextKey')

export function useFormContextProvider(value: Ref<FormContextProps>) {
  provide(FormContextKey, value)
}

export function useFormContext() {
  return inject(FormContextKey, ref<FormContextProps>({
    labelAlign: 'right',
    layout: 'horizontal',
  })) as Ref<FormContextProps>
}

const FormItemPrefixContextKey: InjectionKey<Ref<FormItemPrefixContextProps>> = Symbol('FormItemPrefixContextKey')

/** Used for ErrorList only */
export interface FormItemPrefixContextProps {
  prefixCls: string
  status?: ValidateStatus
}

export function useFormItemPrefixContextProvider(value: Ref<FormItemPrefixContextProps>) {
  provide(FormItemPrefixContextKey, value)
}

export const FormItemPrefixContextProvider = defineComponent<FormItemPrefixContextProps>(
  (props, { slots }) => {
    useFormItemPrefixContextProvider(computed(() => props))
    return () => {
      return slots?.default?.()
    }
  },
)

export function useFormItemPrefixContext() {
  return inject(FormItemPrefixContextKey, ref({
    prefixCls: '',
  }))
}

const VariantContextKey: InjectionKey<Ref<Variant | undefined>> = Symbol('VariantContextKey')
export function useVariantContextProvider(variant: Ref<Variant | undefined>) {
  provide(VariantContextKey, variant)
}

export function useVariantContext() {
  return inject(VariantContextKey, ref(undefined))
}

export interface FormItemStatusContextProps {
  isFormItemInput?: boolean
  status?: ValidateStatus
  errors?: any[]
  warnings?: any[]
  hasFeedback?: boolean
  feedbackIcon?: any
  name?: NamePath
}

const FormItemInputContextKey: InjectionKey<Ref<FormItemStatusContextProps>> = Symbol('FormItemInputContextKey')

export function useFormItemInputContextProvider(value: Ref<FormItemStatusContextProps>) {
  provide(FormItemInputContextKey, value)
}
export function useFormItemInputContext() {
  return inject(FormItemInputContextKey, ref({} as FormItemStatusContextProps))
}

/** `noStyle` Form Item Context. Used for error collection */
export type ReportMetaChange = (meta: Meta, uniqueKeys: Key[], owner: object) => void
const NoStyleItemContextKey: InjectionKey<ReportMetaChange | null> = Symbol('NoStyleItemContextKey')

export function useNoStyleItemContextProvider(value: ReportMetaChange) {
  provide(NoStyleItemContextKey, value)
}

export function useNoStyleItemContext() {
  return inject(NoStyleItemContextKey, null)
}

export interface NoFormStyleProps {
  override?: boolean
  status?: boolean
}

export function useNoFormStyle(props: NoFormStyleProps) {
  const formItemInputContext = useFormItemInputContext()
  const newFormItemInputContext = computed(() => {
    const { override, status } = props
    const newContext = { ...formItemInputContext.value }
    if (override) {
      delete newContext.isFormItemInput
    }
    if (status) {
      delete newContext.status
      delete newContext.hasFeedback
      delete newContext.feedbackIcon
    }
    return newContext
  })
  useFormItemInputContextProvider(newFormItemInputContext)
}

export const NoFormStyle = defineComponent<NoFormStyleProps>(
  (props, { slots }) => {
    useNoFormStyle(props)
    return () => {
      return slots?.default?.()
    }
  },
)

export interface FormItemProviderProps {
  fieldId: Ref<string | undefined>
  triggerChange: () => void
  /** Pass the event on when the control also emits it, so that the same blur does not run the rules twice */
  triggerBlur: (event?: FocusEvent) => void
  triggerFocus: () => void
  clearValidate: () => void
  /** A custom control renders the field id itself. Returns a function to undo it. */
  registerControl?: () => () => void
}

const FormItemProviderContextKey: InjectionKey<FormItemProviderProps> = Symbol('FormItemProviderContextKey')
export function useFormItemProvider(value: FormItemProviderProps) {
  provide(FormItemProviderContextKey, value)
}

export function useFormItemContext(rest = false) {
  if (rest) {
    useFormItemProviderRest()
  }
  return inject(FormItemProviderContextKey, undefined)
}

export function useFormItemProviderRest() {
  return provide(FormItemProviderContextKey, {
    fieldId: ref(undefined),
    triggerChange: () => {},
    triggerBlur: () => {},
    clearValidate: () => {},
    triggerFocus: () => {},
  })
}
