import type { SlotsType } from 'vue'
import type { EmitsMap } from '../../_util/type.ts'
import type { ComponentBaseProps } from '../../config-provider/context'
import type { ExternalWrite, FormFieldRegister, ReportMetaChange } from '../context.tsx'
import type { FormItemLayout } from '../Form'
import type { FormItemInputProps } from '../FormItemInput'
import type { FormItemLabelProps } from '../FormItemLabel'
import type { InternalNamePath, Meta, NamePath, Rule, RuleError, RuleObject, TriggerType, ValidateOptions } from '../types'
import { clsx, omit } from '@v-c/util'
import { filterEmpty } from '@v-c/util/dist/props-util'
import { computed, createVNode, defineComponent, isVNode, nextTick, onBeforeUnmount, shallowRef, toRaw, watch } from 'vue'
import { isNonNullable, isRenderable } from '../../_util/is.ts'
import { getSlotPropsFnRun } from '../../_util/tools.ts'
import { devUseWarning, isDev } from '../../_util/warning'
import { useComponentBaseConfig } from '../../config-provider/context'
import useCSSVarCls from '../../config-provider/hooks/useCSSVarCls'
import { useFormContext, useFormItemProvider, useNoStyleItemContext } from '../context.tsx'
import { useFormInstance } from '../hooks/useForm.ts'
import useStyle from '../style'
import { getFieldId, initialValueFormat, toArray, toNamePathStr } from '../util.ts'
import { createUserEventWrapper } from '../utils/userEvents.ts'
import { validateRules } from '../utils/validateUtil.ts'
import { getNamePath, getValue, isBeyondList, isSameContent, snapshotContent } from '../utils/valueUtil.ts'
import ItemHolder from './ItemHolder.tsx'

import StatusProvider from './StatusProvider.tsx'

const NAME_SPLIT = '__SPLIT__'

interface FieldError {
  errors: string[]
  warnings: string[]
}

const _ValidateStatuses = ['success', 'warning', 'error', 'validating', ''] as const
export type ValidateStatus = (typeof _ValidateStatuses)[number]

export type FeedbackIcons = (itemStatus: {
  status: ValidateStatus
  errors?: any[]
  warnings?: any[]
}) => { [key in ValidateStatus]?: any }

export interface BaseFormItemProps<Values = any> {
  name?: NamePath<Values>
  rules?: Rule[]
  trigger?: TriggerType | TriggerType[]
  validateTrigger?: TriggerType | TriggerType[] | false
  validateDebounce?: number
  validateFirst?: boolean | 'parallel'
  preserve?: boolean
}

export type FormItemProps<Values = any> = BaseFormItemProps<Values>
  & ComponentBaseProps
  & Omit<FormItemLabelProps, 'requiredMark'>
  & FormItemInputProps
  & {
    noStyle?: boolean
    id?: string
    hasFeedback?: boolean | { icons: FeedbackIcons }
    validateStatus?: ValidateStatus
    required?: boolean
    hidden?: boolean
    messageVariables?: Record<string, string>
    layout?: FormItemLayout
  }

export type FormItemEmits = EmitsMap<Record<never, never>>
export interface FormItemEmitsProps {
}

export interface FormItemSlots {
  default: () => any
  tooltip?: (tooltip?: FormItemLabelProps['tooltip']) => any
  label?: () => any
  extra?: () => any
  help?: () => any
}

function genEmptyMeta(): Meta {
  return {
    errors: [],
    warnings: [],
    touched: false,
    validating: false,
    name: [],
    validated: false,
  }
}

interface InternalFormItemProps extends FormItemProps,
  /* @vue-ignore */
  FormItemEmitsProps {}

const InternalFormItem = defineComponent<
  InternalFormItemProps,
  FormItemEmits,
  string,
  SlotsType<FormItemSlots>
>(
  (props, { slots, attrs }) => {
    const formContext = useFormContext()
    const formInstance = useFormInstance()
    const mergedValidateTrigger = computed<TriggerType | TriggerType[] | false>(() => {
      const { trigger, validateTrigger } = props
      return (validateTrigger !== undefined
        ? validateTrigger
        : trigger !== undefined
          ? trigger
          : formContext.value?.validateTrigger) as TriggerType | TriggerType[] | false
    })
    const { prefixCls } = useComponentBaseConfig('form', props)

    if (isDev) {
      const warning = devUseWarning('Form.Item')
      warning.deprecated(
        props.labelAlign !== 'left' && props.labelAlign !== 'right',
        'labelAlign=left|right',
        'labelAlign=start|end',
      )
    }
    const reportMeta = useNoStyleItemContext()
    const metaOwner = {}
    const notifyParentMetaChange = reportMeta && ((subMeta: Meta, uniqueKeys: InternalNamePath) => {
      reportMeta(subMeta, uniqueKeys, metaOwner)
    })
    const hasName = computed(() => !(props.name === undefined || props.name === null))
    const namePath = computed<InternalNamePath>(() => (hasName.value ? getNamePath(props.name!) : []))
    const fieldId = computed(() => getFieldId(namePath.value, formContext.value?.name))
    // Style
    const rootCls = useCSSVarCls(prefixCls)
    const [hashId, cssVarCls] = useStyle(prefixCls, rootCls)

    const meta = shallowRef<Meta>({ ...genEmptyMeta(), name: namePath.value })
    const errors = shallowRef<any[]>([])
    const warnings = shallowRef<any[]>([])
    const validateDisabled = shallowRef(false)
    let resetId = 0
    let resetValue: any
    // The initial value itself. `resetValue` is in the model, where a push may change it.
    let getResetContent: () => any = () => undefined
    // The value had already changed to the initial one before the reset, which nobody reported yet
    let isChangeUnreported = false
    let isJustReset = false
    // Bumped on every validate / clear / reset, mirroring rc-field-form's `validatePromise`:
    // a pending async validation that is no longer the latest one must not write its result.
    let validateId = 0
    // Ends the pending `validateDebounce` wait early (its run then sees a newer validateId and skips)
    let cancelDebounce: (() => void) | undefined
    // A copy of the value that the current result, or the running validation, belongs to.
    // Final: the rules for change need not run again for this value.
    let result: { value: any, isFinal: boolean } | undefined
    // In the current tick: errors or warnings, or `touched`, were set by `setFields`, the user
    // changed the value
    let isResultGiven = false
    let isTouchedGiven = false
    let isUserChange = false
    const subFieldErrors = shallowRef<Record<string, FieldError & { owner: object }>>({})
    // 获取初始值的类型，如果是单个的值，直接复制，如果是个对象，就需要进行深拷贝
    const initialValue = shallowRef<any>(initialValueFormat(formContext.value?.getFieldValue?.(namePath.value)))

    // Deliberately a plain function instead of a computed: function rules
    // (RuleRender) may read non-reactive state, so validation must re-resolve
    // them on every call rather than reuse a cached result.
    const getMergedRules = (): RuleObject[] => {
      const collectedRules: (Rule | RuleObject)[] = []
      const formRules = formContext.value?.rules
        ? getValue(formContext.value.rules, namePath.value)
        : undefined
      if (formRules) {
        collectedRules.push(...(Array.isArray(formRules) ? formRules : [formRules]))
      }
      if (props.rules) {
        collectedRules.push(...props.rules)
      }
      return collectedRules.map(rule =>
        typeof rule === 'function' ? rule(formInstance as any) : rule,
      ) as RuleObject[]
    }

    const isRequired = computed(
      () => getMergedRules().some(rule => (rule as RuleObject)?.required && !(rule as RuleObject)?.warningOnly),
    )

    const messageVariables = computed(() => {
      let variables: Record<string, string> = {}
      if (typeof props.label === 'string') {
        variables.label = props.label
      }
      else if (props.name) {
        variables.label = Array.isArray(props.name) ? props.name.join('.') : String(props.name)
      }
      if (props.messageVariables) {
        variables = { ...variables, ...props.messageVariables }
      }
      return variables
    })

    const fieldValue = computed<any>(() => {
      if (!hasName.value)
        return undefined
      if (formContext.value?.getFieldValue) {
        return formContext.value.getFieldValue(namePath.value)
      }
      return getValue(formContext.value?.model ?? {}, namePath.value)
    })

    const isSamePath = (path: InternalNamePath, other: InternalNamePath) =>
      path.length === other.length && path.every((key, index) => key === other[index])

    /** `row` holds what the last form method wrote at the path. A write next to it replaces the row. */
    const isWrittenRow = (row: any, path: InternalNamePath, write = formContext.value?.getExternalWrite?.(path)) =>
      !!write && (row === write.parent || row === formContext.value?.getExternalWrite?.(path.slice(0, -1))?.value)

    const readSeen = (last?: { namePath: InternalNamePath, row: any, write?: ExternalWrite, isOtherWrite: boolean }) => {
      const path = namePath.value
      const write = formContext.value?.getExternalWrite?.(path)
      // The row of a list, which stays the same object when it moves
      const parent = path.length > 1 ? toRaw(formContext.value?.getFieldValue?.(path.slice(0, -1))) : undefined
      const row = typeof parent === 'object' && !Array.isArray(parent) ? parent : undefined
      const hasRow = !isBeyondList(formContext.value?.model, path)
      // This item moved to a path that a form method wrote for another row
      const isOtherWrite: boolean = !!last && !!write && !!row
        && (isSamePath(path, last.namePath)
          ? last.isOtherWrite && last.write === write
          : row === last.row || isWrittenRow(row, last.namePath))
        && !isWrittenRow(row, path, write)
      const value = toRaw(fieldValue.value)
      // The value does not come from the last form method
      const isBroken = !!write && !Object.is(write.value, value)
      return { namePath: path, value, row, hasRow, write, id: write?.id, breaks: write?.breaks, isBroken, isOtherWrite }
    }

    // What the watchers of this item have handled last
    let seen = readSeen()

    // Written by a form method before this item moved to another path in the same tick
    let movedWrite: ExternalWrite | undefined
    const setMovedWrite = (write: ExternalWrite) => {
      movedWrite = write
      nextTick(() => {
        movedWrite = undefined
      })
    }

    let userChangeId = 0
    const markUserChange = () => {
      isUserChange = true
      // Every mark lasts until the flush that is queued by now. An earlier one, e.g. of a listener
      // that wrote nothing, may end before it.
      const id = ++userChangeId
      nextTick(() => {
        if (id === userChangeId) {
          isUserChange = false
        }
      })
    }

    /**
     * Called when the value or the path changed. A value that differs from the seen one right before
     * a form method wrote it was changed by the user in the same tick.
     *
     * When in doubt it counts as a change of the user: one validation too many is better than none.
     */
    const syncSeen = () => {
      const { getExternalWrite, getExternalBase } = formContext.value ?? {}
      const last = seen
      const write = getExternalWrite?.(last.namePath)
      seen = readSeen(seen)
      const path = seen.namePath
      if (isSamePath(path, last.namePath)) {
        if (write && (write === last.write
          // One break with the value seen last is the change that was handled already. Without it the
          // value went back to the one of the write before.
          ? write.id !== last.id && (last.isBroken
            ? write.breaks !== last.breaks! + 1 || !Object.is(write.brokenValue, last.value)
            : write.breaks !== last.breaks)
          : write.breaks > 0 || !Object.is(write.base, last.value))) {
          markUserChange()
        }
        return
      }

      // The item is a row of a list, or in one, that got another index
      const moved = getExternalWrite?.(path)
      if (last.row && getExternalBase?.(path.slice(0, -1)) === last.row) {
        // It had moved before the first write, so the write at the old path is the one of another row
        if (moved?.breaks || !Object.is(getExternalBase?.(path), last.value)) {
          markUserChange()
        }
        return
      }
      const isWritten = !!write && write !== last.write && !write.breaks && Object.is(write.base, last.value)
      if (moved?.breaks || (write && !isWritten && (write !== last.write || write.breaks !== last.breaks))) {
        markUserChange()
      }
      // It moved after the write, unless the write itself has put another row at the old path
      const isOwnWrite = seen.row
        ? isWrittenRow(seen.row, last.namePath, write)
        : !getExternalWrite?.(last.namePath.slice(0, -1))?.isTarget
      if (isWritten && isOwnWrite) {
        setMovedWrite(write)
      }
    }

    /** Called instead of `syncSeen` after a reset. What the user did before it does not count. */
    const syncReset = () => {
      const last = seen
      const write = formContext.value?.getExternalWrite?.(last.namePath)
      seen = readSeen(last)
      if (
        write?.reset
        && write.breaks === write.reset.breaks
        && !isSamePath(seen.namePath, last.namePath)
        && seen.row
        && isWrittenRow(seen.row, last.namePath, write)
      ) {
        setMovedWrite(write)
      }
    }

    watch(namePath, (val, prev) => {
      syncSeen()
      // In array/list-style fields, index shifts can change the path without unmounting.
      // Notify parent noStyle aggregator to remove stale error buckets keyed by the old path.
      const pathChanged = !!(
        props.noStyle
        && notifyParentMetaChange
        && prev?.length
        && (prev.length !== val.length || prev.some((seg, index) => seg !== val[index]))
      )
      if (pathChanged) {
        notifyParentMetaChange(
          { ...meta.value, name: prev, destroy: true } as Meta & { destroy: boolean },
          prev,
        )
      }
      const nextMeta = { ...meta.value, name: val }
      meta.value = nextMeta
      if (pathChanged) {
        // Re-register current validation state under the new path immediately,
        // otherwise existing errors/warnings can disappear until the next meta update.
        notifyParentMetaChange!(nextMeta, val)
      }
    })

    const updateMeta = (state: Partial<Meta>) => {
      // Skip no-op updates (e.g. repeated `touched: true` on every focus/blur),
      // otherwise each event re-renders children and can reset their internal state.
      const prev = meta.value as Record<string, any>
      if (Object.keys(state).every(key => (state as Record<string, any>)[key] === prev[key])) {
        return
      }
      meta.value = { ...meta.value, ...state }
      // With an old path, which another row may have now, the path watcher is still to report
      if (props.noStyle && notifyParentMetaChange && isSamePath(meta.value.name, namePath.value)) {
        notifyParentMetaChange(meta.value, meta.value.name)
      }
    }

    const getRuleTrigger = (rule: RuleObject): TriggerType | TriggerType[] | false | undefined => {
      const ruleTrigger = (rule as any).validateTrigger ?? (rule as any).trigger
      if (ruleTrigger !== undefined) {
        return ruleTrigger
      }
      if (mergedValidateTrigger.value !== undefined) {
        return mergedValidateTrigger.value
      }
      return 'change'
    }

    const getRuleTriggerList = (rule: RuleObject) => {
      const ruleTrigger = getRuleTrigger(rule)
      if (ruleTrigger === false) {
        return []
      }
      return toArray(ruleTrigger)
    }

    const validateRulesInner = (options: ValidateOptions & { triggerName?: TriggerType } = {}) => {
      if (!namePath.value.length) {
        return Promise.resolve()
      }
      if (!options.validateOnly) {
        // The rules for blur or focus say nothing about the ones for change
        const isFinal = !options.triggerName || options.triggerName === 'change'
        result = { value: snapshotContent(fieldValue.value), isFinal }
      }
      let filteredRules = getMergedRules()
      const { triggerName, validateOnly = false } = options
      if (triggerName) {
        if (mergedValidateTrigger.value === false) {
          filteredRules = []
        }
        else {
          filteredRules = filteredRules.filter((rule) => {
            const triggerList = getRuleTriggerList(rule)
            return triggerList.includes(triggerName)
          })
        }
      }

      if (!filteredRules.length) {
        if (validateOnly) {
          return Promise.resolve()
        }
        validateId++
        errors.value = []
        warnings.value = []
        updateMeta({
          errors: [],
          warnings: [],
          validating: false,
          validated: true,
        })
        formContext.value?.onValidate?.(namePath.value, true, null)
        formContext.value?.triggerFieldsChange?.([namePath.value])
        return Promise.resolve()
      }

      if (!validateOnly) {
        updateMeta({ validating: true, validated: true })
      }
      // validateOnly never writes state, so it must not invalidate other pending validations
      const currentValidateId = validateOnly ? validateId : ++validateId

      // `validateDebounce` postpones the rule run of event driven validation (change / blur /
      // focus) while `validating` is published right away, matching the upstream `Field`
      // behaviour. `validateFields`, `submit` and rule checks pass no `triggerName` and stay
      // immediate. A run already superseded by a newer event, `clearValidate`, `resetField`
      // (or unmount) skips its rules and resolves with no result, so only the latest value
      // reports a result.
      const runRules = () => validateRules(
        namePath.value,
        fieldValue.value,
        filteredRules as RuleObject[],
        {
          validateMessages: formContext.value?.validateMessages,
          ...options,
        },
        props.validateFirst ?? false,
        messageVariables.value,
      )
      const validateDebounce = triggerName && !validateOnly ? props.validateDebounce : undefined
      const promise = validateDebounce
        ? new Promise<void>((resolve) => {
            // Only one timer per item: a newer event releases the previous wait right away
            cancelDebounce?.()
            const timer = setTimeout(resolve, validateDebounce)
            cancelDebounce = () => {
              clearTimeout(timer)
              resolve()
            }
          })
            .then(() => (currentValidateId === validateId ? runRules() : []))
        : runRules()

      // Validate only and not trigger UI and Field status update
      if (validateOnly) {
        return promise
          .catch(e => e)
          .then((results: RuleError[] = []) => {
            const hasError = results.some(
              ({ rule: { warningOnly }, errors: ruleErrors }) => !warningOnly && ruleErrors.length,
            )
            if (hasError) {
              return Promise.reject(results)
            }
            return results
          })
      }

      return promise
        .catch(e => e)
        .then((results: RuleError[] = []) => {
          const mergedErrors: any[] = []
          const mergedWarnings: any[] = []

          results.forEach(({ rule: { warningOnly }, errors: ruleErrors }) => {
            if (warningOnly) {
              mergedWarnings.push(...ruleErrors)
            }
            else {
              mergedErrors.push(...ruleErrors)
            }
          })

          // Stale result (superseded by a newer validation, or cleared / reset meanwhile): drop it
          if (currentValidateId === validateId) {
            errors.value = mergedErrors
            warnings.value = mergedWarnings

            updateMeta({
              errors: mergedErrors,
              warnings: mergedWarnings,
              validating: false,
              validated: true,
              touched: meta.value.touched,
            })
            formContext.value?.onValidate?.(namePath.value, mergedErrors.length === 0, mergedErrors.length ? mergedErrors : null)
            formContext.value?.triggerFieldsChange?.([namePath.value])
          }

          if (mergedErrors.length) {
            return Promise.reject(results)
          }
          return results
        })
    }
    const hasRuleFor = (triggerName: TriggerType) => mergedValidateTrigger.value !== false
      && getMergedRules().some(rule => getRuleTriggerList(rule).includes(triggerName))

    const triggerValidate = (triggerName: TriggerType) => {
      if (!hasRuleFor(triggerName)) {
        return
      }

      validateRulesInner({ triggerName }).catch(e => e)
    }

    const clearValidate = () => {
      validateId++
      result = undefined
      errors.value = []
      warnings.value = []
      updateMeta({
        errors: [],
        warnings: [],
        validating: false,
      })
    }

    const getInitialValue = () => initialValue.value

    const resetField: FormFieldRegister['resetField'] = (getInitial = getInitialValue) => {
      validateId++
      isUserChange = false
      isJustReset = true
      nextTick(() => {
        isJustReset = false
      })
      result = undefined
      errors.value = []
      warnings.value = []
      updateMeta({
        errors: [],
        warnings: [],
        validating: false,
        touched: false,
        validated: false,
      })
      if (hasName.value && formContext.value?.model) {
        getResetContent = getInitial
        const nextValue = initialValueFormat(getInitial())
        // Only skip the validation triggered by the reset when the value really changes;
        // otherwise the watcher never runs and the flag would swallow the user's next change.
        // The model may already hold the initial value while the watcher has not seen it yet.
        const isChanged = !Object.is(fieldValue.value, nextValue) || !Object.is(seen.value, toRaw(nextValue))
        if (isChanged) {
          if (!validateDisabled.value) {
            isChangeUnreported = Object.is(fieldValue.value, nextValue)
          }
          validateDisabled.value = true
          resetValue = toRaw(nextValue)
        }
        formContext.value.updateModelValue?.(namePath.value, nextValue)
        if (isChanged) {
          // Nor does the watcher run when the value ends this tick as it began. The new errors above
          // have queued the flush, also for a model that is not reactive, so this runs behind it.
          const id = ++resetId
          nextTick(() => {
            if (id === resetId && validateDisabled.value) {
              validateDisabled.value = false
              seen = readSeen(seen)
            }
          })
        }
      }
    }

    const callHandler = (handler: any, args: any[]) => {
      if (Array.isArray(handler)) {
        handler.forEach(fn => callHandler(fn, args))
      }
      else if (typeof handler === 'function') {
        return handler(...args)
      }
    }

    /** What a handler of the control writes comes from the user, also when it uses a form method. */
    const wrapUserEvents = createUserEventWrapper((handler, args, hasValue) => {
      const getWriteId = () => hasName.value
        ? formContext.value?.getExternalWrite?.(namePath.value)?.id
        : undefined
      const prevWriteId = getWriteId()
      try {
        return handler(...args)
      }
      finally {
        if (hasValue || getWriteId() !== prevWriteId) {
          // The write has queued the flush, so the mark lasts until the value watcher has run
          markUserChange()
        }
      }
    }, node => node.type === InternalFormItem)

    // A control may report a blur through the context and also emit it to the listener added below
    const handledBlurs = new WeakSet<Event>()
    const onFieldBlur = (event?: unknown) => {
      if (event instanceof Event) {
        if (handledBlurs.has(event)) {
          return
        }
        handledBlurs.add(event)
      }
      // The blur listener of the user, which runs first, may have reset the field
      if (!isJustReset || !isSameContent(getResetContent(), fieldValue.value)) {
        updateMeta({ touched: true })
      }
      triggerValidate('blur')
    }

    const onFieldChange = () => {
      updateMeta({ touched: true })
      triggerValidate('change')
    }

    const onFieldFocus = () => {
      updateMeta({ touched: true })
      triggerValidate('focus')
    }

    watch(
      fieldValue,
      (val, prev) => {
        if (!hasName.value)
          return
        const isReset = validateDisabled.value
        if (isReset) {
          validateDisabled.value = false
          syncReset()
        }
        else {
          syncSeen()
        }
        const isExternal = (!seen.isOtherWrite && !!formContext.value?.isExternalValue?.(namePath.value, val))
          || (!!movedWrite && Object.is(movedWrite.value, toRaw(val)))
        if (isReset) {
          const { hasRow } = seen
          const write = movedWrite ?? seen.write
          // The value of the reset, of this item or of the row that had its path, or a copy of it that
          // a form method set. A removed row has none yet when it is reset behind the flush.
          const isResetValue = Object.is(resetValue, toRaw(val))
            || (isExternal && (write?.reset?.id === write?.id || isSameContent(getResetContent(), val)))
          if (!hasRow || isResetValue) {
            // Validated in between with another value
            if (hasRow && result && !isSameContent(result.value, val)) {
              clearValidate()
            }
            if (isChangeUnreported) {
              formContext.value?.triggerValuesChange?.(namePath.value, val)
            }
            return
          }
          // Changed again since. What the user did before the reset does not count.
          if (write?.reset && write.breaks !== write.reset.breaks) {
            markUserChange()
          }
        }
        if (!isExternal) {
          markUserChange()
        }
        // Listeners of the events below may write again
        const needValidate = isUserChange
        if (!meta.value.touched && val !== prev && (needValidate || !isTouchedGiven)) {
          updateMeta({ touched: true })
        }
        // Like rc-field-form: a value set by a form method is not validated, but drops the result
        // of another value. A copy of the same value keeps it. The same goes for a form method that
        // changes the value in an event of the control when no rule runs on change.
        const isDropped = !needValidate || (
          isExternal
          && !hasRuleFor('change')
          && !isSameContent((movedWrite ?? formContext.value?.getExternalWrite?.(namePath.value))?.base, val)
        )
        if (isDropped && result && !isSameContent(result.value, val)) {
          result = undefined
          validateId++
          if (errors.value.length || warnings.value.length || meta.value.validating) {
            clearValidate()
          }
        }
        formContext.value?.triggerValuesChange?.(namePath.value, val)
        // `setFields` gave the result, or the value was validated before a form method wrote it again
        const hasResult = (isResultGiven || isExternal) && result?.isFinal && isSameContent(result.value, fieldValue.value)
        if (needValidate && !hasResult) {
          triggerValidate('change')
        }
      },
      { immediate: false },
    )

    const onSubItemMetaChange: ReportMetaChange = (subMeta, uniqueKeys, owner) => {
      const clone = { ...subFieldErrors.value }
      const mergedNamePath = [...subMeta.name.slice(0, -1), ...uniqueKeys]
      const mergedNameKey = mergedNamePath.join(NAME_SPLIT)
      if ((subMeta as any).destroy) {
        // Another item may have moved to this path before, e.g. when a row above was removed
        if (clone[mergedNameKey]?.owner === owner) {
          delete clone[mergedNameKey]
        }
      }
      else {
        clone[mergedNameKey] = { errors: subMeta.errors, warnings: subMeta.warnings, owner }
      }
      subFieldErrors.value = clone
    }

    const mergedErrorList = computed(() => {
      const errorList: any[] = [...errors.value]
      const warningList: any[] = [...warnings.value]

      Object.values(subFieldErrors.value).forEach((subFieldError) => {
        errorList.push(...(subFieldError.errors || []))
        warningList.push(...(subFieldError.warnings || []))
      })
      return {
        errors: errorList,
        warnings: warningList,
      }
    })

    const rootClassName = computed(() => clsx(cssVarCls.value, rootCls.value, hashId.value, props.rootClass))

    const eventKey = computed(() => `form-item-${fieldId.value || namePath.value.join('-') || Math.random().toString(36).slice(2)}`)

    // Register the rendered control instance under the joined name path so the
    // form instance can hand it back through `getFieldInstance`.
    let itemInstanceKey: string | undefined
    let itemInstance: any = null

    const setItemInstance = (instance: any) => {
      itemInstance = instance
      if (!hasName.value) {
        return
      }
      const nextKey = toNamePathStr(namePath.value)
      if (itemInstanceKey && itemInstanceKey !== nextKey) {
        formContext.value?.removeItem?.(itemInstanceKey)
      }
      itemInstanceKey = nextKey
      if (instance) {
        formContext.value?.addItem?.(nextKey, instance)
      }
      else {
        formContext.value?.removeItem?.(nextKey)
      }
    }

    // Keep the registration in sync when the field is renamed while mounted.
    watch(
      [namePath, hasName],
      () => {
        if (itemInstanceKey) {
          formContext.value?.removeItem?.(itemInstanceKey)
          itemInstanceKey = undefined
        }
        if (itemInstance) {
          setItemInstance(itemInstance)
        }
      },
      { flush: 'post' },
    )
    // eventKey 跟随 name 变化，改名后需要用新 key 重新注册，否则旧 key 可能被其他
    // FormItem 占用覆盖，导致 validateFields / resetFields 漏掉该字段。
    watch(
      [hasName, eventKey],
      ([val], _, onCleanup) => {
        // 卸载时 scope.stop() 会同步执行 onCleanup，此刻父组件的渲染 effect 仍处于
        // 依赖收集状态。若在这里读 formContext / eventKey，父 effect 会订阅 Form 的
        // 上下文 computed（其闭包捕获了 Form 实例），使已卸载的整棵 DOM 无法回收。
        // 所以注册时就把 key 和上下文取成普通值，卸载阶段不再触碰响应式数据。
        // 卸载时字段的注销也由这里的 onCleanup 完成。
        const fieldKey = eventKey.value
        const formCtx = formContext.value
        if (val && formCtx?.addField) {
          const field: FormFieldRegister = {
            onFieldBlur,
            namePath: () => namePath.value,
            getValue: () => fieldValue.value,
            getMeta: () => meta.value,
            rules: () => getMergedRules(),
            // Touched or validated or has initialValue
            isFieldDirty: () => meta.value.touched || meta.value.validated || initialValue.value !== undefined,
            isPreserve: () => props.preserve,
            // @ts-expect-error this
            validateRules: (options?: ValidateOptions) => validateRulesInner(options),
            getInitialValue,
            resetField,
            hadRow: () => seen.hasRow,
            clearValidate,
            setFieldState: (state, hasResult, hasTouched) => {
              if (hasTouched) {
                isTouchedGiven = true
                nextTick(() => {
                  isTouchedGiven = false
                })
              }
              if (hasResult) {
                const value = fieldValue.value
                if (result && !isSameContent(result.value, value)) {
                  // Drop a running validation of another value
                  validateId++
                }
                const isFinal = !!(state.errors?.length || state.warnings?.length)
                result = { value: snapshotContent(value), isFinal }
                if (isFinal) {
                  isResultGiven = true
                  nextTick(() => {
                    isResultGiven = false
                  })
                }
              }
              if (state.errors)
                errors.value = state.errors
              if (state.warnings)
                warnings.value = state.warnings
              updateMeta({
                ...meta.value,
                ...state,
                errors: state.errors ?? meta.value.errors,
                warnings: state.warnings ?? meta.value.warnings,
              })
            },
          }
          formCtx.addField(fieldKey, field)
          // 只移除自己注册的那一项：同一轮更新里 key 可能已被其他 FormItem 接手
          onCleanup(() => {
            formCtx.removeField?.(fieldKey, field)
            // Cleanup runs inside the parent render effect. Defer value cleanup
            // so it does not collect `model` / Form props as parent deps.
            Promise.resolve().then(() => {
              formCtx.removeFieldValue?.(field)
            })
          })
        }
      },
      { immediate: true },
    )

    onBeforeUnmount(() => {
      // Drop pending (debounced or async) validations so they never report for a removed item
      validateId++
      cancelDebounce?.()
      if (props.noStyle && notifyParentMetaChange) {
        notifyParentMetaChange(
          { ...meta.value, destroy: true } as Meta & { destroy: boolean },
          meta.value.name,
        )
      }
      if (itemInstanceKey) {
        formContext.value?.removeItem?.(itemInstanceKey)
        itemInstanceKey = undefined
      }
    })

    // Number of custom controls that render the field id themselves, see `useInjectFormItemContext`.
    // A plain number: controls unmount inside a render effect, which would subscribe to a ref read there.
    let controlCount = 0
    const hasControl = shallowRef(false)
    const registerControl = () => {
      controlCount += 1
      hasControl.value = true
      return () => {
        controlCount -= 1
        hasControl.value = controlCount > 0
      }
    }

    useFormItemProvider({
      fieldId,
      triggerBlur: onFieldBlur,
      triggerChange: onFieldChange,
      clearValidate,
      triggerFocus: onFieldFocus,
      registerControl,
    })
    return () => {
      // Keep children as a flat array so toggling a sibling (e.g. `v-if`) only
      // patches positionally instead of swapping between a bare vnode and a
      // Fragment wrapper, which would remount every child. See issue #762.
      const children: any = filterEmpty(slots.default?.() ?? [])
      return renderLayout(
        children,
        fieldId.value,
        isRequired.value,
      )
    }

    function renderLayout(
      baseChildren: any,
      currentFieldId?: string,
      isRequiredMark?: boolean,
    ) {
      // The id the control actually renders with: the child's own `id` when it
      // provides one, otherwise the generated field id.
      let controlId: string | undefined
      wrapUserEvents(baseChildren)
      // 判断children是否为单一的元素，如果是则塞入onBlur用以触发校验
      if (Array.isArray(baseChildren) && baseChildren.length === 1 && isVNode(baseChildren[0])) {
        const child = baseChildren[0]
        const childProps = child.props || {}
        const newChildProps: Record<string, any> = {
          // Track the rendered control so `form.getFieldInstance(name)` can reach
          // it. `createVNode(vnode, props)` merges refs, so a user supplied `ref`
          // on the control still fires.
          ref: setItemInstance,
        }
        // The field id goes to the custom control. On the root element of the child it would
        // be a duplicate, and the label would point at that element instead of the control.
        // Leave the key out instead of passing `undefined`, which would override the id
        // that the child sets on its own root element.
        if (!hasControl.value) {
          newChildProps.id = childProps.id || currentFieldId
        }
        // Accessibility attributes, aligned with antd React FormItem.
        const helpNode = getSlotPropsFnRun(slots, props, 'help')
        const extraNode = getSlotPropsFnRun(slots, props, 'extra')
        const { errors: itemErrors, warnings: itemWarnings } = mergedErrorList.value
        // Explicit help replaces validation messages in ErrorList, even when hidden.
        const hasHelp = isNonNullable(helpNode)
          ? isRenderable(helpNode)
          : itemErrors.length > 0 || itemWarnings.length > 0
        const hasExtra = isRenderable(extraNode)
        // `noStyle` skips the layout, so neither the help nor the extra container is rendered.
        const skipLayout = props.noStyle && !props.hidden
        if (currentFieldId && !skipLayout && (hasHelp || hasExtra)) {
          const describedbyArr: string[] = []
          // The control's own `aria-describedby` comes first, Form.Item only appends to it.
          if (childProps['aria-describedby']) {
            describedbyArr.push(childProps['aria-describedby'])
          }
          if (hasHelp) {
            describedbyArr.push(`${currentFieldId}_help`)
          }
          if (hasExtra) {
            describedbyArr.push(`${currentFieldId}_extra`)
          }
          newChildProps['aria-describedby'] = describedbyArr.join(' ')
        }
        if (itemErrors.length > 0) {
          newChildProps['aria-invalid'] = 'true'
        }
        if (props.required ?? isRequiredMark) {
          newChildProps['aria-required'] = 'true'
        }
        controlId = hasControl.value ? currentFieldId : newChildProps.id
        // Keep the array shape stable across renders (see issue #762).
        const control = createVNode(child, newChildProps)
        // Only set on the copy: the same child comes again when just this item renders
        Object.assign(control.props!, {
          // The handler of the user may still change the value, so it comes first
          onBlur: (...args: any[]) => {
            callHandler(childProps.onBlur, args)
            onFieldBlur(args[0])
          },
          onFocus: (...args: any[]) => {
            callHandler(childProps.onFocus, args)
            onFieldFocus()
          },
        })
        baseChildren = [control]
      }
      if (props.noStyle && !props.hidden) {
        return (
          <StatusProvider
            prefixCls={prefixCls.value}
            hasFeedback={props.hasFeedback}
            validateStatus={props.validateStatus}
            meta={meta.value}
            errors={mergedErrorList.value.errors}
            warnings={mergedErrorList.value.warnings}
            noStyle
            name={props.name}
          >
            {baseChildren}
          </StatusProvider>
        )
      }

      const tooltipSlotValue = getSlotPropsFnRun(slots, props, 'tooltip', false, props.tooltip)
      let mergedTooltip = props.tooltip
      if (tooltipSlotValue !== undefined) {
        const isTooltipOptions = !!(
          props.tooltip
          && typeof props.tooltip === 'object'
          && !Array.isArray(props.tooltip)
          && !isVNode(props.tooltip)
        )
        if (isTooltipOptions) {
          const isSlotOptions = !!(
            tooltipSlotValue
            && typeof tooltipSlotValue === 'object'
            && !Array.isArray(tooltipSlotValue)
            && !isVNode(tooltipSlotValue)
          )
          mergedTooltip = isSlotOptions
            ? { ...(props.tooltip as any), ...(tooltipSlotValue as any) }
            : { ...(props.tooltip as any), title: tooltipSlotValue as any }
        }
        else {
          mergedTooltip = tooltipSlotValue as any
        }
      }

      // The label should point at the id the control actually renders with.
      // A user provided `htmlFor` always takes precedence, including
      // `htmlFor={null}` which turns the association off, so only `undefined`
      // falls back.
      const mergedHtmlFor = props.htmlFor === undefined ? (controlId ?? currentFieldId) : props.htmlFor

      return (
        <ItemHolder
          {...omit(toRaw(props), ['preserve'])}
          htmlFor={mergedHtmlFor}
          tooltip={mergedTooltip}
          label={getSlotPropsFnRun(slots, props, 'label')}
          extra={getSlotPropsFnRun(slots, props, 'extra')}
          help={getSlotPropsFnRun(slots, props, 'help')}
          {...attrs}
          rootClass={rootClassName.value}
          prefixCls={prefixCls.value}
          fieldId={currentFieldId}
          isRequired={isRequiredMark}
          errors={mergedErrorList.value.errors}
          warnings={mergedErrorList.value.warnings}
          meta={meta.value}
          layout={props.layout}
          name={props.name}
        >
          <StatusProvider
            prefixCls={prefixCls.value}
            meta={meta.value}
            errors={mergedErrorList.value.errors}
            warnings={mergedErrorList.value.warnings}
            hasFeedback={props.hasFeedback}
            validateStatus={props.validateStatus}
            name={props.name}
            reportSubItemMeta={onSubItemMetaChange}
          >
            {baseChildren}
          </StatusProvider>
        </ItemHolder>
      )
    }
  },
  {
    name: 'AFormItem',
    inheritAttrs: false,
  },
)

export default InternalFormItem
