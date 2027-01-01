import type { CSSProperties, Ref } from 'vue'
import type { AnyObject, EmptyObject, ValidChar } from '../type'
import { classNames as clsx } from '@v-c/util'
import { omit } from 'es-toolkit'
import { computed, toRef, unref } from 'vue'
import { normalizeStyle } from '../styleUtils'

export type SemanticSchema = { _default?: string } & {
  [key: `${ValidChar}${string}`]: SemanticSchema
}

export type SemanticClassNames<Name extends string> = Partial<Record<Name, string>>

export type SemanticStyles<Name extends string> = Partial<Record<Name, CSSProperties>>

export type Resolvable<T, P extends AnyObject> = T | ((info: { props: P }) => T)

export type SemanticType<P = any, T = any> = T | ((info: { props: P }) => T)

export type SemanticClassNamesType<
  Props extends AnyObject,
  SemanticClassNames extends { [K in keyof SemanticClassNames]?: string },
  NestedStructure extends EmptyObject = EmptyObject,
> = Resolvable<Readonly<SemanticClassNames>, Props>
  & NestedStructure

export type SemanticStylesType<
  Props extends AnyObject,
  SemanticStyles extends { [K in keyof SemanticStyles]?: CSSProperties },
  NestedStructure extends EmptyObject = EmptyObject,
> = Resolvable<Readonly<SemanticStyles>, Props>
  & NestedStructure
// ========================= ClassNames =========================

// ========================= ClassNames =========================
export function mergeClassNames<
  Name extends string,
  SemanticClassNames extends Partial<Record<Name, any>>,
>(schema?: SemanticSchema, ...classNames: (SemanticClassNames | undefined)[]) {
  const mergedSchema = schema || {}

  return classNames.filter(Boolean).reduce<SemanticClassNames>((acc: any, cur) => {
    // Loop keys of the current classNames
    Object.keys(cur || {}).forEach((key) => {
      const keySchema = mergedSchema[key as keyof SemanticSchema] as SemanticSchema
      const curVal = (cur as SemanticClassNames)[key as keyof SemanticClassNames]
      if (keySchema && typeof keySchema === 'object') {
        if (curVal && typeof curVal === 'object') {
          // Loop fill
          acc[key] = mergeClassNames(keySchema, acc[key], curVal)
        }
        else {
          // Covert string to object structure
          const { _default: defaultField } = keySchema
          if (defaultField) {
            acc[key] = acc[key] || {}
            acc[key][defaultField] = clsx(acc[key][defaultField], curVal)
          }
          else if (curVal) {
            acc[key] = clsx(acc[key], curVal)
          }
        }
      }
      else {
        // Flatten fill
        acc[key] = clsx(acc[key], curVal)
      }
    })
    return acc
  }, {} as SemanticClassNames)
}

function useSemanticClassNames<ClassNamesType extends AnyObject>(schema?: SemanticSchema, ...classNames: (Partial<ClassNamesType> | undefined)[]) {
  return mergeClassNames(schema, ...classNames)
}

// =========================== Styles ===========================
function mergeStylesBySchema<StylesType extends AnyObject>(
  schema: SemanticSchema = {},
  ...styles: (Partial<StylesType> | undefined)[]
) {
  return styles
    .filter(Boolean)
    .reduce<Record<PropertyKey, any>>((acc, cur = {}) => {
      Object.keys(cur).forEach((key) => {
        const keySchema = schema[key as keyof SemanticSchema] as SemanticSchema | undefined
        const curVal = cur[key]
        const isStyleText = typeof curVal === 'string' || Array.isArray(curVal)
        // Only go deeper when the schema names semantic parts below this key
        if (keySchema && !isStyleText && Object.keys(keySchema).some(schemaKey => schemaKey !== '_default')) {
          acc[key] = mergeStylesBySchema(keySchema, acc[key], curVal)
          return
        }
        // A semantic part value may be a string/array (e.g.
        // useSemanticRootStyle wraps a user `style` as { root: 'color: …' });
        // normalize so merging never produces numeric-indexed keys.
        acc[key] = { ...acc[key], ...(normalizeStyle(curVal) as CSSProperties) }
      })
      return acc
    }, {})
}

export function mergeStyles<StylesType extends AnyObject>(...styles: (Partial<StylesType> | undefined)[]): Record<PropertyKey, CSSProperties> {
  return mergeStylesBySchema({}, ...styles)
}

function useSemanticStyles<StylesType extends AnyObject>(schema?: SemanticSchema, ...styles: (Partial<StylesType> | undefined)[]) {
  return mergeStylesBySchema(schema, ...styles)
}

// =========================== Export ===========================
function fillObjectBySchema<T extends AnyObject>(obj: T, schema: SemanticSchema): T {
  const newObj: any = { ...obj }
  Object.keys(schema).forEach((key) => {
    if (key !== '_default') {
      const nestSchema = (schema as any)[key] as SemanticSchema
      const nextValue = newObj[key] || {}
      // A key with `_default` is filled while merging. Its parts can be plain class strings,
      // which must not be spread into objects.
      newObj[key] = nestSchema && !nestSchema._default ? fillObjectBySchema(nextValue, nestSchema) : nextValue
    }
  })
  return newObj
}

export function resolveStyleOrClass<T extends AnyObject>(value: T | ((config: any) => T), info: { props: AnyObject }) {
  return typeof value === 'function' ? value(info) : value
}

type MaybeFn<T, P> = T | ((info: { props: P }) => T) | undefined

type ObjectOnly<T> = T extends (...args: any) => any ? never : T

/**
 * @desc Merge classNames and styles from multiple sources. When `schema` is provided, it **must** provide the nest object structure.
 * @descZH 合并来自多个来源的 classNames 和 styles，当提供了 `schema` 时，必须提供嵌套的对象结构。
 */
/**
 * @desc Merge classNames and styles from multiple sources. When `schema` is provided, it **must** provide the nest object structure.
 * @descZH 合并来自多个来源的 classNames 和 styles，当提供了 `schema` 时，必须提供嵌套的对象结构。
 */
export function useMergeSemantic<
  ClassNamesType extends AnyObject,
  StylesType extends AnyObject,
  Props extends AnyObject,
>(
  classNamesList: Ref<MaybeFn<ClassNamesType, Props>[]>,
  stylesList: Ref<MaybeFn<StylesType, Props>[]>,
  info: Ref<{ props: Props }>,
  schema?: Ref<SemanticSchema>,
) {
  // Only touch `info.value` for function-form entries: the merged props object
  // behind it is usually a full spread of the component props, and evaluating
  // it for every instance just to pass it to a plain object is pure waste.
  const resolveLazy = <T extends AnyObject>(value: MaybeFn<T, Props>) => {
    if (!value) {
      return undefined
    }
    return typeof value === 'function' ? value(info.value) : value
  }

  // Two computeds only: every component has these, so each one more is paid by every instance.
  const mergedClassNames = computed(() => {
    const mergedSchema = schema?.value
    const merged = useSemanticClassNames(mergedSchema, ...classNamesList.value.map(resolveLazy)) as ObjectOnly<ClassNamesType>
    return mergedSchema ? fillObjectBySchema(merged, mergedSchema) : merged
  })
  const mergedStyles = computed(() => {
    const mergedSchema = schema?.value
    const merged = useSemanticStyles(mergedSchema, ...stylesList.value.map(resolveLazy)) as ObjectOnly<StylesType>
    return mergedSchema ? fillObjectBySchema(merged, mergedSchema) : merged
  })
  return [mergedClassNames, mergedStyles] as const
}

export function useMergeSemanticNoRef<
  ClassNamesType extends AnyObject,
  StylesType extends AnyObject,
  Props extends AnyObject,
>(
  classNamesList: MaybeFn<ClassNamesType, Props>[],
  stylesList: MaybeFn<StylesType, Props>[],
  info: { props: Props },
  schema?: SemanticSchema,
) {
  const resolvedClassNamesList = classNamesList.map(classNames =>
    classNames ? resolveStyleOrClass(classNames, info) : undefined,
  )

  const resolvedStylesList = stylesList.map(styles =>
    styles ? resolveStyleOrClass(styles, info) : undefined,
  )

  const mergedClassNames = useSemanticClassNames(
    schema,
    ...resolvedClassNamesList,
  ) as ObjectOnly<ClassNamesType>

  const mergedStyles = useSemanticStyles(schema, ...resolvedStylesList) as ObjectOnly<StylesType>
  const fn = () => {
    if (!schema) {
      return [mergedClassNames, mergedStyles] as const
    }
    return [
      fillObjectBySchema<ObjectOnly<ClassNamesType>>(mergedClassNames, schema),
      fillObjectBySchema<ObjectOnly<StylesType>>(mergedStyles, schema),
    ] as const
  }
  return fn()
}
// The three helpers below return plain getters: only the computeds of `useMergeSemantic` read
// them, and those keep the result.
export function useToArr<T = any>(...args: Ref<T | undefined>[]) {
  return toRef(() => args.map(unref))
}

export function useToProps<T>(props: Ref<T>) {
  return toRef(() => ({ props: props.value }))
}

/**
 * Wrap a root-level inline style (e.g. `ConfigProvider` component `style`) into a
 * semantic `{ root: style }` object so it can be merged into the `styles` list at a
 * defined priority instead of being applied directly on the root element (which would
 * clobber the semantic `styles.root`). Aligns root semantic style priority.
 *
 * `key` lets components whose legacy inline `style` targets a non-root semantic node
 * (e.g. Drawer `section`, Upload `trigger`, Badge `indicator`) reuse the same wrapper.
 * It accepts a ref for the cases where the target node depends on the current props
 * (e.g. Badge switches between `root` and `indicator`).
 * sync ant-design#58474 ant-design#58564
 */
export function useSemanticRootStyle<Style = CSSProperties, Key extends string = 'root'>(
  style: Ref<Style | undefined>,
  key: Key | Ref<Key> = 'root' as Key,
) {
  return toRef(() => (style.value ? ({ [unref(key)]: style.value } as Partial<Record<Key, Style>>) : undefined))
}

interface RemoveBaseAttributesOptions {
  class?: boolean
  style?: boolean
  omit?: string[]
}
const defaultOptions = {
  class: true,
  style: true,
}

export function pureAttrs(attrs: Record<string, any>, options: RemoveBaseAttributesOptions = defaultOptions) {
  const newAttrs = { ...attrs }
  if (options.class) {
    delete newAttrs.class
  }
  if (options.style) {
    delete newAttrs.style
  }
  if (options.omit) {
    return omit(newAttrs, options.omit)
  }
  return newAttrs
}

export function getAttrStyleAndClass(attrs: Record<string, any>, options?: RemoveBaseAttributesOptions, props?: Record<string, any>) {
  return {
    className: attrs.class ?? props?.class,
    // Normalize so callers can safely spread the style (a user `style` may be
    // a string/array, which Vue passes through untouched).
    style: normalizeStyle(attrs.style ?? props?.style),
    restAttrs: pureAttrs(attrs, options),
  } as { className: any, style: any, restAttrs: Record<string, any> }
}
