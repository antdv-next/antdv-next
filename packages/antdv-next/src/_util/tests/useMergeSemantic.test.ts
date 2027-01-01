import { describe, expect, it } from 'vitest'
import { computed, ref } from 'vue'
import { mergeStyles, useMergeSemantic, useMergeSemanticNoRef } from '../hooks'

const info = ref({ props: {} })

// https://github.com/ant-design/ant-design/pull/59223
describe('useMergeSemantic', () => {
  it('keeps the flat merge and explicit CSS resets of mergeStyles', () => {
    const contextStyles = Object.freeze({ root: Object.freeze({ color: 'red', padding: '12px' }) })

    expect(mergeStyles<any>(
      contextStyles,
      undefined,
      { root: { color: undefined, padding: 0 } },
      { root: undefined },
    )).toStrictEqual({ root: { color: undefined, padding: 0 } })
    expect(mergeStyles()).toEqual({})
    expect(contextStyles.root).toEqual({ color: 'red', padding: '12px' })
  })

  it('merges every semantic level named by the schema', () => {
    const schema = {
      dragger: { _default: 'default', default: {} },
      level1: { level2: { level3: {} } },
    }
    const stylesList = [
      {
        root: { color: 'red', padding: 12 },
        dragger: { default: { color: 'red', margin: 4 } },
        level1: { level2: { level3: { color: 'red', margin: 4, opacity: 0.5 } } },
      },
      undefined,
      {
        root: { padding: 0 },
        dragger: { default: undefined },
        level1: { level2: { level3: { color: undefined, opacity: 0 } } },
      },
    ]
    const expected = {
      root: { color: 'red', padding: 0 },
      dragger: { default: { color: 'red', margin: 4 } },
      level1: { level2: { level3: { color: undefined, margin: 4, opacity: 0 } } },
    }

    const [, styles] = useMergeSemantic<any, any, any>(ref([]), ref(stylesList), info, ref(schema))
    expect(styles.value).toStrictEqual(expected)

    const [, plainStyles] = useMergeSemanticNoRef<any, any, any>([], stylesList, info.value, schema)
    expect(plainStyles).toStrictEqual(expected)
  })

  it('recomputes nested styles when only the schema changes', () => {
    const nested = ref(false)
    const [, styles] = useMergeSemantic<any, any, any>(
      ref([]),
      ref([
        { popup: { root: { color: 'red', padding: 12 }, list: { margin: 8 } } },
        { popup: { root: { color: 'blue' } } },
      ]),
      info,
      computed<any>(() => ({ popup: nested.value ? { _default: 'root', root: {} } : { _default: 'root' } })),
    )
    expect(styles.value.popup.root).toEqual({ color: 'blue' })

    nested.value = true
    expect(styles.value.popup).toEqual({ root: { color: 'blue', padding: 12 }, list: { margin: 8 } })
  })

  it('normalizes style text at every level', () => {
    const [, styles] = useMergeSemantic<any, any, any>(
      ref([]),
      ref([{ popup: { root: 'color: red; padding: 12px' } }, { popup: { root: { color: 'blue' } } }]),
      info,
      ref({ popup: { _default: 'root', root: {} } }),
    )
    expect(styles.value.popup.root).toEqual({ color: 'blue', padding: '12px' })
  })

  it('keeps class names as strings when the schema also names the part', () => {
    const [classes] = useMergeSemantic<any, any, any>(
      ref([{ popup: { root: 'global-root', list: 'global-list' } }, { popup: 'local-root' }, { popup: { root: 'inner-root' } }]),
      ref([]),
      info,
      ref({ popup: { _default: 'root', root: {} } }),
    )
    expect(classes.value).toEqual({ popup: { root: 'global-root local-root inner-root', list: 'global-list' } })
  })
})
