import type { RowProps } from '../row.tsx'
import { flushPromises } from '@vue/test-utils'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { nextTick, shallowRef } from 'vue'
import { Row } from '..'
import { mount } from '/@tests/utils'

const MD = '(min-width: 768px)'

describe('row breakpoint subscription', () => {
  const listeners = new Map<string, Set<(e: { matches: boolean }) => void>>()
  let matched: Set<string>

  const listenerCount = () => [...listeners.values()].reduce((sum, set) => sum + set.size, 0)

  const changeMedia = (query: string, matches: boolean) => {
    if (matches)
      matched.add(query)
    else
      matched.delete(query)
    listeners.get(query)?.forEach(listener => listener({ matches }))
  }

  beforeEach(() => {
    listeners.clear()
    matched = new Set(['(max-width: 575px)'])
    vi.spyOn(window, 'matchMedia').mockImplementation((query: string) => {
      if (!listeners.has(query))
        listeners.set(query, new Set())
      const set = listeners.get(query)!
      return {
        matches: matched.has(query),
        media: query,
        addEventListener: (_: string, fn: any) => set.add(fn),
        removeEventListener: (_: string, fn: any) => set.delete(fn),
      } as unknown as MediaQueryList
    })
  })

  afterEach(() => {
    vi.restoreAllMocks()
  })

  it('only observes breakpoints while a Row uses responsive props', async () => {
    const rowProps = shallowRef<RowProps>({ align: 'middle', gutter: [8, 16] })
    const wrapper = mount(() => <Row {...rowProps.value} />)
    await flushPromises()
    expect(window.matchMedia).not.toHaveBeenCalled()
    const row = wrapper.find<HTMLElement>('.ant-row')
    expect(row.classes()).toContain('ant-row-middle')
    expect(row.element.style.rowGap).toBe('16px')

    rowProps.value = { gutter: [8, { xs: 12, md: 24 }] }
    await flushPromises()
    expect(row.element.style.rowGap).toBe('12px')
    expect(listenerCount()).toBeGreaterThan(0)

    changeMedia(MD, true)
    await flushPromises()
    expect(row.element.style.rowGap).toBe('24px')

    rowProps.value = {}
    await flushPromises()
    expect(listenerCount()).toBe(0)

    // The viewport changed while nothing was observed
    changeMedia(MD, false)
    rowProps.value = { justify: { xs: 'center', md: 'end' } }
    // Already right in the render that enables the observation
    await nextTick()
    expect(row.classes()).toContain('ant-row-center')
    expect(row.classes()).not.toContain('ant-row-end')
    wrapper.unmount()
    expect(listenerCount()).toBe(0)
  })

  it.each<[string, RowProps]>([
    ['align', { align: { xs: 'top' } }],
    ['justify', { justify: { xs: 'end' } }],
    ['gutter', { gutter: { xs: 8 } }],
    ['vertical gutter', { gutter: [8, { xs: 8 }] }],
  ])('observes breakpoints for responsive %s', async (_, props) => {
    const wrapper = mount(() => <Row {...props} />)
    await flushPromises()
    expect(listenerCount()).toBeGreaterThan(0)
    wrapper.unmount()
    expect(listenerCount()).toBe(0)
  })
})
