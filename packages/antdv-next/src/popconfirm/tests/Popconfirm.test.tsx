import type { PopconfirmEmits, PopconfirmRef } from '..'
import { describe, expect, expectTypeOf, it, vi } from 'vitest'
import { h, nextTick, ref } from 'vue'
import Popconfirm from '..'
import ConfigProvider from '../../config-provider'
import { mount } from '/@tests/utils'

describe('popconfirm', () => {
  // ========================= Basic =========================
  it('renders trigger element', () => {
    const wrapper = mount(Popconfirm, {
      props: { title: 'Are you sure?' },
      slots: {
        default: () => <button>Delete</button>,
      },
    })
    expect(wrapper.find('button').text()).toBe('Delete')
  })

  it('opens on click by default', async () => {
    const wrapper = mount(Popconfirm, {
      props: { title: 'Sure?' },
      slots: {
        default: () => <button>Click</button>,
      },
      attachTo: document.body,
    })
    await wrapper.find('button').trigger('click')
    await nextTick()
    await nextTick()
    const popup = document.querySelector('.ant-popconfirm')
    expect(popup).toBeTruthy()
    wrapper.unmount()
  })

  it('shows title in popup', async () => {
    const wrapper = mount(Popconfirm, {
      props: { title: 'Delete this item?' },
      slots: {
        default: () => <button>Del</button>,
      },
      attachTo: document.body,
    })
    await wrapper.find('button').trigger('click')
    await nextTick()
    await nextTick()
    const title = document.querySelector('.ant-popconfirm-title')
    expect(title?.textContent).toBe('Delete this item?')
    wrapper.unmount()
  })

  it('shows description in popup', async () => {
    const wrapper = mount(Popconfirm, {
      props: { title: 'Sure?', description: 'This action cannot be undone.' },
      slots: {
        default: () => <button>Del</button>,
      },
      attachTo: document.body,
    })
    await wrapper.find('button').trigger('click')
    await nextTick()
    await nextTick()
    const desc = document.querySelector('.ant-popconfirm-description')
    expect(desc?.textContent).toBe('This action cannot be undone.')
    wrapper.unmount()
  })

  it('should render title when it is the number 0', async () => {
    const wrapper = mount(Popconfirm, {
      props: { title: 0, open: true },
      slots: {
        default: () => <span>show me your code</span>,
      },
      attachTo: document.body,
    })
    await nextTick()
    await nextTick()
    const titleNode = document.querySelector('.ant-popconfirm-title')
    expect(titleNode).not.toBe(null)
    expect(titleNode?.textContent).toContain('0')
    wrapper.unmount()
  })

  it('should render icon when it is the number 0', async () => {
    const wrapper = mount(Popconfirm, {
      props: { title: 'code', icon: 0, open: true },
      slots: {
        default: () => <span>show me your code</span>,
      },
      attachTo: document.body,
    })
    await nextTick()
    await nextTick()
    const iconNode = document.querySelector('.ant-popconfirm-message-icon')
    expect(iconNode).not.toBe(null)
    expect(iconNode?.textContent).toContain('0')
    wrapper.unmount()
  })

  it('ConfigProvider tooltip config should not leak into Popconfirm', async () => {
    const wrapper = mount(ConfigProvider, {
      props: {
        tooltip: {
          class: 'custom-tooltip-root',
          styles: {
            arrow: { background: 'red' },
          },
        },
      },
      slots: {
        default: () => (
          <Popconfirm title="Are you sure?" open>
            <span>Delete</span>
          </Popconfirm>
        ),
      },
      attachTo: document.body,
    })

    await nextTick()
    await nextTick()

    const popconfirm = document.querySelector<HTMLElement>('.ant-popconfirm')
    expect(popconfirm).not.toHaveClass('custom-tooltip-root')

    const arrow = document.querySelector<HTMLElement>('.ant-popconfirm-arrow')
    if (arrow) {
      expect(arrow).not.toHaveStyle({ background: 'red' })
    }
    wrapper.unmount()
    document.body.innerHTML = ''
  })

  // ========================= Buttons =========================
  it('renders OK and Cancel buttons', async () => {
    const wrapper = mount(Popconfirm, {
      props: { title: 'Sure?' },
      slots: {
        default: () => <button>Del</button>,
      },
      attachTo: document.body,
    })
    await wrapper.find('button').trigger('click')
    await nextTick()
    await nextTick()
    const buttons = document.querySelectorAll('.ant-popconfirm-buttons .ant-btn')
    expect(buttons.length).toBe(2)
    wrapper.unmount()
  })

  it('supports custom okText and cancelText', async () => {
    const wrapper = mount(Popconfirm, {
      props: { title: 'Sure?', okText: 'Yes', cancelText: 'No' },
      slots: {
        default: () => <button>Del</button>,
      },
      attachTo: document.body,
    })
    await wrapper.find('button').trigger('click')
    await nextTick()
    await nextTick()
    const buttons = document.querySelectorAll('.ant-popconfirm-buttons .ant-btn')
    expect(buttons[0]?.textContent).toBe('No')
    expect(buttons[1]?.textContent).toBe('Yes')
    wrapper.unmount()
  })

  // https://github.com/ant-design/ant-design/blob/master/components/popconfirm/__tests__/index.test.tsx
  it('okText & cancelText could be empty', async () => {
    const wrapper = mount(Popconfirm, {
      props: { title: '', okText: '', cancelText: '', open: true },
      slots: {
        default: () => <span />,
      },
      attachTo: document.body,
    })
    await nextTick()
    await nextTick()
    const buttons = document.querySelectorAll('.ant-popconfirm-buttons .ant-btn')
    expect(buttons[0]?.textContent).toBe('Cancel')
    expect(buttons[1]?.textContent).toBe('OK')
    wrapper.unmount()
  })

  it('hides cancel button when showCancel is false', async () => {
    const wrapper = mount(Popconfirm, {
      props: { title: 'Sure?', showCancel: false },
      slots: {
        default: () => <button>Del</button>,
      },
      attachTo: document.body,
    })
    await wrapper.find('button').trigger('click')
    await nextTick()
    await nextTick()
    const buttons = document.querySelectorAll('.ant-popconfirm-buttons .ant-btn')
    // Only the OK button
    expect(buttons.length).toBe(1)
    wrapper.unmount()
  })

  // ========================= Events =========================
  it('emits confirm on OK click', async () => {
    const onConfirm = vi.fn()
    const wrapper = mount(Popconfirm, {
      props: { title: 'Sure?', onConfirm },
      slots: {
        default: () => <button>Del</button>,
      },
      attachTo: document.body,
    })
    await wrapper.find('button').trigger('click')
    await nextTick()
    await nextTick()
    const buttons = document.querySelectorAll('.ant-popconfirm-buttons .ant-btn')
    const okButton = buttons[buttons.length - 1] as HTMLElement
    okButton.click()
    await nextTick()
    expect(onConfirm).toHaveBeenCalled()
    wrapper.unmount()
  })

  // https://github.com/ant-design/ant-design/pull/59294
  it('should trigger both onConfirm and okButtonProps.onClick', async () => {
    const onConfirm = vi.fn()
    const onClick = vi.fn()
    const onOpenChange = vi.fn()
    const wrapper = mount(Popconfirm, {
      props: { title: 'Sure?', okButtonProps: { onClick } as any },
      attrs: { onConfirm, onOpenChange },
      slots: {
        default: () => <button>Del</button>,
      },
      attachTo: document.body,
    })
    await wrapper.find('button').trigger('click')
    await nextTick()
    await nextTick()
    const okButtons = document.querySelectorAll<HTMLElement>('.ant-popconfirm-buttons .ant-btn-primary')
    okButtons[okButtons.length - 1]!.click()
    await nextTick()
    expect(onConfirm).toHaveBeenCalledTimes(1)
    expect(onClick).toHaveBeenCalledTimes(1)
    expect(onOpenChange.mock.lastCall?.[0]).toBe(false)
    wrapper.unmount()
    document.body.innerHTML = ''
  })

  it('should trigger both onCancel and cancelButtonProps.onClick', async () => {
    const onCancel = vi.fn()
    const onClick = vi.fn()
    const onOpenChange = vi.fn()
    const wrapper = mount(Popconfirm, {
      props: { title: 'Sure?', cancelButtonProps: { onClick } as any },
      attrs: { onCancel, onOpenChange },
      slots: {
        default: () => <button>Del</button>,
      },
      attachTo: document.body,
    })
    await wrapper.find('button').trigger('click')
    await nextTick()
    await nextTick()
    const cancelButtons = document.querySelectorAll<HTMLElement>('.ant-popconfirm-buttons .ant-btn:not(.ant-btn-primary)')
    cancelButtons[cancelButtons.length - 1]!.click()
    await nextTick()
    expect(onCancel).toHaveBeenCalledTimes(1)
    expect(onClick).toHaveBeenCalledTimes(1)
    expect(onOpenChange.mock.lastCall?.[0]).toBe(false)
    wrapper.unmount()
    document.body.innerHTML = ''
  })

  it('emits cancel on Cancel click', async () => {
    const onCancel = vi.fn()
    const wrapper = mount(Popconfirm, {
      props: { title: 'Sure?' },
      attrs: { onCancel },
      slots: {
        default: () => <button>Del</button>,
      },
      attachTo: document.body,
    })
    await wrapper.find('button').trigger('click')
    await nextTick()
    await nextTick()
    const buttons = document.querySelectorAll('.ant-popconfirm-buttons .ant-btn')
    const cancelButton = buttons[0] as HTMLElement
    cancelButton.click()
    await nextTick()
    expect(onCancel).toHaveBeenCalled()
    wrapper.unmount()
  })

  // https://github.com/ant-design/ant-design/pull/59440
  it('should trigger popupClick once per click on the whole popup container', async () => {
    const onPopupClick = vi.fn()
    const wrapper = mount(Popconfirm, {
      props: { title: <div class="bamboo" /> },
      attrs: { onPopupClick },
      slots: {
        default: () => <button>Del</button>,
      },
      attachTo: document.body,
    })
    await wrapper.find('button').trigger('click')
    await nextTick()
    await nextTick()
    document.querySelector<HTMLElement>('.bamboo')!.click()
    expect(onPopupClick).toHaveBeenCalledTimes(1)
    document.querySelector<HTMLElement>('.ant-popover-container')!.click()
    expect(onPopupClick).toHaveBeenCalledTimes(2)
    document.querySelector<HTMLElement>('.ant-popover-arrow')!.click()
    expect(onPopupClick).toHaveBeenCalledTimes(3)
    wrapper.unmount()
    document.body.innerHTML = ''
  })

  it('should trigger popupClick in PurePanel', () => {
    const onPopupClick = vi.fn()
    const PurePanel = (Popconfirm as any)._InternalPanelDoNotUseOrYouWillBeFired
    const wrapper = mount(PurePanel, {
      props: { title: 'test', onPopupClick },
      attachTo: document.body,
    })
    document.querySelector<HTMLElement>('.ant-popconfirm-title')!.click()
    expect(onPopupClick).toHaveBeenCalledTimes(1)
    wrapper.unmount()
    document.body.innerHTML = ''
  })

  // ========================= Disabled =========================
  it('does not open when disabled', async () => {
    const wrapper = mount(Popconfirm, {
      props: { title: 'Sure?', disabled: true },
      slots: {
        default: () => <button>Del</button>,
      },
      attachTo: document.body,
    })
    await wrapper.find('button').trigger('click')
    await nextTick()
    await nextTick()
    const popup = document.querySelector('.ant-popconfirm')
    // Should not be visible
    expect(popup?.classList.contains('ant-zoom-big-appear-active') ?? false).toBe(false)
    wrapper.unmount()
  })

  // ========================= Controlled =========================
  it('supports controlled open', async () => {
    const open = ref(false)
    const wrapper = mount({
      render() {
        return (
          <Popconfirm title="Sure?" open={open.value}>
            <button>Del</button>
          </Popconfirm>
        )
      },
    }, { attachTo: document.body })

    let popup = document.querySelector('.ant-popconfirm')
    // Initially not visible (open=false)
    expect(popup?.classList.contains('ant-zoom-big-appear-active') ?? false).toBe(false)

    open.value = true
    await nextTick()
    await nextTick()
    popup = document.querySelector('.ant-popconfirm')
    expect(popup).toBeTruthy()
    wrapper.unmount()
  })

  // ========================= Icon =========================
  it('shows default icon', async () => {
    const wrapper = mount(Popconfirm, {
      props: { title: 'Sure?' },
      slots: {
        default: () => <button>Del</button>,
      },
      attachTo: document.body,
    })
    await wrapper.find('button').trigger('click')
    await nextTick()
    await nextTick()
    const icon = document.querySelector('.ant-popconfirm-message-icon .anticon')
    expect(icon).toBeTruthy()
    wrapper.unmount()
  })

  it('supports custom icon via prop', async () => {
    const wrapper = mount(Popconfirm, {
      props: { title: 'Sure?', icon: <span class="custom-icon">!</span> },
      slots: {
        default: () => <button>Del</button>,
      },
      attachTo: document.body,
    })
    await wrapper.find('button').trigger('click')
    await nextTick()
    await nextTick()
    const icon = document.querySelector('.ant-popconfirm-message-icon .custom-icon')
    expect(icon).toBeTruthy()
    wrapper.unmount()
  })

  // ========================= Slots =========================
  it('supports title slot', async () => {
    const wrapper = mount(Popconfirm, {
      props: {},
      slots: {
        default: () => <button>Del</button>,
        title: () => <span class="slot-title">Slot Title</span>,
      },
      attachTo: document.body,
    })
    await wrapper.find('button').trigger('click')
    await nextTick()
    await nextTick()
    const title = document.querySelector('.ant-popconfirm-title .slot-title')
    expect(title?.textContent).toBe('Slot Title')
    wrapper.unmount()
  })

  it('supports description slot', async () => {
    const wrapper = mount(Popconfirm, {
      props: { title: 'Sure?' },
      slots: {
        default: () => <button>Del</button>,
        description: () => <span class="slot-desc">Slot Description</span>,
      },
      attachTo: document.body,
    })
    await wrapper.find('button').trigger('click')
    await nextTick()
    await nextTick()
    const desc = document.querySelector('.ant-popconfirm-description .slot-desc')
    expect(desc?.textContent).toBe('Slot Description')
    wrapper.unmount()
  })

  // ========================= okButtonProps / cancelButtonProps =========================
  it('supports okButtonProps', async () => {
    const wrapper = mount(Popconfirm, {
      props: {
        title: 'Sure?',
        okButtonProps: { danger: true },
      },
      slots: {
        default: () => <button>Del</button>,
      },
      attachTo: document.body,
    })
    await wrapper.find('button').trigger('click')
    await nextTick()
    await nextTick()
    const buttons = document.querySelectorAll('.ant-popconfirm-buttons .ant-btn')
    const okButton = buttons[buttons.length - 1]
    expect(okButton?.classList.contains('ant-btn-color-dangerous')).toBe(true)
    wrapper.unmount()
  })

  // ========================= Placement =========================
  it('supports placement prop', () => {
    const wrapper = mount(Popconfirm, {
      props: { title: 'Sure?', placement: 'bottom' },
      slots: {
        default: () => <button>Del</button>,
      },
    })
    expect(wrapper.find('button').exists()).toBe(true)
  })

  // ========================= Snapshot =========================
  it('matches snapshot', async () => {
    const wrapper = mount(Popconfirm, {
      props: { title: 'Are you sure?', description: 'This cannot be undone.' },
      slots: {
        default: () => <button>Delete</button>,
      },
      attachTo: document.body,
    })
    await wrapper.find('button').trigger('click')
    await nextTick()
    await nextTick()
    const popup = document.querySelector('.ant-popconfirm-inner-content')
    expect(popup?.innerHTML).toMatchSnapshot()
    wrapper.unmount()
  })

  // ========================= openChange / ref =========================
  it('accepts both openChange arguments and exposes the align methods', async () => {
    const popconfirmRef = ref<PopconfirmRef>()
    const onOpenChange = vi.fn((open: boolean, e: MouseEvent | KeyboardEvent | undefined) => [open, e])
    const wrapper = mount(() => (
      <Popconfirm ref={popconfirmRef} title="Sure?" onOpenChange={(open, e) => onOpenChange(open, e)}>
        <button class="trigger">Delete</button>
      </Popconfirm>
    ), { attachTo: document.body })
    expectTypeOf<Parameters<PopconfirmEmits['openChange']>>()
      .toEqualTypeOf<[open: boolean, e?: MouseEvent | KeyboardEvent]>()

    await wrapper.find('.trigger').trigger('click')
    await nextTick()
    await nextTick()
    document.querySelector<HTMLElement>('.ant-popconfirm-buttons button')!.click()
    expect(onOpenChange).toHaveBeenLastCalledWith(false, expect.any(MouseEvent))

    expect(popconfirmRef.value?.forceAlign).toBeTypeOf('function')
    expect(popconfirmRef.value?.forcePopupAlign).toBe(popconfirmRef.value?.forceAlign)
    expect(() => popconfirmRef.value?.forcePopupAlign()).not.toThrow()
    wrapper.unmount()
  })

  // ========================= Shared vnode =========================
  it('should not mount a shared icon vnode passed by user', async () => {
    const sharedIcon = h('span', { class: 'shared-icon' })
    const wrapper = mount(Popconfirm, {
      props: { open: true, title: 'Are you sure?', icon: sharedIcon },
      slots: {
        default: () => <button>Delete</button>,
      },
      attachTo: document.body,
    })
    await nextTick()
    await nextTick()

    expect(document.querySelector('.shared-icon')).not.toBeNull()
    expect((sharedIcon as any).el).toBeNull()
    expect((sharedIcon as any).component).toBeFalsy()
    wrapper.unmount()
  })
})
