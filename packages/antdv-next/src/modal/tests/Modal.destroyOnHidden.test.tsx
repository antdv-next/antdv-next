import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { defineComponent, h, nextTick, onMounted, ref } from 'vue'
import Modal from '..'
import ConfigProvider from '../../config-provider'
import { mount, waitFakeTimer } from '/@tests/utils'

const Content = defineComponent({
  name: 'Content',
  setup() {
    const value = ref('initial')
    return () => h('input', {
      'aria-label': 'Content state',
      value: value.value,
      onInput: (e: Event) => {
        value.value = (e.target as HTMLInputElement).value
      },
    })
  },
})

async function finishMotion() {
  await waitFakeTimer(20, 25)
}

function queryInput(): HTMLInputElement | null {
  return document.querySelector('input[aria-label="Content state"]')
}

interface TestCase {
  name: string
  config?: boolean
  props?: Record<string, any>
  inner?: Record<string, any> | null
  destroy: boolean
}

const cases: TestCase[] = [
  { name: 'keeps content by default', destroy: false },
  { name: 'inherits true', config: true, destroy: true },
  { name: 'inherits false', config: false, destroy: false },
  { name: 'instance false overrides true', config: true, props: { destroyOnHidden: false }, destroy: false },
  { name: 'instance true overrides false', config: false, props: { destroyOnHidden: true }, destroy: true },
  { name: 'legacy false overrides true', config: true, props: { destroyOnClose: false }, destroy: false },
  { name: 'legacy true overrides false', config: false, props: { destroyOnClose: true }, destroy: true },
  { name: 'new false overrides legacy true', config: true, props: { destroyOnHidden: false, destroyOnClose: true }, destroy: false },
  { name: 'new true overrides legacy false', config: false, props: { destroyOnHidden: true, destroyOnClose: false }, destroy: true },
  { name: 'nested false overrides true', config: true, inner: { destroyOnHidden: false }, destroy: false },
  { name: 'nested true overrides false', config: false, inner: { destroyOnHidden: true }, destroy: true },
  { name: 'nested component config replaces the outer object', config: true, inner: {}, destroy: false },
]

describe('Modal ConfigProvider destroyOnHidden', () => {
  beforeEach(() => {
    vi.useFakeTimers()
  })

  afterEach(() => {
    vi.useRealTimers()
    document.body.innerHTML = ''
  })

  it.each(cases)('$name', async ({ config, props, inner, destroy }) => {
    const open = ref(true)
    const Demo = defineComponent({
      name: 'Demo',
      setup() {
        return () => h(ConfigProvider, { modal: config === undefined ? undefined : { destroyOnHidden: config } }, {
          default: () => h(ConfigProvider, { modal: inner ?? undefined }, {
            default: () => h(Modal, { open: open.value, ...props } as any, { default: () => h(Content) }),
          }),
        })
      },
    })
    const wrapper = mount(Demo, { attachTo: document.body })
    await finishMotion()

    const input = queryInput()
    expect(input).toBeTruthy()
    input!.value = 'edited'
    input!.dispatchEvent(new Event('input'))

    open.value = false
    await nextTick()
    await finishMotion()

    const hiddenInput = queryInput()
    if (destroy) {
      expect(hiddenInput).toBeNull()
    }
    else {
      expect(hiddenInput?.value).toBe('edited')
    }

    open.value = true
    await nextTick()
    await finishMotion()
    expect(queryInput()?.value).toBe(destroy ? 'initial' : 'edited')

    wrapper.unmount()
  })
})

const confirmCases: TestCase[] = [
  { name: 'keeps confirm content by default', destroy: false },
  { name: 'config does not apply to confirm dialogs', config: true, destroy: false },
  { name: 'direct option true destroys confirm content', props: { destroyOnHidden: true }, destroy: true },
]

describe('Modal.confirm ConfigProvider destroyOnHidden', () => {
  beforeEach(() => {
    vi.useFakeTimers()
  })

  afterEach(() => {
    vi.useRealTimers()
    document.body.innerHTML = ''
  })

  it.each(confirmCases)('$name', async ({ config, props, destroy }) => {
    const Demo = defineComponent({
      name: 'Demo',
      setup() {
        const [modal, ContextHolder] = Modal.useModal()
        onMounted(() => {
          modal.confirm({
            title: 'confirm',
            ...props,
            content: () => h(Content),
          })
        })
        return () => h(ConfigProvider, { modal: config === undefined ? undefined : { destroyOnHidden: config } }, {
          default: () => h(ContextHolder),
        })
      },
    })
    const wrapper = mount(Demo, { attachTo: document.body })
    await finishMotion()

    expect(queryInput()).toBeTruthy()

    const okBtn = document.querySelector('.ant-btn-primary') as HTMLButtonElement | null
    expect(okBtn).toBeTruthy()
    okBtn!.click()
    await finishMotion()

    const hiddenInput = queryInput()
    if (destroy) {
      expect(hiddenInput).toBeNull()
    }
    else {
      expect(hiddenInput?.value).toBe('initial')
    }

    wrapper.unmount()
  })
})
