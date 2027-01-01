import { HomeOutlined } from '@antdv-next/icons'
import { describe, expect, it, vi } from 'vitest'
import { h, nextTick, ref } from 'vue'
import Breadcrumb from '..'
import rtlTest from '/@tests/shared/rtlTest'
import { mount } from '/@tests/utils'

describe('breadcrumb', () => {
  rtlTest(() => h(Breadcrumb, { items: [{ title: 'Home' }, { title: 'Current' }] }))

  it('should render basic items', () => {
    const wrapper = mount(Breadcrumb, {
      props: {
        items: [
          { title: 'Home' },
          { title: 'Application' },
          { title: 'Current' },
        ],
      },
    })
    expect(wrapper.find('.ant-breadcrumb').exists()).toBe(true)
    expect(wrapper.findAll('.ant-breadcrumb-link').length).toBe(3)
  })

  it('should render separator', () => {
    const wrapper = mount(Breadcrumb, {
      props: {
        items: [
          { title: 'Home' },
          { title: 'Current' },
        ],
      },
    })
    expect(wrapper.find('.ant-breadcrumb-separator').exists()).toBe(true)
    expect(wrapper.find('.ant-breadcrumb-separator').text()).toBe('/')
    expect(wrapper.find('.ant-breadcrumb-separator').attributes('aria-hidden')).toBe('true')
  })

  it('should render custom separator', () => {
    const wrapper = mount(Breadcrumb, {
      props: {
        separator: '>',
        items: [
          { title: 'Home' },
          { title: 'Current' },
        ],
      },
    })
    expect(wrapper.find('.ant-breadcrumb-separator').text()).toBe('>')
  })

  it('should render numeric zero separator', () => {
    const wrapper = mount(Breadcrumb, {
      props: {
        separator: 0,
        items: [{ title: 'foo' }, { title: 'bar' }],
      },
    })

    expect(wrapper.find('.ant-breadcrumb-separator').text()).toBe('0')
  })

  it('should render item with href as link', () => {
    const wrapper = mount(Breadcrumb, {
      props: {
        items: [
          { title: 'Home', href: '/' },
          { title: 'Current' },
        ],
      },
    })
    const link = wrapper.find('a')
    expect(link.exists()).toBe(true)
    expect(link.attributes('href')).toBe('/')
  })

  it('should render item with path', () => {
    const wrapper = mount(Breadcrumb, {
      props: {
        items: [
          { title: 'Home', path: '/home' },
          { title: 'Detail', path: '/detail' },
        ],
      },
    })
    const links = wrapper.findAll('a')
    expect(links.length).toBe(2)
    expect(links[0]!.attributes('href')).toBe('#/home')
    expect(links[1]!.attributes('href')).toBe('#/home/detail')
  })

  it('should support onClick on items', async () => {
    const onClick = vi.fn()
    const wrapper = mount(Breadcrumb, {
      props: {
        items: [
          { title: 'Home', onClick },
          { title: 'Current' },
        ],
      },
    })
    await wrapper.find('.ant-breadcrumb-link').trigger('click')
    expect(onClick).toHaveBeenCalledTimes(1)
  })

  it('should emit clickItem with item and event when item clicked', async () => {
    const onClick = vi.fn()
    const items = [
      { title: 'Home', onClick },
      { title: 'Current' },
    ]
    const wrapper = mount(Breadcrumb, {
      props: { items },
    })
    await wrapper.find('.ant-breadcrumb-link').trigger('click')
    const emitted = wrapper.emitted('clickItem')
    expect(emitted).toHaveLength(1)
    expect((emitted![0] as any[])[0]).toStrictEqual(items[0])
    expect((emitted![0] as any[])[1]).toBeInstanceOf(MouseEvent)
    expect(onClick).toHaveBeenCalledTimes(1)
  })

  it('should support onClick on BreadcrumbItem children', async () => {
    const onClick = vi.fn()
    const wrapper = mount(() => (
      <Breadcrumb>
        <Breadcrumb.Item onClick={onClick}>Home</Breadcrumb.Item>
        <Breadcrumb.Item>Current</Breadcrumb.Item>
      </Breadcrumb>
    ))
    await wrapper.find('li.ant-breadcrumb-item').trigger('click')
    expect(onClick).toHaveBeenCalledTimes(1)
  })

  it('should render with BreadcrumbItem children', () => {
    const wrapper = mount(() => (
      <Breadcrumb>
        <Breadcrumb.Item>Home</Breadcrumb.Item>
        <Breadcrumb.Item>Application</Breadcrumb.Item>
      </Breadcrumb>
    ))
    expect(wrapper.find('.ant-breadcrumb').exists()).toBe(true)
    expect(wrapper.findAll('li.ant-breadcrumb-item')).toHaveLength(2)
    expect(wrapper.find('li.undefined-item').exists()).toBe(false)
  })

  it('should render with custom BreadcrumbSeparator', () => {
    const wrapper = mount(() => (
      <Breadcrumb>
        <Breadcrumb.Item>Home</Breadcrumb.Item>
        <Breadcrumb.Separator>-</Breadcrumb.Separator>
        <Breadcrumb.Item>Current</Breadcrumb.Item>
      </Breadcrumb>
    ))
    expect(wrapper.text()).toContain('-')
  })

  it('should render with icon in title', () => {
    const wrapper = mount(Breadcrumb, {
      props: {
        items: [
          { title: h(HomeOutlined) },
          { title: 'Current' },
        ],
      },
    })
    expect(wrapper.find('.anticon-home').exists()).toBe(true)
  })

  it('should support itemRender', () => {
    const wrapper = mount(Breadcrumb, {
      props: {
        items: [
          { title: 'Home', href: '/' },
          { title: 'Current' },
        ],
        itemRender: ({ title, href }: any) => {
          return href ? h('a', { href, class: 'custom-link' }, title) : h('span', title)
        },
      },
    })
    expect(wrapper.find('.custom-link').exists()).toBe(true)
  })

  it('should support itemRender slot with context object', () => {
    const wrapper = mount(Breadcrumb, {
      props: {
        params: { appId: 'detail' },
        items: [
          { title: 'Home', path: '/home' },
          { title: 'Current', path: '/:appId' },
        ],
      },
      slots: {
        itemRender: ({ route, params, routes, paths }: any) => {
          return h(
            'span',
            {
              class: 'slot-item-render',
              'data-title': route.title,
              'data-app-id': params.appId,
              'data-routes-length': String(routes.length),
              'data-paths': paths.join('/'),
            },
            route.title,
          )
        },
      },
    })

    const items = wrapper.findAll('.slot-item-render')
    expect(items).toHaveLength(2)
    expect(items[0]!.attributes('data-title')).toBe('Home')
    expect(items[0]!.attributes('data-app-id')).toBe('detail')
    expect(items[0]!.attributes('data-routes-length')).toBe('2')
    expect(items[0]!.attributes('data-paths')).toBe('home')
    expect(items[1]!.attributes('data-paths')).toBe('home/detail')
  })

  it('should render item with menu dropdown', () => {
    const wrapper = mount(Breadcrumb, {
      props: {
        items: [
          { title: 'Home' },
          {
            title: 'Application',
            menu: {
              items: [
                { key: '1', label: 'App1' },
                { key: '2', label: 'App2' },
              ],
            },
          },
          { title: 'Current' },
        ],
      },
    })
    expect(wrapper.find('.ant-breadcrumb').exists()).toBe(true)
    expect(wrapper.findAll('.ant-breadcrumb-link').length).toBe(3)
  })

  it.each([
    { item: {}, expectedHref: '/child' },
    { item: { href: '/parent' }, expectedHref: '/parent/child' },
    { item: { path: 'parent' }, expectedHref: '#/parent/child' },
  ])('should render menu path as $expectedHref', async ({ item, expectedHref }) => {
    const wrapper = mount(Breadcrumb, {
      props: {
        items: [
          {
            ...item,
            title: 'Parent',
            menu: { items: [{ path: '/child', title: 'Child' }] },
            dropdownProps: { open: true },
          },
        ],
      },
      attachTo: document.body,
    })
    await nextTick()

    const link = Array.from(document.body.querySelectorAll('a'))
      .find(a => a.textContent === 'Child')
    const href = link?.getAttribute('href')
    wrapper.unmount()

    expect(href).toBe(expectedHref)
  })

  it('menu item label should take priority over title', async () => {
    const wrapper = mount(Breadcrumb, {
      props: {
        items: [
          { title: 'Home' },
          {
            title: 'Application',
            menu: {
              items: [{ key: '1', title: 'ByTitle', label: 'ByLabel' }],
            },
            dropdownProps: { open: true },
          },
        ],
      },
      attachTo: document.body,
    })
    await nextTick()

    const text = document.body.textContent ?? ''
    expect(text).toContain('ByLabel')
    expect(text).not.toContain('ByTitle')

    wrapper.unmount()
  })

  it('should not mutate menu config when using menu render slots', () => {
    const menu = {
      items: [{ key: '1', label: 'App1' }],
    }

    mount(Breadcrumb, {
      props: {
        items: [{ title: 'Application', menu }],
      },
      slots: {
        menuLabelRender: ({ menu: menuItem }: any) => menuItem.label,
        menuExtraRender: ({ menu: menuItem }: any) => menuItem.key,
      },
    })

    expect(menu).toEqual({
      items: [{ key: '1', label: 'App1' }],
    })
  })

  it('should render dropdown icon when using BreadcrumbItem children with menu', () => {
    const wrapper = mount(() => (
      <Breadcrumb>
        <Breadcrumb.Item
          menu={{
            items: [
              { key: '1', label: 'General' },
            ],
          }}
        >
          General
        </Breadcrumb.Item>
        <Breadcrumb.Item>Button</Breadcrumb.Item>
      </Breadcrumb>
    ))

    expect(wrapper.find('.ant-breadcrumb-overlay-link').exists()).toBe(true)
    expect(wrapper.find('.anticon-down').exists()).toBe(true)
  })

  it('should support data attributes', () => {
    const wrapper = mount(() => (
      <Breadcrumb data-test="breadcrumb-test" items={[{ title: 'Home' }]} />
    ))
    expect(wrapper.find('[data-test="breadcrumb-test"]').exists()).toBe(true)
  })

  it('should match snapshot', () => {
    const wrapper = mount(() => (
      <Breadcrumb
        items={[
          { title: 'Home', href: '/' },
          { title: 'Application', href: '/app' },
          { title: 'Current' },
        ]}
      />
    ))
    expect(wrapper.html()).toMatchSnapshot()
  })

  it('should match separator snapshot', () => {
    const wrapper = mount(() => (
      <Breadcrumb
        separator=">"
        items={[
          { title: 'Home' },
          { title: 'Current' },
        ]}
      />
    ))
    expect(wrapper.html()).toMatchSnapshot()
  })

  // ========================= Ref =========================
  it('should support nativeElement ref', async () => {
    const breadcrumbRef = ref<any>()
    const wrapper = mount(() => (
      <Breadcrumb ref={breadcrumbRef} items={[{ title: 'Home' }]} />
    ))
    await nextTick()
    expect(breadcrumbRef.value?.nativeElement).toBeInstanceOf(HTMLElement)
    expect(breadcrumbRef.value.nativeElement).toBe(wrapper.find('.ant-breadcrumb').element)
  })

  // https://github.com/ant-design/ant-design/pull/60500
  it('should apply `style` to the item link', () => {
    const wrapper = mount(() => (
      <>
        <Breadcrumb
          items={[
            { title: 'Text', style: { color: 'rgb(255, 0, 0)' } },
            { title: 'Link', href: '/link', style: { color: 'rgb(0, 255, 0)' } },
          ]}
        />
        <Breadcrumb>
          <Breadcrumb.Item style={{ color: 'rgb(0, 0, 255)' }}>Child</Breadcrumb.Item>
        </Breadcrumb>
      </>
    ))
    const links = wrapper.findAll<HTMLElement>('.ant-breadcrumb-link')
    expect(links.map(link => [link.text(), link.element.style.color])).toEqual([
      ['Text', 'rgb(255, 0, 0)'],
      ['Link', 'rgb(0, 255, 0)'],
      ['Child', 'rgb(0, 0, 255)'],
    ])
  })
})
