import type { MaskType } from '../../_util/hooks'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { defineComponent, h, onMounted, ref } from 'vue'
import Modal from '..'
import App from '../../app'
import ConfigProvider from '../../config-provider'
import zhCN from '../../locale/zh_CN'
import zhTW from '../../locale/zh_TW'
import Popover from '../../popover'
import { mount, waitFakeTimer } from '/@tests/utils'

describe('modal static', () => {
  beforeEach(() => {
    vi.useFakeTimers()
  })

  afterEach(async () => {
    Modal.destroyAll()
    ConfigProvider.config({ holderRender: undefined, locale: undefined })
    await waitFakeTimer(1, 5)
    vi.useRealTimers()
    document.body.innerHTML = ''
  })

  it('modal.info should not show cancel button by default', async () => {
    Modal.info({
      title: 'This is a notification message',
      content: 'some messages',
    })

    await waitFakeTimer(1, 5)

    expect(document.querySelectorAll('.ant-modal-confirm-btns .ant-btn')).toHaveLength(1)
  })

  it('modal.confirm should show cancel button by default', async () => {
    Modal.confirm({
      title: 'This is a confirm message',
      content: 'some messages',
    })

    await waitFakeTimer(1, 5)

    expect(document.querySelectorAll('.ant-modal-confirm-btns .ant-btn')).toHaveLength(2)
  })

  it('icon can be false to hide default icon', async () => {
    Modal.confirm({
      title: 'some title',
      content: 'some descriptions',
      icon: false,
    })
    await waitFakeTimer(1, 5)

    expect(
      document.querySelector('.ant-modal-confirm-body')!.querySelector('.anticon'),
    ).toBeFalsy()
    expect(
      document
        .querySelector('.ant-modal-confirm-body')!
        .classList.contains('ant-modal-confirm-body-no-icon'),
    ).toBe(true)
  })

  it('should not mutate the mask config object', async () => {
    const mask: MaskType = { blur: true }

    Modal.confirm({ mask })
    await waitFakeTimer(1, 5)

    expect(mask).toEqual({ blur: true })
  })

  it('should keep mask closable when the mask config object is reused', async () => {
    const mask: MaskType = { blur: true }
    Modal.confirm({ mask })
    await waitFakeTimer(1, 5)
    Modal.destroyAll()
    await waitFakeTimer(1, 5)

    const onCancel = vi.fn()
    mount(Modal, {
      attachTo: document.body,
      props: { open: true, mask, onCancel },
    })
    await waitFakeTimer(20, 10)

    const wrap = document.querySelector<HTMLElement>('.ant-modal-wrap')!
    wrap.dispatchEvent(new MouseEvent('mousedown', { bubbles: true }))
    wrap.dispatchEvent(new MouseEvent('click', { bubbles: true }))

    expect(onCancel).toHaveBeenCalled()
  })

  it('modal.confirm should support locale from holderRender config', async () => {
    ConfigProvider.config({
      holderRender: children => (
        <ConfigProvider locale={zhCN}>
          {children}
        </ConfigProvider>
      ),
    })

    Modal.confirm({
      title: '标题',
      content: '内容',
    })

    await waitFakeTimer(1, 5)

    const buttons = Array.from(document.querySelectorAll('.ant-modal-confirm-btns .ant-btn'))
      .map(node => node.textContent?.replace(/\s+/g, '').trim())

    expect(buttons).toEqual(['取消', '确定'])
  })

  it('modal.confirm should support locale from global config', async () => {
    ConfigProvider.config({ locale: zhCN })

    Modal.confirm({
      title: '标题',
      content: '内容',
    })

    await waitFakeTimer(1, 5)

    const buttons = Array.from(document.querySelectorAll('.ant-modal-confirm-btns .ant-btn'))
      .map(node => node.textContent?.replace(/\s+/g, '').trim())

    expect(buttons).toEqual(['取消', '确定'])
  })

  // https://github.com/ant-design/ant-design/pull/59627
  it('applies body typography to static and hook confirmation content', async () => {
    const Confirm = defineComponent(() => {
      const [modal, contextHolder] = Modal.useModal()
      onMounted(() => {
        modal.confirm({ content: 'Hook content' })
      })
      return () => h(contextHolder)
    })

    mount(Confirm, { attachTo: document.body })

    ;(['info', 'success', 'error', 'warning', 'confirm'] as const).forEach((type) => {
      Modal[type]({ content: `${type} content` })
    })

    await waitFakeTimer(1, 5)

    const contents = document.querySelectorAll<HTMLElement>('.ant-modal-confirm-content')
    expect(contents).toHaveLength(6)
    contents.forEach((content) => {
      const style = getComputedStyle(content)
      expect(style.color).toBe('var(--ant-color-text)')
      expect(style.fontSize).toBe('var(--ant-font-size)')
      expect(style.lineHeight).toBe('var(--ant-line-height)')
    })
  })

  it('applies update queued before the hook modal mounts', async () => {
    let hookModal!: ReturnType<typeof Modal.useModal>[0]

    const Confirm = defineComponent(() => {
      const [modal, contextHolder] = Modal.useModal()
      hookModal = modal
      return () => h(contextHolder)
    })

    mount(Confirm, { attachTo: document.body })
    await waitFakeTimer(1, 5)

    hookModal.confirm({ title: 'Original title' }).update({ title: 'Updated title' })
    await waitFakeTimer(1, 5)

    expect(document.querySelector('.ant-modal-confirm-title')?.textContent).toBe('Updated title')
  })

  it('applies destroy queued before the hook modal mounts', async () => {
    let hookModal!: ReturnType<typeof Modal.useModal>[0]

    const Confirm = defineComponent(() => {
      const [modal, contextHolder] = Modal.useModal()
      hookModal = modal
      return () => h(contextHolder)
    })

    mount(Confirm, { attachTo: document.body })
    await waitFakeTimer(1, 5)

    const afterClose = vi.fn()
    hookModal.confirm({ title: 'Should be destroyed', afterClose }).destroy()
    await waitFakeTimer(20, 20)

    expect(afterClose).toHaveBeenCalled()
    expect(document.querySelector('.ant-modal')).toBeNull()
  })

  it('bodyStyle should apply to confirm content instead of modal body', async () => {
    Modal.confirm({
      title: 'Bamboo',
      content: 'Little',
      bodyStyle: { width: '500px' },
    })

    await waitFakeTimer(1, 5)

    const content = document.querySelector<HTMLElement>('.ant-modal-confirm-content')!
    expect(content.style.width).toBe('500px')
    expect(document.querySelector<HTMLElement>('.ant-modal-body')!.style.width).toBe('')
  })

  it('styles.body should apply to confirm content instead of modal body', async () => {
    Modal.confirm({
      title: 'Bamboo',
      content: 'Little',
      styles: { body: { width: '500px' } },
    })

    await waitFakeTimer(1, 5)

    const content = document.querySelector<HTMLElement>('.ant-modal-confirm-content')!
    expect(content.style.width).toBe('500px')
    expect(document.querySelector<HTMLElement>('.ant-modal-body')!.style.width).toBe('')
  })

  it('styles function should apply body semantic config to confirm content', async () => {
    Modal.confirm({
      title: 'Bamboo',
      content: 'Little',
      styles: () => ({ body: { width: '500px' } }),
    })

    await waitFakeTimer(1, 5)

    const content = document.querySelector<HTMLElement>('.ant-modal-confirm-content')!
    expect(content.style.width).toBe('500px')
    expect(document.querySelector<HTMLElement>('.ant-modal-body')!.style.width).toBe('')
  })

  it('should apply body semantic config to confirm content in App.useApp modal method', async () => {
    const Confirm = defineComponent(() => {
      const { modal } = App.useApp()
      onMounted(() => {
        modal.confirm({
          title: 'Bamboo',
          content: 'Little',
        })
      })
      return () => null
    })

    mount(
      () => (
        <ConfigProvider
          modal={{
            classes: { body: 'custom-confirm-content' },
            styles: { body: { margin: '24px' } },
          }}
        >
          <App>
            <Confirm />
          </App>
        </ConfigProvider>
      ),
      { attachTo: document.body },
    )

    await waitFakeTimer()

    const modalBody = document.querySelector<HTMLElement>('.ant-modal-body')!
    const title = document.querySelector<HTMLElement>('.ant-modal-confirm-title')!
    const content = document.querySelector<HTMLElement>('.ant-modal-confirm-content')!

    expect(modalBody.classList.contains('custom-confirm-content')).toBe(false)
    expect(modalBody.style.margin).toBe('')
    expect(title.closest('.custom-confirm-content')).toBeFalsy()
    expect(content.classList.contains('custom-confirm-content')).toBe(true)
    expect(content.style.margin).toBe('24px')
  })

  it('should resolve confirm content body semantics with merged Modal props', async () => {
    const Confirm = defineComponent(() => {
      const { modal } = App.useApp()
      onMounted(() => {
        modal.confirm({
          title: 'Bamboo',
          content: 'Little',
        })
      })
      return () => null
    })

    mount(
      () => (
        <ConfigProvider
          modal={{
            classes: ({ props }: any) => ({
              body: props.focusable?.trap === false ? 'custom-focusable-content' : '',
            }),
            focusable: { trap: false },
            styles: ({ props }: any) => ({
              body: { width: props.focusable?.trap === false ? '500px' : '300px' },
            }),
          }}
        >
          <App>
            <Confirm />
          </App>
        </ConfigProvider>
      ),
      { attachTo: document.body },
    )

    await waitFakeTimer()

    const modalBody = document.querySelector<HTMLElement>('.ant-modal-body')!
    const content = document.querySelector<HTMLElement>('.ant-modal-confirm-content')!

    expect(modalBody.classList.contains('custom-focusable-content')).toBe(false)
    expect(modalBody.style.width).toBe('')
    expect(content.classList.contains('custom-focusable-content')).toBe(true)
    expect(content.style.width).toBe('500px')
  })

  it('should support config confirm icons via ConfigProvider modal', async () => {
    const Confirm = defineComponent(() => {
      const { modal } = App.useApp()
      onMounted(() => {
        modal.info({ title: 'Info' })
        modal.success({ title: 'Success' })
        modal.error({ title: 'Error' })
        modal.warning({ title: 'Warning' })
      })
      return () => null
    })

    mount(
      () => (
        <ConfigProvider
          modal={{
            infoIcon: <span class="custom-info-icon" />,
            successIcon: <span class="custom-success-icon" />,
            errorIcon: <span class="custom-error-icon" />,
            warningIcon: <span class="custom-warning-icon" />,
          }}
        >
          <App>
            <Confirm />
          </App>
        </ConfigProvider>
      ),
      { attachTo: document.body },
    )

    await waitFakeTimer()

    expect(document.querySelector('.ant-modal-confirm-info .custom-info-icon')).toBeTruthy()
    expect(document.querySelector('.ant-modal-confirm-success .custom-success-icon')).toBeTruthy()
    expect(document.querySelector('.ant-modal-confirm-error .custom-error-icon')).toBeTruthy()
    expect(document.querySelector('.ant-modal-confirm-warning .custom-warning-icon')).toBeTruthy()
  })
})

describe('modal integration', () => {
  beforeEach(() => {
    vi.useFakeTimers()
  })

  afterEach(async () => {
    document.body.innerHTML = ''
    vi.clearAllTimers()
    vi.useRealTimers()
  })

  it('should render and remain closable when closable.closeIcon is null', async () => {
    const onCancel = vi.fn()
    const wrapper = mount(Modal, {
      attachTo: document.body,
      props: {
        open: true,
        title: 'Modal',
        closable: { closeIcon: null, 'aria-label': 'Dismiss modal' },
        onCancel,
      },
      slots: { default: () => <p>Body</p> },
    })

    await waitFakeTimer(20, 10)

    expect(document.querySelector('.ant-modal-title')?.textContent).toBe('Modal')
    expect(document.querySelector('.ant-modal-body')?.textContent).toBe('Body')
    const closeBtn = document.querySelector<HTMLButtonElement>('.ant-modal-close')!
    expect(closeBtn.children).toHaveLength(0)
    expect(closeBtn.getAttribute('aria-label')).toBe('Dismiss modal')

    closeBtn.click()
    await waitFakeTimer(20, 10)

    expect(onCancel).toHaveBeenCalledTimes(1)
    wrapper.unmount()
  })

  it('keeps focus on a body-mounted popover input when modal is open', async () => {
    mount(Modal, {
      attachTo: document.body,
      props: {
        open: true,
        footer: null,
        title: 'Modal with Popover',
        styles: {
          wrapper: {
            position: 'fixed',
          },
        },
      },
      slots: {
        default: () => (
          <Popover
            open
            trigger="click"
            content={<input id="modal-popover-input" />}
          >
            <input id="modal-popover-trigger" readonly />
          </Popover>
        ),
      },
    })

    await waitFakeTimer(20, 10)

    const popupInput = document.getElementById('modal-popover-input') as HTMLInputElement | null
    const modalElement = document.querySelector('.ant-modal')
    expect(popupInput).not.toBeNull()
    expect(modalElement?.contains(popupInput!)).toBe(false)

    popupInput!.focus()
    await waitFakeTimer(1, 5)

    expect(document.activeElement).toBe(popupInput)
  })

  it('keeps focus on a click-triggered popover input when modal is open', async () => {
    mount(Modal, {
      attachTo: document.body,
      props: {
        open: true,
        footer: null,
        title: 'Modal with Click Popover',
        styles: {
          wrapper: {
            position: 'fixed',
          },
        },
      },
      slots: {
        default: () => (
          <Popover
            trigger="click"
            content={<input id="modal-click-popover-input" />}
          >
            <input id="modal-click-popover-trigger" readonly />
          </Popover>
        ),
      },
    })

    await waitFakeTimer(20, 10)
    const triggerInput = document.getElementById('modal-click-popover-trigger')
    expect(triggerInput).not.toBeNull()
    triggerInput!.dispatchEvent(new MouseEvent('click', { bubbles: true }))
    await waitFakeTimer(20, 10)

    const popupInput = document.getElementById('modal-click-popover-input') as HTMLInputElement | null
    const modalElement = document.querySelector('.ant-modal')
    expect(popupInput).not.toBeNull()
    expect(modalElement?.contains(popupInput!)).toBe(false)

    popupInput!.focus()
    await waitFakeTimer(1, 5)

    expect(document.activeElement).toBe(popupInput)
  })

  it('should not invoke default slot while loading', async () => {
    const slotSpy = vi.fn(() => <div id="lazy-slot-content">Hello</div>)
    mount(Modal, {
      attachTo: document.body,
      props: {
        open: true,
        loading: true,
        title: 'Loading Modal',
      },
      slots: {
        default: slotSpy,
      },
    })

    await waitFakeTimer(20, 10)

    expect(document.querySelector('.ant-modal-body-skeleton')).not.toBeNull()
    expect(slotSpy).not.toHaveBeenCalled()
  })

  it('should render content when forceRender is true even if modal is closed', async () => {
    const wrapper = mount(Modal, {
      attachTo: document.body,
      props: {
        open: false,
        forceRender: true,
        title: 'Force Render Modal',
      },
      slots: {
        default: () => <div id="force-render-content">Hello</div>,
      },
    })

    await waitFakeTimer(20, 10)

    const content = document.getElementById('force-render-content')
    expect(content).not.toBeNull()
    expect(content!.textContent).toBe('Hello')

    wrapper.unmount()
  })

  it('should trigger both onCancel and cancelButtonProps.onClick', async () => {
    const onCancel = vi.fn()
    const onClick = vi.fn()
    const wrapper = mount(Modal, {
      attachTo: document.body,
      props: {
        open: true,
        onCancel,
        cancelButtonProps: { onClick },
      },
    })

    await waitFakeTimer(20, 10)

    const cancelBtn = document.body.querySelectorAll<HTMLButtonElement>('.ant-modal-footer .ant-btn')[0]!
    cancelBtn.click()
    await waitFakeTimer(20, 10)

    expect(onCancel).toHaveBeenCalledTimes(1)
    expect(onClick).toHaveBeenCalledTimes(1)

    wrapper.unmount()
  })

  // https://github.com/ant-design/ant-design/pull/59294
  it('should trigger both onOk and okButtonProps.onClick', async () => {
    const onOk = vi.fn()
    const onClick = vi.fn()
    const wrapper = mount(Modal, {
      attachTo: document.body,
      props: {
        open: true,
        onOk,
        okButtonProps: { onClick } as any,
      },
    })

    await waitFakeTimer(20, 10)

    const btns = document.body.querySelectorAll<HTMLButtonElement>('.ant-modal-footer .ant-btn')
    btns[btns.length - 1]!.click()
    await waitFakeTimer(20, 10)

    expect(onOk).toHaveBeenCalledTimes(1)
    expect(onClick).toHaveBeenCalledTimes(1)

    wrapper.unmount()
  })

  it('should trigger both confirm onOk and okButtonProps.onClick once', async () => {
    const onOk = vi.fn()
    const onClick = vi.fn()
    Modal.confirm({ onOk, okButtonProps: { onClick } as any })

    await waitFakeTimer(20, 10)

    document.body.querySelector<HTMLButtonElement>('.ant-modal-confirm-btns .ant-btn-primary')!.click()
    await waitFakeTimer(20, 10)

    expect(onOk).toHaveBeenCalledTimes(1)
    expect(onClick).toHaveBeenCalledTimes(1)
    Modal.destroyAll()
  })

  it('should localize the close button accessible name', async () => {
    const wrapper = mount(
      defineComponent({
        setup() {
          return () => (
            <ConfigProvider locale={zhTW}>
              <Modal open />
            </ConfigProvider>
          )
        },
      }),
      { attachTo: document.body },
    )

    await waitFakeTimer(20, 10)

    expect(document.body.querySelector('.ant-modal-close')?.getAttribute('aria-label')).toBe('關閉')

    wrapper.unmount()
  })

  // https://github.com/ant-design/ant-design/pull/60330
  it('should pass the centered inherited from ConfigProvider to semantic functions', async () => {
    const centered = ref<boolean>()
    const wrapper = mount(() => (
      <ConfigProvider modal={{ centered: true }}>
        <Modal
          open
          centered={centered.value}
          classes={({ props }) => ({ wrapper: `semantic-centered-${props.centered}` })}
          styles={({ props }) => ({ wrapper: { opacity: props.centered ? 0.5 : 1 } })}
        >
          test
        </Modal>
      </ConfigProvider>
    ), { attachTo: document.body })
    await waitFakeTimer(20, 10)

    const getWrap = () => document.body.querySelector<HTMLElement>('.ant-modal-wrap')!
    expect(getWrap().classList).toContain('ant-modal-centered')
    expect(getWrap().classList).toContain('semantic-centered-true')
    expect(getWrap().style.opacity).toBe('0.5')

    // The own centered comes first
    centered.value = false
    await waitFakeTimer(20, 10)
    expect(getWrap().classList).not.toContain('ant-modal-centered')
    expect(getWrap().classList).toContain('semantic-centered-false')
    expect(getWrap().style.opacity).toBe('1')

    wrapper.unmount()
  })
})
