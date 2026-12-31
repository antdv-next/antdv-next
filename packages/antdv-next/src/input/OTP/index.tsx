import type { CSSProperties, HTMLAttributes, SlotsType } from 'vue'
import type { SemanticClassNamesType, SemanticStylesType } from '../../_util/hooks'
import type { InputStatus } from '../../_util/statusUtils'
import type { EmitsMap, VueNode } from '../../_util/type'
import type { ComponentBaseProps, Variant } from '../../config-provider/context'
import type { SizeType } from '../../config-provider/SizeContext'
import type { InputRef } from '../Input'
import { clsx } from '@v-c/util'
import { computed, defineComponent, shallowRef, toRaw, watch } from 'vue'
import { isFocusMoveInside } from '../../_util/focus'
import { getAttrStyleAndClass, useMergeSemantic, useSemanticRootStyle, useToArr, useToProps } from '../../_util/hooks'
import { isRenderable } from '../../_util/is'
import { getMergedStatus } from '../../_util/statusUtils'
import { toPropsRefs } from '../../_util/tools'
import { devUseWarning, isDev } from '../../_util/warning'
import { useComponentBaseConfig } from '../../config-provider/context'
import { useDisabledContext } from '../../config-provider/DisabledContext'
import { useSize } from '../../config-provider/hooks/useSize'
import { useFormItemInputContext, useFormItemInputContextProvider } from '../../form/context.tsx'
import useVariant from '../../form/hooks/useVariant'
import useLocale from '../../locale/useLocale'
import useStyle from '../style/otp'
import OTPInput from './OTPInput'

const strToArr = (str: string) => (str || '').split('')

/**
 * Count user-perceived characters (grapheme clusters).
 * Needed because emoji like 🔒 are one grapheme but `string.length === 2` (UTF-16).
 * Project TS `lib` is ES2020 and does not type `Intl.Segmenter` yet.
 * Older browsers (e.g. Firefox < 125) lack `Intl.Segmenter`, fall back to code points.
 */
function countGraphemes(value: string): number {
  type SegmenterCtor = new (
    locales?: string | string[],
    options?: { granularity?: 'grapheme' | 'word' | 'sentence' },
  ) => { segment: (input: string) => Iterable<{ segment: string }> }
  const Segmenter = (Intl as unknown as { Segmenter?: SegmenterCtor }).Segmenter
  // Older browsers (e.g. Firefox < 125) lack `Intl.Segmenter`, fall back to code points
  if (typeof Segmenter !== 'function') {
    return Array.from(value).length
  }
  return Array.from(new Segmenter(undefined, { granularity: 'grapheme' }).segment(value)).length
}

export interface OTPSemanticClassNames {
  root?: string
  input?: string
  separator?: string
}

export interface OTPSemanticStyles {
  root?: CSSProperties
  input?: CSSProperties
  separator?: CSSProperties
}

export type OTPClassNamesType = SemanticClassNamesType<OTPProps, OTPSemanticClassNames>

export type OTPStylesType = SemanticStylesType<OTPProps, OTPSemanticStyles>

export interface OTPProps extends ComponentBaseProps,
  /* @vue-ignore */
  Omit<HTMLAttributes, 'onChange' | 'onInput' | 'onFocus' | 'onBlur'>,
  /* @vue-ignore */
  OTPEmitsProps {
  length?: number
  variant?: Variant
  size?: SizeType
  defaultValue?: string
  value?: string
  formatter?: (value: string) => string
  separator?: VueNode | ((index: number) => VueNode)
  disabled?: boolean
  status?: InputStatus
  mask?: boolean | string
  type?: HTMLInputElement['type']
  inputMode?: string
  autoComplete?: string
  autoFocus?: boolean
  classes?: OTPClassNamesType
  styles?: OTPStylesType
}

export type OTPEmits = EmitsMap<{
  'change': (value: string) => void
  'input': (cells: string[]) => void
  'update:value': (value: string) => void
  'focus': (ev: FocusEvent) => void
  'blur': (ev: FocusEvent) => void
}>
export interface OTPEmitsProps {
  onChange?: OTPEmits['change']
  onFocus?: OTPEmits['focus']
  onBlur?: OTPEmits['blur']
  onInput?: OTPEmits['input']
  'onUpdate:value'?: OTPEmits['update:value']
}

export interface OTPSlots {
  default: () => any
  separator: (params: { index: number }) => any
}

export type OPTSlots = OTPSlots

export interface OTPRef {
  focus: VoidFunction
  blur: VoidFunction
  nativeElement: HTMLDivElement
}

const OTP = defineComponent<
  OTPProps,
  OTPEmits,
  string,
  SlotsType<OTPSlots>
>(
  (props, { attrs, emit, slots, expose }) => {
    if (isDev) {
      const warning = devUseWarning('InputOTP')
      // Docs allow a single character or a single emoji; count graphemes, not UTF-16 units.
      const maskGraphemeCount = typeof props.mask === 'string' ? countGraphemes(props.mask) : 0
      warning(
        !(typeof props.mask === 'string' && maskGraphemeCount > 1),
        'usage',
        '`mask` prop should be a single character.',
      )
    }

    const {
      prefixCls,
      direction,
      class: contextClassName,
      style: contextStyle,
      classes: contextClassNames,
      styles: contextStyles,
    } = useComponentBaseConfig('otp', props)

    const [hashId, cssVarCls] = useStyle(prefixCls)

    const mergedLength = computed(() => props.length ?? 6)
    const mergedSize = useSize<SizeType>(ctx => (props.size ?? ctx) as SizeType)

    const contextDisabled = useDisabledContext()
    const mergedDisabled = computed(() => props.disabled ?? contextDisabled.value)

    const formItemInputContext = useFormItemInputContext()
    const mergedStatus = computed(() => getMergedStatus(formItemInputContext.value.status, props.status))
    const proxyFormContext = computed(() => ({
      ...formItemInputContext.value,
      status: mergedStatus.value,
      hasFeedback: false,
      feedbackIcon: null,
    }))
    useFormItemInputContextProvider(proxyFormContext)

    const { classes, styles, variant: customizeVariant } = toPropsRefs(props, 'classes', 'styles', 'variant')

    // `otp` global config, falling back to the `input` one
    const [mergedVariant] = useVariant('otp', customizeVariant, undefined, 'input')

    const mergedProps = computed(() => ({
      ...props,
      length: mergedLength.value,
      variant: mergedVariant.value,
      size: mergedSize.value,
      disabled: mergedDisabled.value,
    }))

    const contextStyleRoot = useSemanticRootStyle(contextStyle)
    const [mergedClassNames, mergedStyles] = useMergeSemantic<
      OTPClassNamesType,
      OTPStylesType,
      OTPProps
    >(
      useToArr(contextClassNames, classes),
      useToArr(contextStyles, contextStyleRoot as any, styles),
      useToProps(mergedProps),
    )

    const [inputLocale] = useLocale('Input')

    const inputRefs = shallowRef<Record<number, InputRef | null>>({})
    const containerRef = shallowRef<HTMLDivElement>()

    expose({
      focus: () => {
        inputRefs.value[0]?.focus?.()
      },
      blur: () => {
        for (let i = 0; i < mergedLength.value; i += 1) {
          inputRefs.value[i]?.blur?.()
        }
      },
      nativeElement: containerRef,
    })

    const internalFormatter = (txt: string) => (props.formatter ? props.formatter(txt) : txt)

    const initialValue = internalFormatter(props.value ?? props.defaultValue ?? '')
    const valueCells = shallowRef<string[]>(strToArr(initialValue))
    watch(() => props.value, (newValue) => {
      valueCells.value = strToArr(internalFormatter(newValue ?? ''))
    })

    const triggerValueCellsChange = (nextValueCells: string[]) => {
      const prevValue = valueCells.value.join('')
      valueCells.value = nextValueCells
      emit('input', [...nextValueCells])
      const nextValue = nextValueCells.join('')
      emit('update:value', nextValue)
      if (
        nextValueCells.length === mergedLength.value
        && nextValueCells.every(cell => cell)
        && nextValue !== prevValue
      ) {
        emit('change', nextValue)
      }
    }

    const patchValue = (index: number, txt: string) => {
      let nextCells = [...valueCells.value]
      for (let i = 0; i < index; i += 1) {
        if (!nextCells[i]) {
          nextCells[i] = ''
        }
      }
      if (txt.length <= 1) {
        nextCells[index] = txt
      }
      else {
        nextCells = nextCells.slice(0, index).concat(strToArr(txt))
      }
      for (let i = nextCells.length - 1; i >= 0; i -= 1) {
        if (nextCells[i])
          break
        nextCells.pop()
      }
      // Format before limiting the length to avoid losing valid characters.
      const formattedValue = internalFormatter(nextCells.map(cell => cell || ' ').join(''))
      return strToArr(formattedValue).map((cell, i) => {
        if (cell === ' ' && !nextCells[i]) {
          return nextCells[i]
        }
        return cell
      }).slice(0, mergedLength.value)
    }

    const handleInputChange = (index: number, txt: string) => {
      const nextCells = patchValue(index, txt)
      triggerValueCellsChange(nextCells as any)
      const nextIndex = Math.min(index + txt.length, mergedLength.value - 1)
      if (nextIndex !== index && nextCells[index] !== undefined) {
        inputRefs.value[nextIndex]?.focus?.()
      }
    }

    const handleActiveChange = (nextIndex: number) => {
      inputRefs.value[nextIndex]?.focus?.()
    }

    const handleInputFocus = (event: FocusEvent, index: number) => {
      for (let i = 0; i < index; i += 1) {
        if (!valueCells.value[i]) {
          inputRefs.value[i]?.focus()
          break
        }
      }
      emit('focus', event)
    }

    // Typing moves the focus from cell to cell, which is not a blur of the whole control
    const handleFocusout = (event: FocusEvent) => {
      if (!isFocusMoveInside(event)) {
        emit('blur', event)
      }
    }

    const renderSeparator = (index: number) => {
      const separatorNode = slots.separator
        ? slots.separator({ index })
        : typeof props.separator === 'function' ? props.separator(index) : props.separator
      if (!isRenderable(separatorNode)) {
        return null
      }
      return (
        <span
          key={`otp-sep-${index}`}
          class={clsx(`${prefixCls.value}-separator`, mergedClassNames.value.separator)}
          style={mergedStyles.value.separator}
        >
          {separatorNode}
        </span>
      )
    }

    return () => {
      const rawProps = toRaw(props)
      const { className, style, restAttrs: rootAttrs } = getAttrStyleAndClass(attrs)
      // `aria-invalid` is not supported on `role="group"`, so it is set on each cell instead
      const { 'aria-invalid': ariaInvalid, ...restAttrs } = rootAttrs as Record<string, any>
      const mergedAriaInvalid = ariaInvalid ?? (mergedStatus.value === 'error' || undefined)
      const otpCellLabel = inputLocale.value.otpCell
      const getCellLabel = (index: number) => otpCellLabel
        ?.replace(/\$\{index\}/g, String(index + 1))
        .replace(/\$\{total\}/g, String(mergedLength.value))

      return (
        <div
          {...restAttrs}
          ref={containerRef}
          class={clsx(
            className,
            prefixCls.value,
            cssVarCls.value,
            rawProps.rootClass,
            contextClassName.value,
            hashId.value,
            {
              [`${prefixCls.value}-sm`]: mergedSize.value === 'small',
              [`${prefixCls.value}-lg`]: mergedSize.value === 'large',
              [`${prefixCls.value}-rtl`]: direction.value === 'rtl',
            },
            mergedClassNames.value.root,
          )}
          style={{ ...mergedStyles.value.root, ...style }}
          role="group"
          onFocusout={handleFocusout}
        >
          {Array.from({ length: mergedLength.value }).map((_, index) => (
            <>
              <OTPInput
                key={`otp-${index}`}
                prefixCls={prefixCls.value}
                index={index}
                aria-label={getCellLabel(index)}
                aria-invalid={mergedAriaInvalid}
                value={valueCells.value[index] || ''}
                onChange={handleInputChange}
                onActiveChange={handleActiveChange}
                onFocus={(event: FocusEvent) => handleInputFocus(event, index)}
                autoFocus={index === 0 ? props.autoFocus : undefined}
                mask={props.mask}
                type={props.type}
                inputMode={props.inputMode}
                autoComplete={props.autoComplete}
                size={mergedSize.value}
                variant={mergedVariant.value}
                status={mergedStatus.value}
                disabled={props.disabled}
                class={clsx(`${prefixCls.value}-input`, mergedClassNames.value.input)}
                style={mergedStyles.value.input}
                ref={(instance: any) => {
                  inputRefs.value[index] = instance
                }}
              />
              {index < mergedLength.value - 1 ? renderSeparator(index) : null}
            </>
          ))}
        </div>
      )
    }
  },
  {
    name: 'AInputOtp',
    inheritAttrs: false,
  },
)

export default OTP
