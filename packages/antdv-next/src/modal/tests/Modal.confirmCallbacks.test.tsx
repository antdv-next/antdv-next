import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { createApp, defineComponent, nextTick, onMounted } from 'vue'
import Modal from '..'
import App from '../../app'
import { mount, waitFakeTimer } from '/@tests/utils'

describe('modal confirm callbacks', () => {
  beforeEach(() => {
    vi.useFakeTimers()
  })

  afterEach(async () => {
    Modal.destroyAll()
    await waitFakeTimer(20, 20)
    vi.useRealTimers()
    document.body.innerHTML = ''
  })

  function gen(calls: string[], name: string) {
    return {
      onCancel: () => { calls.push(`cancel-${name}`) },
      afterClose: () => { calls.push(`afterClose-${name}`) },
    }
  }

  const click = (selector: string) => document.querySelector<HTMLElement>(selector)!.click()
  const closeBy: Record<string, (modal: { destroy: () => void }) => void> = {
    'close icon': () => click('.ant-modal-close'),
    'cancel button': () => click('.ant-modal-confirm-btns button'),
    'destroy': modal => modal.destroy(),
  }
  const motions = { 'with motion': {}, 'without motion': { transitionName: '', maskTransitionName: '' } }

  describe.each(Object.entries(motions))('%s', (_, motion) => {
    it.each(Object.keys(closeBy))('calls each callback once, %s', async (name) => {
      const calls: string[] = []
      const modal = Modal.confirm({ title: 'title', closable: true, ...motion, ...gen(calls, 'a') })
      await waitFakeTimer(20, 10)

      closeBy[name]!(modal)
      await waitFakeTimer(20, 20)
      expect(calls).toEqual(name === 'destroy' ? ['afterClose-a'] : ['cancel-a', 'afterClose-a'])
      expect(document.querySelector('.ant-modal-root')).toBeNull()
    })

    it.each(Object.keys(closeBy))('calls the updated callbacks, %s', async (name) => {
      const calls: string[] = []
      const modal = Modal.confirm({ title: 'title', closable: true, ...motion, ...gen(calls, 'a') })
      await waitFakeTimer(20, 10)
      modal.update(gen(calls, 'b'))
      await waitFakeTimer(20, 10)

      closeBy[name]!(modal)
      await waitFakeTimer(20, 20)
      expect(calls).toEqual(name === 'destroy' ? ['afterClose-b'] : ['cancel-b', 'afterClose-b'])
      expect(document.querySelector('.ant-modal-root')).toBeNull()
    })
  })

  it('still unmounts when afterClose is updated during the leave motion', async () => {
    const calls: string[] = []
    const modal = Modal.confirm({ title: 'title', ...gen(calls, 'a') })
    await waitFakeTimer(20, 10)

    modal.destroy()
    modal.update(gen(calls, 'b'))
    await waitFakeTimer(20, 20)
    expect(calls).toEqual(['afterClose-b'])
    expect(document.querySelector('.ant-modal-root')).toBeNull()
  })

  it('ignores a second click on the close icon and calls after it was destroyed', async () => {
    const calls: string[] = []
    const modal = Modal.confirm({ title: 'title', closable: true, ...gen(calls, 'a') })
    await waitFakeTimer(20, 10)

    click('.ant-modal-close')
    click('.ant-modal-close')
    await waitFakeTimer(20, 20)
    modal.update({ title: 'late' })
    modal.destroy()
    await waitFakeTimer(20, 20)
    expect(calls).toEqual(['cancel-a', 'afterClose-a'])
  })

  it.each(['destroy', 'update', 'destroyAll'] as const)('allows %s inside afterClose without motion', async (action) => {
    const afterClose = vi.fn()
    const open = (onClosed?: () => void) => Modal.confirm({
      title: 'title',
      transitionName: '',
      maskTransitionName: '',
      afterClose: () => {
        afterClose()
        onClosed?.()
      },
    })
    open()
    open()
    const last = open(() => action === 'destroyAll' ? Modal.destroyAll() : last[action]({ title: 'late' }))
    await waitFakeTimer(20, 10)

    expect(() => Modal.destroyAll()).not.toThrow()
    await waitFakeTimer(20, 20)
    expect(afterClose).toHaveBeenCalledTimes(3)
    expect(document.querySelector('.ant-modal-root')).toBeNull()
  })

  it('closes even if onCancel throws', async () => {
    const errorHandler = vi.fn()
    const app = createApp({})
    app.config.errorHandler = errorHandler
    Modal.confirm({
      title: 'title',
      closable: true,
      appContext: app._context,
      onCancel: () => {
        throw new Error('cancel')
      },
    } as any)
    await waitFakeTimer(20, 10)

    click('.ant-modal-close')
    await waitFakeTimer(20, 20)
    expect(errorHandler).toHaveBeenCalledTimes(1)
    expect(document.querySelector('.ant-modal-root')).toBeNull()
  })

  it.each(['config', 'update', 'useModal'])('reports a rejected onCancel to Vue, %s', async (type) => {
    const errorHandler = vi.fn()
    const onCancel = vi.fn(() => Promise.reject(new Error('cancel')))
    const config = { title: 'title', closable: true }
    const app = createApp(defineComponent(() => {
      const [modal, ContextHolder] = Modal.useModal()
      onMounted(() => type === 'useModal' && modal.confirm({ ...config, onCancel }))
      return () => <ContextHolder />
    }))
    app.config.errorHandler = errorHandler
    app.mount(document.body.appendChild(document.createElement('div')))
    if (type !== 'useModal') {
      const modal = Modal.confirm({
        ...config,
        appContext: app._context,
        ...(type === 'config' ? { onCancel } : {}),
      } as any)
      await waitFakeTimer(20, 10)
      if (type === 'update') {
        modal.update({ onCancel })
      }
    }
    await waitFakeTimer(20, 10)

    click('.ant-modal-close')
    await waitFakeTimer(20, 20)
    expect(onCancel).toHaveBeenCalledTimes(1)
    expect(errorHandler).toHaveBeenCalledTimes(1)
    expect(errorHandler.mock.calls[0]![0].message).toBe('cancel')
    expect(document.querySelector('.ant-modal-root')).toBeNull()
    app.unmount()
  })

  it('settles the awaited confirm of useModal if onCancel throws', async () => {
    const errorHandler = vi.fn()
    const settled = vi.fn()
    const app = createApp(defineComponent(() => {
      const [modal, ContextHolder] = Modal.useModal()
      onMounted(async () => settled(await modal.confirm({
        title: 'title',
        closable: true,
        onCancel: () => {
          throw new Error('cancel')
        },
      })))
      return () => <ContextHolder />
    }))
    app.config.errorHandler = errorHandler
    app.mount(document.body.appendChild(document.createElement('div')))
    await waitFakeTimer(20, 10)

    click('.ant-modal-close')
    await waitFakeTimer(20, 20)
    expect(errorHandler).toHaveBeenCalledTimes(1)
    expect(settled).toHaveBeenCalledWith(false)
    app.unmount()
  })

  it('calls onCancel of useModal once when the close icon is clicked twice', async () => {
    const calls: string[] = []
    const wrapper = mount(defineComponent(() => {
      const [modal, ContextHolder] = Modal.useModal()
      return () => (
        <div>
          <button class="open" onClick={() => modal.confirm({ title: 'title', closable: true, ...gen(calls, 'a') })} />
          <ContextHolder />
        </div>
      )
    }), { attachTo: document.body, global: { stubs: { transition: false } } })
    await wrapper.find('.open').trigger('click')
    await nextTick()
    await waitFakeTimer(20, 10)

    click('.ant-modal-close')
    click('.ant-modal-close')
    await waitFakeTimer(20, 20)
    expect(calls).toEqual(['cancel-a', 'afterClose-a'])
    wrapper.unmount()
  })

  describe.each(['useModal', 'App.useApp'])('%s destroy', (type) => {
    let wrapper: ReturnType<typeof mount>

    afterEach(() => {
      wrapper.unmount()
    })

    async function mountHook() {
      let modal!: ReturnType<typeof Modal.useModal>[0]
      const Page = defineComponent(() => {
        modal = App.useApp().modal
        return () => null
      })
      wrapper = mount(defineComponent(() => {
        if (type === 'App.useApp') {
          return () => <App><Page /></App>
        }
        const [api, ContextHolder] = Modal.useModal()
        modal = api
        return () => <ContextHolder />
      }), { attachTo: document.body, global: { stubs: { transition: false } } })
      await waitFakeTimer(1, 5)
      return modal
    }

    it.each(Object.keys(closeBy))('does nothing after the modal has closed, %s', async (name) => {
      const modal = await mountHook()
      const calls: string[] = []
      const instance = modal.confirm({ title: 'title', closable: true, ...gen(calls, 'a') })
      await waitFakeTimer(20, 10)

      closeBy[name]!(instance)
      await waitFakeTimer(20, 20)
      instance.destroy()
      instance.destroy()
      await waitFakeTimer(20, 20)
      expect(calls).toEqual(name === 'destroy' ? ['afterClose-a'] : ['cancel-a', 'afterClose-a'])
      expect(document.querySelector('.ant-modal-root')).toBeNull()
    })

    it.each(['opened', 'not rendered yet'])('can be called inside afterClose, %s', async (state) => {
      const modal = await mountHook()
      let instance!: ReturnType<typeof modal.confirm>
      const afterClose = vi.fn(() => instance.destroy())
      instance = modal.confirm({ title: 'title', afterClose })
      if (state === 'opened') {
        await waitFakeTimer(20, 10)
      }

      instance.destroy()
      await waitFakeTimer(20, 20)
      expect(() => instance.destroy()).not.toThrow()
      expect(afterClose).toHaveBeenCalledTimes(1)
      expect(document.querySelector('.ant-modal-root')).toBeNull()
    })

    it('does nothing after destroyAll', async () => {
      const modal = await mountHook()
      const afterClose = vi.fn()
      const instance = modal.confirm({ title: 'title', afterClose })
      await waitFakeTimer(20, 10)

      Modal.destroyAll()
      await waitFakeTimer(20, 20)
      expect(document.querySelector('.ant-modal-root')).toBeNull()
      afterClose.mockClear()
      instance.destroy()
      expect(afterClose).not.toHaveBeenCalled()
    })
  })
})
