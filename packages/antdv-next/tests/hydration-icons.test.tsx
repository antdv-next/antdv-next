import { SmileOutlined } from '@antdv-next/icons'
import { afterEach, describe, expect, it } from 'vitest'
import { createSSRApp, defineComponent, nextTick, ref, shallowRef } from 'vue'
import { renderToString } from 'vue/server-renderer'
import {
  Breadcrumb,
  Button,
  Cascader,
  CascaderPanel,
  DatePicker,
  DirectoryTree,
  Divider,
  Dropdown,
  FloatButton,
  FloatButtonGroup,
  Image,
  ImagePreviewGroup,
  InputNumber,
  Menu,
  Modal,
  Pagination,
  Popconfirm,
  Popover,
  Select,
  Space,
  Splitter,
  SplitterPanel,
  Timeline,
  Tooltip,
  Transfer,
  Tree,
  TreeSelect,
  TypographyParagraph,
  Upload,
} from '../src'
import { sleep, triggerResize } from '/@tests/utils'

interface HydrationCase {
  name: string
  /** Returns the render function, called once per app. */
  setup: () => () => any
  /** Use the component and return what is checked. */
  act: () => Promise<any>
  expected: any
}

const $ = (selector: string) => document.querySelector<HTMLElement>(selector)!
const $$ = (selector: string) => [...document.querySelectorAll<HTMLElement>(selector)]
const icons = (selector: string) => $$(selector).map(node => node.querySelectorAll('svg').length)

async function flush() {
  await sleep(50)
  await nextTick()
}

async function click(target: string | HTMLElement) {
  const node = typeof target === 'string' ? $(target) : target
  for (const type of ['mousedown', 'mouseup', 'click']) {
    node.dispatchEvent(new MouseEvent(type, { bubbles: true, cancelable: true }))
  }
  await flush()
}

const options = [1, 2, 3].map(i => ({ value: i, label: `L${i}` }))
const treeData = [1, 2, 3].map(i => ({ key: i, value: i, title: `T${i}`, children: [{ key: i * 10, value: i * 10, title: 'c' }] }))
const cascaderOptions = [1, 2, 3].map(i => ({ value: i, label: `P${i}`, children: [{ value: i * 10, label: 'c' }] }))

const cases: HydrationCase[] = [
  {
    name: 'Select multiple: remove and check icons',
    setup: () => {
      const value = ref<number[]>([])
      return () => (
        <Select mode="multiple" open value={value.value} onUpdate:value={(v: any) => value.value = v} options={options} />
      )
    },
    act: async () => {
      for (const i of [0, 1, 2]) {
        await click($$('.ant-select-item-option')[i]!)
      }
      return [icons('.ant-select-selection-item-remove'), icons('.ant-select-item-option')]
    },
    expected: [[1, 1, 1], [1, 1, 1]],
  },
  {
    name: 'Select multiple: custom icon vnodes',
    setup: () => {
      const value = ref<number[]>([])
      const open = ref(true)
      return () => (
        <Select
          mode="multiple"
          open={open.value}
          removeIcon={<SmileOutlined />}
          menuItemSelectedIcon={<SmileOutlined />}
          value={value.value}
          onUpdate:value={(v: any) => value.value = v}
          options={options}
        />
      )
    },
    act: async () => {
      for (const i of [0, 1, 2]) {
        await click($$('.ant-select-item-option')[i]!)
      }
      return [icons('.ant-select-selection-item-remove'), icons('.ant-select-item-option')]
    },
    expected: [[1, 1, 1], [1, 1, 1]],
  },
  {
    name: 'Select: clear icon comes back',
    setup: () => () => <Select open defaultValue={1} allowClear options={options} />,
    act: async () => {
      const result = [icons('.ant-select-clear')]
      await click('.ant-select-clear')
      result.push(icons('.ant-select-clear'))
      await click('.ant-select-item-option')
      result.push(icons('.ant-select-clear'))
      return result
    },
    expected: [[1], [], [1]],
  },
  {
    name: 'TreeSelect multiple: remove icons',
    setup: () => {
      const value = ref<number[]>([])
      return () => (
        <TreeSelect multiple open value={value.value} onUpdate:value={(v: any) => value.value = v} treeData={treeData} />
      )
    },
    act: async () => {
      for (const i of [0, 1, 2]) {
        await click($$('.ant-select-tree-node-content-wrapper')[i]!)
      }
      return [icons('.ant-select-selection-item-remove'), icons('.ant-select-tree-switcher')]
    },
    expected: [[1, 1, 1], [1, 1, 1]],
  },
  {
    name: 'DatePicker multiple: remove icons',
    setup: () => {
      const value = shallowRef<any>(['2024-01-01'])
      return () => (
        <div onClick={() => value.value = ['2024-01-01', '2024-01-02', '2024-01-03']} class="more">
          <DatePicker multiple valueFormat="YYYY-MM-DD" value={value.value} />
        </div>
      )
    },
    act: async () => {
      await click('.more')
      return icons('.ant-picker-selection-item-remove')
    },
    expected: [1, 1, 1],
  },
  {
    name: 'Cascader: expand icons',
    setup: () => {
      const open = ref(false)
      return () => (
        <div class="toggle" onClick={() => open.value = !open.value}>
          <Cascader open={open.value} options={cascaderOptions} />
        </div>
      )
    },
    act: async () => {
      await click('.toggle')
      return icons('.ant-cascader-menu-item')
    },
    expected: [1, 1, 1],
  },
  {
    name: 'CascaderPanel: expand icons of a later column',
    setup: () => () => (
      <CascaderPanel options={[{ value: 0, label: 'root', children: cascaderOptions }]} expandIcon={<SmileOutlined />} />
    ),
    act: async () => {
      await click('.ant-cascader-menu-item')
      return icons('.ant-cascader-menu-item')
    },
    expected: [1, 1, 1, 1],
  },
  {
    name: 'Dropdown: submenu arrows',
    setup: () => () => (
      <Dropdown trigger={['click']} menu={{ items: options.map(o => ({ key: o.value, label: o.label, children: [{ key: `${o.value}c`, label: 'c' }] })) }}>
        <Button>open</Button>
      </Dropdown>
    ),
    act: async () => {
      await click('button')
      return icons('.ant-dropdown-menu-submenu-title')
    },
    expected: [1, 1, 1],
  },
  {
    name: 'Menu: custom expand icon',
    setup: () => {
      const show = ref(false)
      return () => (
        <div>
          <button type="button" onClick={() => show.value = !show.value} />
          {show.value && (
            <Menu
              mode="inline"
              expandIcon={<SmileOutlined />}
              items={options.map(o => ({ key: o.value, label: o.label, children: [{ key: `${o.value}c`, label: 'c' }] }))}
            />
          )}
        </div>
      )
    },
    act: async () => {
      await click('button')
      return icons('.ant-menu-submenu-title')
    },
    expected: [1, 1, 1],
  },
  {
    name: 'Image: preview opened three times',
    setup: () => () => <div>{[1, 2].map(i => <Image key={i} width={200} src={`/${i}.png`} />)}</div>,
    act: async () => {
      const result: any[] = []
      for (const i of [0, 1, 0]) {
        await click($$('.ant-image')[i]!)
        result.push(icons('.ant-image-preview'))
        await click('.ant-image-preview-close')
        await sleep(300)
      }
      return result
    },
    expected: [[7], [7], [7]],
  },
  {
    name: 'Image: custom close icon',
    setup: () => {
      const preview = { closeIcon: <SmileOutlined class="custom" /> }
      return () => <Image width={200} src="/1.png" preview={preview} />
    },
    act: async () => {
      const result: any[] = []
      for (let i = 0; i < 2; i += 1) {
        await click('.ant-image')
        result.push($$('.ant-image-preview-close .custom svg').length)
        await click('.ant-image-preview-close')
        await sleep(300)
      }
      return result
    },
    expected: [1, 1],
  },
  {
    name: 'ImagePreviewGroup: preview opened twice',
    setup: () => () => (
      <ImagePreviewGroup>
        {[1, 2].map(i => <Image key={i} width={200} src={`/${i}.png`} />)}
      </ImagePreviewGroup>
    ),
    act: async () => {
      const result: any[] = []
      for (const i of [0, 1]) {
        await click($$('.ant-image')[i]!)
        result.push(icons('.ant-image-preview'))
        await click('.ant-image-preview-close')
        await sleep(300)
      }
      return result
    },
    expected: [[9], [9]],
  },
  {
    name: 'FloatButtonGroup: toggled',
    setup: () => () => (
      <FloatButtonGroup trigger="click">
        <FloatButton />
        <FloatButton />
      </FloatButtonGroup>
    ),
    act: async () => {
      const result: any[] = []
      for (let i = 0; i < 4; i += 1) {
        await click('.ant-float-btn-group-trigger')
        await sleep(300)
        result.push([...icons('.ant-float-btn-group-trigger'), $$('.ant-float-btn-group-list').length])
      }
      return result
    },
    expected: [[1, 1], [1, 0], [1, 1], [1, 0]],
  },
  {
    name: 'Tree: draggable and custom switcher icons',
    setup: () => () => (
      <Tree blockNode draggable={{ icon: <SmileOutlined /> }} switcherIcon={<SmileOutlined />} icon={<SmileOutlined />} showIcon treeData={treeData} />
    ),
    act: async () => {
      await click($$('.ant-tree-switcher_close')[1]!)
      return [icons('.ant-tree-draggable-icon'), icons('.ant-tree-switcher'), icons('.ant-tree-iconEle')]
    },
    expected: [[1, 1, 1, 1], [1, 1, 0, 1], [1, 1, 1, 1]],
  },
  {
    name: 'DirectoryTree: draggable icons',
    setup: () => () => <DirectoryTree draggable treeData={treeData} />,
    act: async () => {
      await click($$('.ant-tree-switcher_close')[1]!)
      return [icons('.ant-tree-draggable-icon'), icons('.ant-tree-iconEle')]
    },
    expected: [[1, 1, 1, 1], [1, 1, 1, 1]],
  },
  {
    name: 'Tree: custom loading icons',
    setup: () => {
      const treeData = [1, 2].map(i => ({ key: i, title: `T${i}` }))
      return () => (
        <Tree treeData={treeData} defaultExpandedKeys={[1, 2]} loadData={() => new Promise<void>(() => {})} switcherLoadingIcon={<SmileOutlined />} />
      )
    },
    act: async () => $$('.ant-tree-switcher').map(node => node.querySelectorAll('.anticon-smile svg').length),
    expected: [1, 1],
  },
  {
    name: 'Modal: close icon after it was destroyed',
    setup: () => {
      const open = ref(false)
      return () => (
        <div>
          <button type="button" class="toggle" onClick={() => open.value = !open.value} />
          <Modal open={open.value} destroyOnHidden>content</Modal>
        </div>
      )
    },
    act: async () => {
      const result: any[] = []
      for (let i = 0; i < 3; i += 1) {
        await click('.toggle')
        await sleep(300)
        result.push(icons('.ant-modal-close'))
      }
      return result
    },
    expected: [[1], [], [1]],
  },
  {
    name: 'Breadcrumb: dropdown icons and separators',
    setup: () => {
      const show = ref(false)
      return () => (
        <div>
          <button type="button" onClick={() => show.value = !show.value} />
          {show.value && (
            <Breadcrumb separator={<SmileOutlined />} items={options.map(o => ({ title: o.label, menu: { items: [{ key: 1, label: 'a' }] } }))} />
          )}
        </div>
      )
    },
    act: async () => {
      await click('button')
      return [icons('.ant-dropdown-trigger'), icons('.ant-breadcrumb-separator')]
    },
    expected: [[1, 1, 1], [1, 1]],
  },
  {
    name: 'Transfer: both empty lists',
    setup: () => {
      const show = ref(false)
      return () => (
        <div>
          <button type="button" class="toggle" onClick={() => show.value = !show.value} />
          {show.value && <Transfer dataSource={[]} />}
        </div>
      )
    },
    act: async () => {
      await click('.toggle')
      return $$('.ant-transfer-list-body-not-found').map(node => node.children.length)
    },
    expected: [1, 1],
  },
  {
    name: 'Typography: custom copy icons',
    setup: () => () => (
      <TypographyParagraph copyable={{ text: 'a', icon: [<SmileOutlined key="a" />, <SmileOutlined key="b" spin />] }}>a</TypographyParagraph>
    ),
    act: async () => {
      const result: any[] = []
      for (let i = 0; i < 2; i += 1) {
        await click('.ant-typography-copy')
        result.push(icons('.ant-typography-copy'))
        await sleep(3100)
        result.push(icons('.ant-typography-copy'))
      }
      return result
    },
    expected: [[1], [1], [1], [1]],
  },
  {
    name: 'Typography: custom edit icon after editing',
    setup: () => {
      const editable = { icon: <SmileOutlined /> }
      return () => <TypographyParagraph editable={editable}>a</TypographyParagraph>
    },
    act: async () => {
      await click('.ant-typography-edit')
      $('textarea').dispatchEvent(new FocusEvent('blur'))
      await flush()
      return icons('.ant-typography-edit')
    },
    expected: [1],
  },
  {
    name: 'Menu: label components in the tooltip of a collapsed menu',
    setup: () => {
      const items = [{ key: 'a', icon: <SmileOutlined />, label: <SmileOutlined /> }]
      return () => <Menu mode="inline" inlineCollapsed tooltip={{ open: true }} items={items} />
    },
    act: async () => [icons('.ant-menu-item'), icons('.ant-tooltip-container')],
    expected: [[2], [1]],
  },
  {
    name: 'InputNumber: controls after an addon was added',
    setup: () => {
      const addon = ref(false)
      return () => (
        <div>
          <button type="button" onClick={() => addon.value = !addon.value} />
          <InputNumber addonBefore={addon.value ? '+' : undefined} />
        </div>
      )
    },
    act: async () => {
      await click('button')
      return icons('.ant-input-number-actions')
    },
    expected: [2],
  },
  {
    name: 'Pagination: jump icons',
    setup: () => () => <Pagination total={500} />,
    act: async () => {
      const result: any[] = []
      for (const selector of ['.ant-pagination-item-50 a', '.ant-pagination-item-1 a', '.ant-pagination-jump-next a']) {
        await click(selector)
        result.push([icons('.ant-pagination-jump-prev'), icons('.ant-pagination-jump-next')])
      }
      return result
    },
    // Both the arrow and the ellipsis
    expected: [[[2], []], [[], [2]], [[2], [2]]],
  },
  {
    name: 'Pagination: custom jump icons',
    setup: () => () => <Pagination total={500} jumpPrevIcon={<SmileOutlined />} jumpNextIcon={<SmileOutlined />} />,
    act: async () => {
      const result: any[] = []
      for (const selector of ['.ant-pagination-item-50 a', '.ant-pagination-item-1 a']) {
        await click(selector)
        result.push([icons('.ant-pagination-jump-prev'), icons('.ant-pagination-jump-next')])
      }
      return result
    },
    expected: [[[1], []], [[], [1]]],
  },
  {
    name: 'Timeline: icon of an item that moves',
    setup: () => {
      const items = [{ content: 'a', icon: <SmileOutlined /> }, { content: 'b' }]
      const reverse = ref(false)
      return () => (
        <div>
          <button type="button" onClick={() => reverse.value = !reverse.value} />
          <Timeline pending="Recording..." reverse={reverse.value} items={items} />
        </div>
      )
    },
    act: async () => {
      const result = [icons('.ant-timeline-item')]
      await click('button')
      result.push(icons('.ant-timeline-item'))
      await click('button')
      result.push(icons('.ant-timeline-item'))
      return result
    },
    expected: [[1, 0, 1], [1, 0, 1], [1, 0, 1]],
  },
  {
    name: 'Upload: custom preview icons',
    setup: () => {
      const fileList: any[] = options.map(o => ({ uid: `${o.value}`, name: o.label, status: 'done', url: '/a.png' }))
      const show = ref(false)
      return () => (
        <div>
          <button type="button" class="toggle" onClick={() => show.value = !show.value} />
          {show.value && (
            <Upload listType="picture-card" fileList={fileList} showUploadList={{ showRemoveIcon: false, previewIcon: <SmileOutlined /> } as any} />
          )}
        </div>
      )
    },
    act: async () => {
      await click('.toggle')
      return icons('.ant-upload-list-item-actions')
    },
    expected: [1, 1, 1],
  },
  {
    name: 'Splitter: custom icons on every bar',
    setup: () => {
      const show = ref(false)
      return () => (
        <div>
          <button type="button" onClick={() => show.value = !show.value} />
          {show.value && (
            <Splitter collapsibleIcon={{ start: <SmileOutlined />, end: <SmileOutlined /> } as any} draggerIcon={<SmileOutlined />}>
              {[1, 2, 3].map(i => <SplitterPanel key={i} defaultSize="33%" collapsible />)}
            </Splitter>
          )}
        </div>
      )
    },
    act: async () => {
      await click('button')
      const splitter = $('.ant-splitter')
      Object.defineProperty(splitter, 'offsetWidth', { value: 300 })
      triggerResize(splitter)
      await flush()
      return icons('.ant-splitter-bar')
    },
    expected: [3, 3],
  },
  {
    name: 'Space: separator vnode between later items',
    setup: () => {
      const count = ref(2)
      const separator = <Divider orientation="vertical" />
      return () => (
        <div>
          <button type="button" onClick={() => count.value = 5} />
          <Space separator={separator}>
            {Array.from({ length: count.value }, (_, i) => <i key={i} />)}
          </Space>
        </div>
      )
    },
    act: async () => {
      await click('button')
      return $$('.ant-space-item-separator').map(node => node.querySelectorAll('.ant-divider').length)
    },
    expected: [1, 1, 1, 1],
  },
  ...([
    ['Tooltip', Tooltip, () => ({ title: <SmileOutlined /> }), 1],
    ['Popover', Popover, () => ({ title: <SmileOutlined />, content: <b><SmileOutlined /></b> }), 2],
    ['Popover', Popover, () => ({ content: <Button icon={<SmileOutlined />} /> }), 1],
    ['Popconfirm', Popconfirm, () => ({
      title: <SmileOutlined />,
      description: <SmileOutlined />,
      icon: <SmileOutlined />,
      okText: <SmileOutlined />,
      cancelText: <SmileOutlined />,
    }), 5],
  ] as const).map(([name, Component, getProps, count]): HydrationCase => ({
    name: `${name}: ${count} content icon(s) on every opening`,
    setup: () => {
      const props = getProps()
      const open = ref(false)
      return () => {
        const Popup = Component as any
        return (
          <div>
            <button type="button" class="toggle" onClick={() => open.value = !open.value} />
            <Popup {...props} open={open.value} destroyOnHidden><i /></Popup>
          </div>
        )
      }
    },
    act: async () => {
      const result: any[] = []
      for (let i = 0; i < 4; i += 1) {
        await click('.toggle')
        await sleep(300)
        result.push(icons(`.ant-${name.toLowerCase()}`))
      }
      return result
    },
    expected: [[count], [], [count], []],
  })),
]

// Vue adopts the DOM of a component vnode that was mounted before if the app was created by
// `createSSRApp`, so without a fresh vnode for each use a shared icon shows up once only.
// Vue keeps one renderer for all apps, so this needs no comparison with a client-only app here.
describe('icons in a hydrated app', () => {
  afterEach(() => {
    document.body.innerHTML = ''
  })

  it.each(cases)('$name', async ({ setup, act, expected }) => {
    const App = defineComponent({ setup })
    const container = document.createElement('div')
    document.body.appendChild(container)
    container.innerHTML = await renderToString(createSSRApp(App))

    const app = createSSRApp(App)
    app.mount(container)
    await flush()
    expect(await act()).toEqual(expected)
    app.unmount()
  }, 20000)
})
