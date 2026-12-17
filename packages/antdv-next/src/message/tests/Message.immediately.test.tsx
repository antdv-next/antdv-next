import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { ref } from 'vue'
import message, { actDestroy } from '..'
import { waitFakeTimer } from '/@tests/utils'

// https://github.com/ant-design/ant-design/pull/59942
describe('message call close immediately', () => {
  beforeEach(() => {
    actDestroy()
    vi.useFakeTimers()
  })

  afterEach(async () => {
    message.destroy()
    actDestroy()
    await waitFakeTimer(1, 5)
    document.body.innerHTML = ''
    vi.useRealTimers()
  })

  it('open', async () => {
    const closeFn = message.open({ content: '' })
    const onSettled = vi.fn()
    closeFn.then(onSettled)
    closeFn()

    await waitFakeTimer(1, 5)

    expect(onSettled).toHaveBeenCalledTimes(1)
    expect(document.querySelectorAll('.ant-message-notice')).toHaveLength(0)
  })

  it('info', async () => {
    const closeFn = message.info('Message1', 0)
    const onSettled = vi.fn()
    closeFn.then(onSettled)
    closeFn()

    await waitFakeTimer(1, 5)

    expect(onSettled).toHaveBeenCalledTimes(1)
    expect(document.querySelectorAll('.ant-message-notice')).toHaveLength(0)
  })

  it('renders functions passed as content and icon', async () => {
    const count = ref(1)
    message.info({
      content: () => <b class="fn-content">{count.value}</b>,
      icon: () => <i class="fn-icon">{count.value}</i>,
      duration: 0,
    })
    await waitFakeTimer(1, 5)
    expect(document.querySelector('.ant-message-notice-title')?.innerHTML).toBe('<b class="fn-content">1</b>')
    expect(document.querySelector('.ant-message-notice-icon')?.innerHTML).toBe('<i class="fn-icon">1</i>')

    count.value = 2
    await waitFakeTimer(1, 5)
    expect(document.querySelector('.fn-content')?.textContent).toBe('2')
    expect(document.querySelector('.fn-icon')?.textContent).toBe('2')
  })
})
