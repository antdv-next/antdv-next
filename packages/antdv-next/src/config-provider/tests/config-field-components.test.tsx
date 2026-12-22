import { createCache, StyleProvider } from '@antdv-next/cssinjs'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { defineComponent, nextTick, reactive, shallowRef } from 'vue'
import ConfigProvider from '..'
import { Affix } from '../../affix'
import AutoComplete from '../../auto-complete'
import Badge from '../../badge'
import Button from '../../button'
import Cascader from '../../cascader'
import Flex from '../../flex'
import FloatButton from '../../float-button'
import { Col, Row } from '../../grid'
import Input from '../../input'
import Popconfirm from '../../popconfirm'
import { SpaceCompact } from '../../space'
import Spin from '../../spin'
import Table from '../../table'
import Tag, { CheckableTag } from '../../tag'
import theme from '../../theme'
import Tooltip from '../../tooltip'
import TreeSelect from '../../tree-select'
import { useConfigProvider } from '../context'
import { mount } from '/@tests/utils'

const PopconfirmPanel = (Popconfirm as any)._InternalPanelDoNotUseOrYouWillBeFired
const FloatButtonPanel = (FloatButton as any)._InternalPanelDoNotUseOrYouWillBeFired

const columns = [{ dataIndex: 'name', title: 'Name' }]
const filterColumns = [{ ...columns[0], filters: [], filterDropdownProps: { open: true } }]
const dataSource = [{ key: 1, name: 'Jack' }]

const Leaf = defineComponent(() => () => (
  <>
    <Row>row</Row>
    <Col span={12}>col</Col>
    <Flex>flex</Flex>
    <Tag closable>tag</Tag>
    <CheckableTag checked>checkable</CheckableTag>
    <AutoComplete value="a" />
    <TreeSelect open treeData={[]} />
    <Cascader open options={[]} />
    <Table columns={columns} dataSource={dataSource} pagination={false} />
    <SpaceCompact><Button>button</Button></SpaceCompact>
    <Affix><i /></Affix>
    <Badge count={5} />
    <PopconfirmPanel title="title" />
    <FloatButtonPanel />
    <Spin>spin</Spin>
    <Tooltip title="title" open><i /></Tooltip>
  </>
))

function mountWithUpdates(props: Record<string, any>, Content: any = Leaf) {
  const updates: Record<string, number> = {}
  const wrapper = mount(defineComponent(() => () => (
    <ConfigProvider {...props}><Content /></ConfigProvider>
  )), {
    global: {
      mixins: [{
        updated(this: any) {
          const name = this.$options.name
          updates[name] = (updates[name] ?? 0) + 1
        },
      }],
    },
  })
  return { updates, wrapper }
}

const COMPONENTS = [
  'ARow',
  'ACol',
  'AFlex',
  'ATag',
  'ACheckableTag',
  'ASelect',
  'ATreeSelect',
  'ACascader',
  'AInternalTable',
  'ASpaceCompact',
  'AAffix',
  'AScrollNumber',
  'APopconfirmOverlay',
  'AFloatButtonPurePanel',
  'ASpin',
  'ATooltip',
]

// Most cases mount dozens of components at once, which can take seconds on a busy machine
describe('ConfigProvider field subscription of components', { timeout: 20_000 }, () => {
  afterEach(() => {
    document.body.innerHTML = ''
  })

  it.each([
    ['the theme', { theme: { algorithm: theme.darkAlgorithm } }],
    ['the config of another component', { alert: { class: 'foo' } }],
  ])('does not re-render when only %s changes', async (_, changed) => {
    const props = reactive<any>({ theme: { algorithm: theme.defaultAlgorithm } })
    const { updates, wrapper } = mountWithUpdates(props)
    COMPONENTS.forEach(name => expect(wrapper.findComponent({ name }).exists(), name).toBe(true))
    await nextTick()
    Object.keys(updates).forEach(key => delete updates[key])

    Object.assign(props, changed)
    await nextTick()

    expect(Object.keys(updates).filter(name => COMPONENTS.includes(name))).toEqual([])
  })

  it('does not re-render the filter dropdown when another config changes', async () => {
    const props = reactive<any>({})
    const { updates, wrapper } = mountWithUpdates(props, () => <Table columns={filterColumns} dataSource={dataSource} />)
    await nextTick()
    expect(wrapper.findComponent({ name: 'FilterDropdownMenuWrapper' }).exists()).toBe(true)
    Object.keys(updates).forEach(key => delete updates[key])

    props.alert = { class: 'foo' }
    await nextTick()
    expect(updates.FilterDropdownMenuWrapper).toBeUndefined()

    props.renderEmpty = (name: string) => `empty ${name}`
    await nextTick()
    expect(document.body.textContent).toContain('empty Table.filter')
  })

  it('does not derive prefixes again when another config changes', async () => {
    const getPrefixCls = vi.fn((suffixCls?: string, customizePrefixCls?: string) =>
      customizePrefixCls || (suffixCls ? `foo-${suffixCls}` : 'foo'))
    const config = shallowRef<any>({ getPrefixCls, iconPrefixCls: 'fooicon' })
    const wrapper = mount(defineComponent(() => {
      useConfigProvider(config)
      return () => <Leaf />
    }))
    await nextTick()
    expect(wrapper.find('.foo-row').exists()).toBe(true)
    getPrefixCls.mockClear()

    config.value = { ...config.value, alert: { class: 'foo' } }
    await nextTick()
    expect(getPrefixCls).not.toHaveBeenCalled()
  })

  it('applies direction, prefixCls and component config changes', async () => {
    const props = reactive<any>({})
    const { wrapper } = mountWithUpdates(props)
    const rtl = ['row', 'col', 'flex', 'tag', 'space-compact', 'cascader', 'tree-select-dropdown', 'spin', 'tooltip']
    const missing = (prefix: string) => rtl.filter((name) => {
      const cls = name === 'cascader' ? 'select' : name
      return !document.body.querySelector(`.${prefix}-${cls}-rtl`) && !wrapper.find(`.${prefix}-${cls}-rtl`).exists()
    })
    expect(missing('ant')).toEqual(rtl)

    props.direction = 'rtl'
    await nextTick()
    expect(missing('ant')).toEqual([])

    props.prefixCls = 'foo'
    await nextTick()
    expect(missing('foo')).toEqual([])
    for (const cls of ['scroll-number', 'tag-checkable', 'float-btn-pure', 'popconfirm-buttons .foo-btn']) {
      expect(wrapper.find(`.foo-${cls}`).exists(), cls).toBe(true)
    }

    props.flex = { class: 'ctx-flex', style: { color: 'red' }, vertical: true }
    props.tag = { class: 'ctx-tag', style: { color: 'red' }, closeIcon: <b class="ctx-close" /> }
    props.autoComplete = { allowClear: { clearIcon: <b class="ctx-clear" /> } }
    await nextTick()
    expect(wrapper.find('.foo-flex').classes()).toEqual(expect.arrayContaining(['ctx-flex', 'foo-flex-vertical']))
    expect(wrapper.find('.foo-flex').attributes('style')).toContain('color: red')
    expect(wrapper.find('.foo-tag-checkable').classes()).toContain('ctx-tag')
    expect(wrapper.find('.foo-tag-checkable').attributes('style')).toContain('color: red')
    expect(wrapper.find('.ctx-close').exists()).toBe(true)
    expect(wrapper.find('.ctx-clear').exists()).toBe(true)

    props.flex = undefined
    await nextTick()
    expect(wrapper.find('.foo-flex').classes()).not.toContain('ctx-flex')
  })

  it('applies in-place changes of a reactive component config', async () => {
    const flex = reactive<any>({ class: 'foo' })
    const { wrapper } = mountWithUpdates({ flex }, () => <Flex>flex</Flex>)
    flex.class = 'bar'
    flex.vertical = true
    await nextTick()
    expect(wrapper.find('.ant-flex').classes()).toEqual(expect.arrayContaining(['bar', 'ant-flex-vertical']))
  })

  it('resolves fields through nested providers', async () => {
    const outer = reactive<any>({ direction: 'rtl', flex: { class: 'outer' } })
    const inner = reactive<any>({})
    const wrapper = mount(() => (
      <ConfigProvider {...outer}>
        <Row class="outer-row" />
        <ConfigProvider {...inner}>
          <Row class="inner-row" />
          <Flex>flex</Flex>
        </ConfigProvider>
      </ConfigProvider>
    ))
    expect(wrapper.find('.inner-row').classes()).toContain('ant-row-rtl')
    expect(wrapper.find('.ant-flex').classes()).toContain('outer')

    inner.direction = 'ltr'
    inner.flex = { class: 'inner' }
    await nextTick()
    expect(wrapper.find('.outer-row').classes()).toContain('ant-row-rtl')
    expect(wrapper.find('.inner-row').classes()).not.toContain('ant-row-rtl')
    expect(wrapper.find('.ant-flex').classes()).toContain('inner')

    outer.prefixCls = 'foo'
    outer.flex = { class: 'changed' }
    await nextTick()
    expect(wrapper.find('.inner-row').classes()).toContain('foo-row')
    expect(wrapper.find('.foo-flex').classes()).toContain('inner')
  })

  it('calls functions of the config as before', async () => {
    const calls: [string, any, any][] = []
    const record = (name: string, result: any) => function (this: any, arg: any) {
      calls.push([name, this, arg])
      return result
    }
    const target = document.createElement('div')
    const getTargetContainer = vi.fn(() => target)
    const props = reactive<any>({
      renderEmpty: record('renderEmpty', 'no data'),
      transformCellText: record('transformCellText', 'cell'),
      getTargetContainer,
    })
    const { wrapper } = mountWithUpdates(props, () => (
      <>
        <TreeSelect open treeData={[]} />
        <Table columns={columns} dataSource={dataSource} pagination={false} />
        <Affix><i /></Affix>
      </>
    ))
    await nextTick()

    const treeSelectCall = calls.find(([, , arg]) => arg === 'TreeSelect')!
    const cellCall = calls.find(([name]) => name === 'transformCellText')!
    expect(treeSelectCall[1]).toHaveProperty('getPrefixCls')
    expect(cellCall[1]).toHaveProperty('getPrefixCls')
    expect(cellCall[2]).toMatchObject({ index: 0, record: dataSource[0], text: 'Jack' })
    expect(document.body.textContent).toContain('no data')
    expect(wrapper.find('td').text()).toBe('cell')
    expect(getTargetContainer).toHaveBeenCalled()

    const changedTarget = vi.fn(() => target)
    props.renderEmpty = () => 'nothing'
    props.transformCellText = () => 'changed'
    props.getTargetContainer = changedTarget
    await nextTick()
    expect(document.body.textContent).toContain('nothing')
    expect(wrapper.find('td').text()).toBe('changed')
    expect(changedTarget).toHaveBeenCalled()

    props.renderEmpty = undefined
    props.transformCellText = undefined
    await nextTick()
    expect(document.body.textContent).not.toContain('nothing')
    expect(wrapper.find('td').text()).toBe('Jack')
  })

  it('updates the tooltip placements when a size they use changes', async () => {
    const props = reactive<any>({ theme: { token: { colorPrimary: 'red' } } })
    const { updates, wrapper } = mountWithUpdates(props, () => <Tooltip title="title"><i /></Tooltip>)
    const placements = () => wrapper.findComponent({ name: 'VcTooltip' }).props('builtinPlacements') as any
    const origin = placements()

    props.theme = { token: { colorPrimary: 'blue' } }
    await nextTick()
    expect(placements()).toBe(origin)
    expect(updates.ATooltip).toBeUndefined()

    for (const token of [{ marginXXS: 20 }, { marginXXS: 20, sizePopupArrow: 40 }]) {
      const [, before] = placements().top.offset
      props.theme = { token }
      await nextTick()
      expect(placements().top.offset[1]).toBeLessThan(before)
    }

    const before = placements().top.overflow.shiftX
    props.theme = { token: { marginXXS: 20, sizePopupArrow: 40, borderRadius: 30 } }
    await nextTick()
    expect(placements().top.overflow.shiftX).toBeGreaterThan(before)
  })

  it('estimates the rows of a virtual table again when the theme changes their height', async () => {
    const props = reactive<any>({ theme: { token: { colorPrimary: '#ff0000' } } })
    const VirtualTable = defineComponent(() => () => (
      <Table virtual scroll={{ x: 500, y: 300 }} columns={columns} dataSource={dataSource} pagination={false} />
    ))
    const wrapper = mount(() => <ConfigProvider {...props}><VirtualTable /></ConfigProvider>)
    const getHeight = () => wrapper.find<HTMLElement>('.ant-table-tbody-virtual-holder > div').element.style.height
    await nextTick()
    expect(getHeight()).toBe('55px')

    props.theme = { algorithm: theme.compactAlgorithm }
    await nextTick()
    await nextTick()
    expect(getHeight()).toBe('37px')
  })

  it('keeps tooltip placements per provider and after the first tooltip is gone', async () => {
    const outer = reactive<any>({ theme: { token: { marginXXS: 10 } } })
    const first = shallowRef(true)
    const wrapper = mount(() => (
      <ConfigProvider {...outer}>
        {first.value && <Tooltip title="first"><i /></Tooltip>}
        <Tooltip title="second"><i class="second" /></Tooltip>
        <ConfigProvider theme={{ token: { marginXXS: 30 } }}><Tooltip title="inner"><i /></Tooltip></ConfigProvider>
      </ConfigProvider>
    ))
    const offsets = () => wrapper.findAllComponents({ name: 'VcTooltip' })
      .map(item => (item.props('builtinPlacements') as any).bottom.offset[1])
    const [origin, second, inner] = offsets()
    expect(second).toBe(origin)
    expect(inner).toBe(origin + 20)

    first.value = false
    await nextTick()
    outer.theme = { token: { marginXXS: 15 } }
    await nextTick()
    expect(offsets()).toEqual([origin + 5, inner])
  })

  it('inserts styles in the same order for changed and initial prefixes', async () => {
    const Content = () => (
      <>
        <Row />
        <Flex>flex</Flex>
        <SpaceCompact><Button>button</Button></SpaceCompact>
        <Input />
      </>
    )
    const order = () => Array.from(document.querySelectorAll('style[data-cache-path*="|foo-"][data-cache-path$="|fooicon"]'))
      .map(ele => ele.getAttribute('data-cache-path')!.split('|').slice(-3).join('|'))
    const changed = { prefixCls: 'foo', iconPrefixCls: 'fooicon' }
    const run = async (prefixes?: typeof changed) => {
      document.head.innerHTML = ''
      const props = reactive<any>({ ...prefixes })
      const cache = createCache()
      const wrapper = mount(() => (
        <StyleProvider cache={cache}><ConfigProvider {...props}><Content /></ConfigProvider></StyleProvider>
      ))
      Object.assign(props, changed)
      await nextTick()
      const result = order()
      wrapper.unmount()
      return result
    }

    const initial = await run(changed)
    expect(initial.length).toBeGreaterThan(4)
    expect(await run()).toEqual(initial)
  })
})
