import type { FormInstance, FormProps } from '..'
import scrollIntoView from 'scroll-into-view-if-needed'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { defineComponent, nextTick, reactive, ref, Teleport } from 'vue'
import Form, { FormItem } from '..'
import ConfigProvider from '../../config-provider'
import Input from '../../input'
import { enableAutoUnmount, flushPromises, mount } from '/@tests/utils'

vi.mock('scroll-into-view-if-needed', () => ({
  default: vi.fn(),
}))

const scrollIntoViewMock = vi.mocked(scrollIntoView)

enableAutoUnmount(afterEach)

async function flushForm() {
  await nextTick()
  await flushPromises()
  await nextTick()
}

type ScrollToFirstError = FormProps['scrollToFirstError']

async function submitInvalidForm(options: { prop?: ScrollToFirstError, context?: ScrollToFirstError } = {}) {
  const model = reactive({ username: '', password: '' })
  const wrapper = mount(() => (
    <ConfigProvider form={{ scrollToFirstError: options.context }}>
      <Form model={model} scrollToFirstError={options.prop}>
        <FormItem name="username" rules={[{ required: true, message: 'Username required' }]}>
          <input />
        </FormItem>
        <FormItem name="password" rules={[{ required: true, message: 'Password required' }]}>
          <input />
        </FormItem>
      </Form>
    </ConfigProvider>
  ), { attachTo: document.body })

  await wrapper.find('form').trigger('submit')
  await flushForm()

  return wrapper
}

describe('form scrollToFirstError', () => {
  beforeEach(() => {
    scrollIntoViewMock.mockReset()
  })

  it('does not scroll by default', async () => {
    await submitInvalidForm()

    expect(scrollIntoViewMock).not.toHaveBeenCalled()
  })

  it('scrolls to the first error field when enabled', async () => {
    const wrapper = await submitInvalidForm({ prop: true })

    expect(scrollIntoViewMock).toHaveBeenCalledTimes(1)
    expect(scrollIntoViewMock).toHaveBeenCalledWith(
      wrapper.findAll('input')[0]!.element,
      expect.objectContaining({ block: 'nearest' }),
    )
  })

  it('merges custom scroll options over the defaults', async () => {
    await submitInvalidForm({ prop: { block: 'center', behavior: 'smooth' } })

    expect(scrollIntoViewMock).toHaveBeenCalledTimes(1)
    expect(scrollIntoViewMock).toHaveBeenCalledWith(
      expect.anything(),
      expect.objectContaining({ block: 'center', behavior: 'smooth' }),
    )
  })

  it('focuses the field with focus: true', async () => {
    const wrapper = await submitInvalidForm({ prop: { focus: true } })

    expect(scrollIntoViewMock).toHaveBeenCalledTimes(1)
    expect(document.activeElement).toBe(wrapper.findAll('input')[0]!.element)
  })

  it('scrolls without focusing with focus: false', async () => {
    const wrapper = await submitInvalidForm({ prop: { focus: false } })

    expect(scrollIntoViewMock).toHaveBeenCalledTimes(1)
    expect(document.activeElement).not.toBe(wrapper.findAll('input')[0]!.element)
  })

  it('falls back to the context value', async () => {
    await submitInvalidForm({ context: true })

    expect(scrollIntoViewMock).toHaveBeenCalledTimes(1)
  })

  it('does not scroll when the context value is false', async () => {
    await submitInvalidForm({ context: false })

    expect(scrollIntoViewMock).not.toHaveBeenCalled()
  })

  it('lets an explicit false override the context value', async () => {
    await submitInvalidForm({ prop: false, context: true })

    expect(scrollIntoViewMock).not.toHaveBeenCalled()
  })

  // https://github.com/ant-design/ant-design/pull/60269
  describe('with several invalid fields', () => {
    async function submit(wrapper: ReturnType<typeof mount>) {
      await wrapper.find('form').trigger('submit')
      await flushForm()
    }

    const rules = [{ required: true }]

    it('scrolls to the first invalid field in DOM order after replacing a field', async () => {
      const model = reactive<Record<string, string>>({})
      const first = ref('first')
      const onFinishFailed = vi.fn()
      const wrapper = mount(() => (
        <Form model={model} scrollToFirstError={{ focus: true }} onFinishFailed={onFinishFailed}>
          {[first.value, 'second'].map(name => (
            <FormItem key={name} name={name} rules={rules}>
              <input />
            </FormItem>
          ))}
        </Form>
      ), { attachTo: document.body })

      first.value = 'third'
      await flushForm()
      await submit(wrapper)

      // The errors stay in registration order
      expect(onFinishFailed.mock.calls[0]![0].errorFields.map((field: any) => field.name)).toEqual([['second'], ['third']])
      const firstInput = wrapper.find('input').element
      expect(firstInput.id).toBe('third')
      expect(scrollIntoViewMock).toHaveBeenCalledTimes(1)
      expect(scrollIntoViewMock).toHaveBeenCalledWith(firstInput, expect.any(Object))
      expect(document.activeElement).toBe(firstInput)
    })

    it('skips invalid fields without a DOM node', async () => {
      const NoInput = () => null
      const model = reactive<Record<string, string>>({})
      const wrapper = mount(() => (
        <Form model={model} scrollToFirstError>
          <FormItem name="missing" rules={rules}>
            <NoInput />
          </FormItem>
          <FormItem name="visible" rules={rules}>
            <input />
          </FormItem>
        </Form>
      ), { attachTo: document.body })

      await submit(wrapper)

      expect(scrollIntoViewMock).toHaveBeenCalledTimes(1)
      expect(scrollIntoViewMock).toHaveBeenCalledWith(wrapper.find('input').element, expect.any(Object))
    })

    it.each(['hidden', 'collapse'] as const)('skips hidden items and visibility: %s without checkVisibility', async (visibility) => {
      const model = reactive<Record<string, string>>({})
      const wrapper = mount(() => (
        <Form model={model} scrollToFirstError>
          <FormItem name="none" hidden rules={rules}>
            <input />
          </FormItem>
          <FormItem name="invisible" style={{ visibility }} rules={rules}>
            <input />
          </FormItem>
          <FormItem name="visible" rules={rules}>
            <input />
          </FormItem>
        </Form>
      ), { attachTo: document.body })

      const visible = wrapper.find('#visible').element
      Object.defineProperty(wrapper.find('#none').element, 'checkVisibility', { value: undefined })
      // Both controls occupy space even though only one is visible.
      ;[wrapper.find('#invisible').element, visible].forEach((node) => {
        Object.defineProperty(node, 'checkVisibility', { value: undefined })
        Object.defineProperty(node, 'offsetParent', { value: wrapper.element })
      })

      await submit(wrapper)

      expect(scrollIntoViewMock).toHaveBeenCalledTimes(1)
      expect(scrollIntoViewMock).toHaveBeenCalledWith(visible, expect.any(Object))
    })

    it('uses checkVisibility when it is available', async () => {
      const model = reactive<Record<string, string>>({})
      const wrapper = mount(() => (
        <Form model={model} scrollToFirstError>
          <FormItem name="invisible" rules={rules}>
            <input />
          </FormItem>
          <FormItem name="visible" rules={rules}>
            <input />
          </FormItem>
        </Form>
      ), { attachTo: document.body })

      const visible = wrapper.find('#visible').element
      Object.defineProperty(wrapper.find('#invisible').element, 'checkVisibility', { value: () => false })
      Object.defineProperty(visible, 'checkVisibility', { value: () => true })

      await submit(wrapper)

      expect(scrollIntoViewMock).toHaveBeenCalledTimes(1)
      expect(scrollIntoViewMock).toHaveBeenCalledWith(visible, expect.any(Object))
    })

    it('falls back to DOM order when all invalid fields are hidden', async () => {
      const model = reactive<Record<string, string>>({})
      const show = ref(false)
      const wrapper = mount(() => (
        <Form model={model} scrollToFirstError>
          {show.value && (
            <FormItem key="inserted" name="inserted" hidden rules={rules}>
              <input />
            </FormItem>
          )}
          <FormItem key="existing" name="existing" hidden rules={rules}>
            <input />
          </FormItem>
        </Form>
      ), { attachTo: document.body })

      show.value = true
      await flushForm()
      await submit(wrapper)

      expect(scrollIntoViewMock).toHaveBeenCalledTimes(1)
      expect(scrollIntoViewMock).toHaveBeenCalledWith(wrapper.find('#inserted').element, expect.any(Object))
    })
  })

  // Forms without a `name` render the same id for the same field name
  describe('with another form that has the same field names', () => {
    const rules = [{ required: true }]

    function mountForms(fields: { first: string[], second: string[] }) {
      const second = ref<FormInstance>()
      const wrapper = mount(() => (
        <div>
          <Form class="first" model={{}}>
            {fields.first.map(name => <FormItem key={name} name={name} rules={rules}><input /></FormItem>)}
          </Form>
          <Form ref={second} class="second" model={{}} scrollToFirstError>
            {fields.second.map(name => <FormItem key={name} name={name} rules={rules}><input /></FormItem>)}
          </Form>
        </div>
      ), { attachTo: document.body })
      const getInput = (form: string, name: string) => wrapper.find(`form.${form} [id="${name}"]`).element as HTMLElement
      return { wrapper, second, getInput }
    }

    async function submitSecond(wrapper: ReturnType<typeof mount>) {
      await wrapper.find('form.second').trigger('submit')
      await flushForm()
    }

    function expectScrolledTo(node: Element) {
      expect(scrollIntoViewMock).toHaveBeenCalledTimes(1)
      expect(scrollIntoViewMock.mock.calls[0]![0]).toBe(node)
    }

    it('scrolls to the only invalid field of the submitted form', async () => {
      const { wrapper, getInput } = mountForms({ first: ['a'], second: ['a'] })
      await submitSecond(wrapper)

      expectScrolledTo(getInput('second', 'a'))
      expect(document.activeElement).toBe(getInput('second', 'a'))
    })

    it('compares the position of the fields in the submitted form', async () => {
      // In the whole document, `a` of the first form comes before `b`
      const { wrapper, getInput } = mountForms({ first: ['a'], second: ['b', 'a'] })
      await submitSecond(wrapper)

      expectScrolledTo(getInput('second', 'b'))
    })

    it('scrollToField and focusField stay in their own form', async () => {
      const { second, getInput } = mountForms({ first: ['a'], second: ['a'] })
      await flushForm()

      second.value!.scrollToField('a', { focus: false })
      expectScrolledTo(getInput('second', 'a'))
      expect(document.activeElement).not.toBe(getInput('second', 'a'))

      second.value!.focusField('a')
      expect(document.activeElement).toBe(getInput('second', 'a'))
    })

    it('finds names with characters that are special in a selector', async () => {
      const name = 'a"b\\c]\n#d.e:f'
      const { wrapper } = mountForms({ first: [name], second: [name] })
      await submitSecond(wrapper)

      expectScrolledTo(wrapper.find('form.second input').element)
    })

    it('scrolls to the inner control element, not to the root of the component', async () => {
      const wrapper = mount(() => (
        <div>
          <Form model={{}}><FormItem name="a"><Input /></FormItem></Form>
          <Form class="second" model={{}} scrollToFirstError>
            <FormItem name="a" rules={rules}><Input prefix="x" /></FormItem>
          </Form>
        </div>
      ), { attachTo: document.body })
      await submitSecond(wrapper)

      const input = wrapper.find('form.second input').element
      expectScrolledTo(input)
      expect(document.activeElement).toBe(input)
    })

    it('does not scroll to the other form when the own field has no DOM node', async () => {
      const NoInput = () => null
      const second = ref<FormInstance>()
      const wrapper = mount(() => (
        <div>
          <Form model={{}}><FormItem name="a"><input class="other" /></FormItem></Form>
          <Form ref={second} class="second" model={{}} scrollToFirstError>
            <FormItem name="a" rules={rules}><NoInput /></FormItem>
          </Form>
        </div>
      ), { attachTo: document.body })
      await submitSecond(wrapper)
      second.value!.focusField('a')

      expect(scrollIntoViewMock).not.toHaveBeenCalled()
      expect(document.activeElement).not.toBe(wrapper.find('.other').element)
    })

    it('finds a field that is rendered outside of the form element', async () => {
      const wrapper = mount(() => (
        <div>
          <Form model={{}}><FormItem name="a"><input /></FormItem></Form>
          <Form class="second" model={{}} scrollToFirstError>
            <Teleport to="body">
              <FormItem name="a" rules={rules}><input class="teleported" /></FormItem>
            </Teleport>
          </Form>
        </div>
      ), { attachTo: document.body })
      await submitSecond(wrapper)

      expectScrolledTo(document.querySelector('.teleported')!)
    })

    it('finds its own field when both forms render outside of their form element', async () => {
      const wrapper = mount(() => (
        <div>
          {['first', 'second'].map(name => (
            <Form key={name} class={name} model={{}} scrollToFirstError>
              <Teleport to="body">
                <FormItem name="a" rules={rules}><input class={`teleported-${name}`} /></FormItem>
              </Teleport>
            </Form>
          ))}
        </div>
      ), { attachTo: document.body })
      await submitSecond(wrapper)

      expectScrolledTo(document.querySelector('.teleported-second')!)
    })

    const Control = defineComponent({
      setup() {
        const { id } = Form.useInjectFormItemContext()
        return () => <input id={id.value} />
      },
    })

    it('finds a custom control next to other content in the item', async () => {
      const wrapper = mount(() => (
        <div>
          <Form model={{}}><FormItem name="a"><input /></FormItem></Form>
          <Form class="second" model={{}} scrollToFirstError>
            <FormItem name="a" rules={rules}>
              <Control />
              <span>unit</span>
            </FormItem>
          </Form>
        </div>
      ), { attachTo: document.body })
      await submitSecond(wrapper)

      expectScrolledTo(wrapper.find('form.second input').element)
    })

    it('finds a control that teleports its own content', async () => {
      const Teleported = defineComponent({
        inheritAttrs: false,
        setup: (_, { attrs }) => () => <Teleport to="body"><input {...attrs} class="teleported" /></Teleport>,
      })
      const wrapper = mount(() => (
        <div>
          <Form model={{}}><FormItem name="a"><input /></FormItem></Form>
          <Form class="second" model={{}} scrollToFirstError>
            <FormItem name="a" rules={rules}><Teleported /></FormItem>
          </Form>
        </div>
      ), { attachTo: document.body })
      await submitSecond(wrapper)

      expectScrolledTo(document.querySelector('.teleported')!)
    })

    it('scrolls in the outer form when a nested form comes first', async () => {
      const wrapper = mount(() => (
        <Form class="second" model={{}} scrollToFirstError>
          <Form model={{}}><FormItem name="a"><input class="inner" /></FormItem></Form>
          <FormItem name="a" rules={rules}><input class="outer" /></FormItem>
        </Form>
      ), { attachTo: document.body })
      await submitSecond(wrapper)

      expectScrolledTo(wrapper.find('.outer').element)
    })

    // A plain `form` element is not another Form
    it.each(['nested in the form', 'around a teleported item'])('finds a field in a native form element %s', async (place) => {
      const isNested = place === 'nested in the form'
      const target = document.createElement('form')
      document.body.appendChild(target)
      const item = () => (
        <FormItem name="a" rules={rules}>
          <Control />
          <span>unit</span>
        </FormItem>
      )
      const wrapper = mount(() => (
        <Form class="second" model={{}} scrollToFirstError>
          {isNested ? <form>{item()}</form> : <Teleport to={target}>{item()}</Teleport>}
        </Form>
      ), { attachTo: document.body })
      await submitSecond(wrapper)

      expectScrolledTo(document.getElementById('a')!)
      target.remove()
    })

    it('finds a field of a named form that is teleported into another form', async () => {
      const slot = document.createElement('div')
      const wrapper = mount(() => (
        <div>
          <Form class="first" model={{}} />
          <Form name="own" class="second" model={{}} scrollToFirstError>
            <Teleport to={slot}>
              <FormItem name="a" rules={rules}>
                <Control />
                <span>unit</span>
              </FormItem>
            </Teleport>
          </Form>
        </div>
      ), { attachTo: document.body })
      wrapper.find('form.first').element.appendChild(slot)
      await submitSecond(wrapper)

      expectScrolledTo(slot.querySelector('input')!)
    })

    it.each(['😀', 'x(1', 'x[1'])('finds the name %s', async (name) => {
      const { wrapper } = mountForms({ first: [name], second: [name] })
      await submitSecond(wrapper)

      expectScrolledTo(wrapper.find('form.second input').element)
    })
  })
})
