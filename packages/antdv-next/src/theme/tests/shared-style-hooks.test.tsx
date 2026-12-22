import { createCache, extractStyle, StyleProvider } from '@antdv-next/cssinjs'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { nextTick, reactive } from 'vue'
import ConfigProvider from '../../config-provider'
import Dropdown from '../../dropdown'
import Menu from '../../menu'
import Popover from '../../popover'
import Tooltip from '../../tooltip'
import TreeSelect from '../../tree-select'
import { mount } from '/@tests/utils'

const { created, generated } = vi.hoisted(() => ({
  created: {} as Record<string, number>,
  generated: {} as Record<string, number>,
}))

vi.mock('../util/genStyleUtils', async (importOriginal) => {
  const origin = await importOriginal<any>()
  return {
    ...origin,
    genStyleHooks: (component: any, styleFn: any, ...rest: any[]) => {
      created[component] = (created[component] ?? 0) + 1
      return origin.genStyleHooks(component, (...args: any[]) => {
        generated[component] = (generated[component] ?? 0) + 1
        return styleFn(...args)
      }, ...rest)
    },
  }
})

// Same as `REMOVE_STYLE_DELAY` of `useGlobalCache` in cssinjs
const REMOVE_STYLE_DELAY = 500

const items = [{ key: '1', label: 'One' }]

async function visit(cache: ReturnType<typeof createCache>, children: () => any) {
  // Component styles stay in the document after unmount
  document.head.innerHTML = ''
  const wrapper = mount(() => <StyleProvider cache={cache}>{children()}</StyleProvider>)
  // The popup is rendered after its target
  await nextTick()
  await nextTick()
  const tags = Array.from(document.querySelectorAll('style[data-css-hash]')).map(ele => ele.outerHTML)
  const extracted = extractStyle(cache)
  wrapper.unmount()
  vi.advanceTimersByTime(REMOVE_STYLE_DELAY + 100)
  expect(cache.cache.size).toBe(0)
  return { tags, extracted }
}

describe('style hooks with options', () => {
  beforeEach(() => {
    vi.useFakeTimers()
    Object.keys(generated).forEach(key => delete generated[key])
  })

  afterEach(() => {
    vi.useRealTimers()
    document.head.innerHTML = ''
    document.body.innerHTML = ''
  })

  it('creates one hook per option set for all instances', async () => {
    await visit(createCache(), () => (
      <>
        <Tooltip title="a"><i /></Tooltip>
        <Tooltip title="b"><i /></Tooltip>
        <Popover content="a"><i /></Popover>
        <Popover content="b"><i /></Popover>
        <Menu items={items} />
        <Menu items={items} />
        <Dropdown open menu={{ items }}><i /></Dropdown>
        <Dropdown open menu={{ items }}><i /></Dropdown>
      </>
    ))
    expect(created.Tooltip).toBe(2)
    expect(created.Menu).toBe(2)
  })

  it('reuses the generated style when the component comes back', async () => {
    const cache = createCache()
    const render = () => (
      <>
        <Tooltip title="a"><i /></Tooltip>
        <Menu items={items} />
      </>
    )
    const first = await visit(cache, render)
    expect(generated).toMatchObject({ Tooltip: 1, Menu: 1 })
    expect(first.tags.join('')).toContain('.ant-tooltip')
    expect(first.tags.join('')).toContain('.ant-menu')

    expect(await visit(cache, render)).toEqual(first)
    expect(generated).toMatchObject({ Tooltip: 1, Menu: 1 })
  })

  it.each([
    ['first', (own: any, inner: any) => [inner, own]],
    ['last', (own: any, inner: any) => [own, inner]],
  ])('never mixes the hook without style, mounted %s', async (_, order) => {
    const cache = createCache()
    const own = () => (
      <>
        <Tooltip title="a"><i /></Tooltip>
        <Menu items={items} />
      </>
    )
    // Both render Tooltip / Menu inside and bring the style themselves
    const inner = () => (
      <>
        <Popover content="a"><i /></Popover>
        <Dropdown open menu={{ items }}><i /></Dropdown>
      </>
    )
    for (const render of order(own, inner)) {
      await visit(cache, render)
    }
    const { tags } = await visit(cache, inner)
    const body = (path: string) => tags.find(tag => tag.includes(path))!.replace(/<[^>]*>/g, '')

    expect(body('|Tooltip-Tooltip|ant-popover|')).toBe('')
    expect(body('|Menu-Menu|ant-dropdown-menu|')).toBe('')
    const css = (await visit(cache, own)).tags.join('')
    expect(css).toContain('.ant-tooltip-container')
    expect(css).toContain('.ant-menu-item')
  })

  it('generates again for another prefix or component token', async () => {
    const cache = createCache()
    const render = async (props: any) => (await visit(cache, () => (
      <ConfigProvider {...props}><Tooltip title="a"><i /></Tooltip></ConfigProvider>
    ))).tags.join('')

    expect(await render({})).not.toContain('.foo-tooltip')
    expect(await render({ prefixCls: 'foo' })).toContain('.foo-tooltip')
    const customized = await render({ theme: { components: { Tooltip: { maxWidth: 123 } } } })
    expect(customized).toContain('--ant-tooltip-max-width:123px')
    expect(await render({})).not.toContain('123px')
  })

  it('follows the tree prefix of a mounted TreeSelect', async () => {
    const props = reactive<any>({ prefixCls: 'foo' })
    const wrapper = mount(() => <TreeSelect {...props} treeData={[]} />)
    const css = () => Array.from(document.querySelectorAll('style')).map(ele => ele.innerHTML).join('')
    expect(css()).toContain('.foo-dropdown .foo-tree')

    props.prefixCls = 'bar'
    await nextTick()
    expect(css()).toContain('.bar-dropdown .bar-tree')
    expect(css()).not.toContain('.bar-dropdown .foo-tree')
    wrapper.unmount()
  })
})
