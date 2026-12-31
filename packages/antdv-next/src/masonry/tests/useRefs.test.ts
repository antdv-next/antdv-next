import { describe, expect, it } from 'vitest'
import useRefs from '../hooks/useRefs'

// https://github.com/ant-design/ant-design/pull/60400
describe('masonry item refs', () => {
  it('forgets detached keys and accepts a replacement with the same key', () => {
    const first = document.createElement('div')
    const second = document.createElement('div')
    const replacement = document.createElement('div')
    const [setRef, getRef] = useRefs()

    setRef(0, first)
    setRef('0', second)
    setRef(0, null)
    expect(getRef(0)).toBeUndefined()
    expect(getRef('0')).toBe(second)

    setRef(0, replacement)
    expect(getRef(0)).toBe(replacement)
  })
})
