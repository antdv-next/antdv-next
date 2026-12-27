import type { FormItemContext } from '..'
import { mount as rawMount } from '@vue/test-utils'
import { afterEach, beforeEach, describe, expect, expectTypeOf, it, vi } from 'vitest'
import { createSSRApp, defineComponent, h, KeepAlive, nextTick, onUpdated, reactive, ref } from 'vue'
import { renderToString } from 'vue/server-renderer'
import Form, { FormItem, useInjectFormItemContext } from '..'
import Card from '../../card'
import Checkbox from '../../checkbox'
import * as antdv from '../../index'
import Input from '../../input'
import { mount } from '/@tests/utils'

vi.mock('scroll-into-view-if-needed', () => ({ default: vi.fn() }))

const onChange = (emit: any) => (e: Event) => emit('update:value', (e.target as HTMLInputElement).value)

/** The focusable element is not the root */
const Wrapped = defineComponent({
  props: { value: String },
  emits: ['update:value'],
  setup(props, { emit }) {
    const { id, onFieldBlur, onFieldFocus } = useInjectFormItemContext()
    return () => (
      <span class="wrapped">
        <input id={id.value} value={props.value} onInput={onChange(emit)} onBlur={onFieldBlur} onFocus={onFieldFocus} />
      </span>
    )
  },
})

/** The focusable element is the root, so it also gets the attributes of the FormItem */
const Root = defineComponent({
  props: { value: String },
  emits: ['update:value'],
  setup(props, { emit }) {
    const { id, onFieldBlur } = useInjectFormItemContext()
    return () => <input id={id.value} value={props.value} onInput={onChange(emit)} onBlur={onFieldBlur} />
  },
})

/** Takes the id as a prop and only uses the events of the context */
const IdProp = defineComponent({
  props: { value: String, id: String },
  setup(props) {
    const { onFieldBlur } = useInjectFormItemContext()
    return () => <span><input id={props.id} value={props.value} onBlur={onFieldBlur} /></span>
  },
})

const idProps = { props: { id: String } }
const idSetup = {
  setup(props: { id?: string }) {
    const { onFieldBlur } = useInjectFormItemContext()
    return () => <span><input id={props.id} onBlur={onFieldBlur} /></span>
  },
}
const Extended = { extends: idProps, ...idSetup } as any
const Mixed = { mixins: [idProps], ...idSetup } as any
/** Passes the id on as an attribute */
const Wrapper = defineComponent(() => () => <IdProp />)

/** Renders the id it gets as a prop, and reads the one of the context for something else */
const IdPropAndContext = {
  extends: idProps,
  setup(props: { id?: string }) {
    const { id } = useInjectFormItemContext()
    return () => <span><input id={props.id} aria-details={`${id.value}_details`} /></span>
  },
} as any

/** Prefers its own id */
const OwnId = defineComponent({
  props: { id: String },
  setup(props) {
    const { id } = useInjectFormItemContext()
    return () => <span><input id={props.id ?? id.value} /></span>
  },
})

const required = [{ required: true, message: 'REQUIRED' }]

async function flush() {
  await nextTick()
  await vi.advanceTimersByTimeAsync(100)
}

function sameId(id: string) {
  return document.querySelectorAll(`[id="${id}"]`).length
}

describe('useInjectFormItemContext', () => {
  beforeEach(() => {
    vi.useFakeTimers()
  })

  afterEach(() => {
    vi.useRealTimers()
    document.body.innerHTML = ''
  })

  it('is exported like in ant-design-vue', () => {
    expect(antdv.useInjectFormItemContext).toBe(useInjectFormItemContext)
    expect(antdv.Form.useInjectFormItemContext).toBe(useInjectFormItemContext)
    expectTypeOf(useInjectFormItemContext).returns.toEqualTypeOf<FormItemContext>()
    expectTypeOf<FormItemContext['id']['value']>().toEqualTypeOf<string | undefined>()
  })

  describe('label', () => {
    const cases: Record<string, () => any> = {
      'direct child': () => <Wrapped />,
      'focusable root': () => <Root />,
      'nested in an element': () => <div><Wrapped /></div>,
      'nested in an element with an id': () => <div id="own"><Wrapped /></div>,
      'nested in a component with an id prop': () => <Card><Wrapped /></Card>,
      'next to other children': () => [<Wrapped />, <b>unit</b>],
      'id as a prop': () => <IdProp />,
      'id as a prop of extends': () => <Extended />,
      'id as a prop of a mixin': () => <Mixed />,
      'id as a prop behind a wrapper': () => <Wrapper />,
      'id as a prop and read from the context': () => <IdPropAndContext />,
      'id as an optional prop': () => <OwnId />,
      'id as an optional prop, nested in an element': () => <div><OwnId /></div>,
    }

    Object.entries(cases).forEach(([name, child]) => {
      it(`points at the control: ${name}`, async () => {
        const wrapper = mount(() => (
          <Form name="form" model={{ field: '' }}>
            <FormItem name="field" label="Field">{child()}</FormItem>
          </Form>
        ), { attachTo: document.body })
        await flush()

        const label = wrapper.find('label').element as HTMLLabelElement
        expect(label.control).toBe(wrapper.find('input').element)
        expect(sameId('form_field')).toBe(1)
        wrapper.unmount()
      })
    })

    it('keeps the id of the child itself', async () => {
      const wrapper = mount(() => (
        <Form model={{ field: '' }}>
          <FormItem name="field"><div id="own"><Wrapped /></div></FormItem>
        </Form>
      ))
      await flush()
      expect(wrapper.find('#own .wrapped').exists()).toBe(true)
      wrapper.unmount()
    })

    it('follows the name of the FormItem', async () => {
      const name = ref('a')
      const wrapper = mount(() => (
        <Form name="form" model={{ a: '', b: '' }}>
          <FormItem name={name.value} label="Field"><div><Wrapped /></div></FormItem>
        </Form>
      ), { attachTo: document.body })
      await flush()
      expect(wrapper.find('input').attributes('id')).toBe('form_a')

      name.value = 'b'
      await flush()
      expect(wrapper.find('input').attributes('id')).toBe('form_b')
      expect((wrapper.find('label').element as HTMLLabelElement).control).toBe(wrapper.find('input').element)
      wrapper.unmount()
    })

    it('points at the id that is set on the control', async () => {
      const wrapper = mount(() => (
        <Form name="form" model={{ field: '' }}>
          <FormItem name="field" label="Field"><OwnId id="own" /></FormItem>
        </Form>
      ), { attachTo: document.body })
      await flush()
      const input = wrapper.find('input').element
      expect(input.id).toBe('own')
      expect((wrapper.find('label').element as HTMLLabelElement).control).toBe(input)
      wrapper.unmount()
    })

    it('keeps the id prop of the control when the name is set later', async () => {
      const name = ref<string>()
      const wrapper = mount(() => (
        <Form name="form" model={{ field: '' }}>
          <FormItem name={name.value} label="Field"><IdPropAndContext /></FormItem>
        </Form>
      ), { attachTo: document.body })
      await flush()
      name.value = 'field'
      await flush()
      expect(wrapper.find('input').attributes('id')).toBe('form_field')
      wrapper.unmount()
    })

    it('leaves the id to the child when the control does not read it', async () => {
      const Events = defineComponent(() => {
        const { id: _id, onFieldBlur } = useInjectFormItemContext()
        return () => <input onBlur={onFieldBlur} />
      })
      const wrapper = mount(() => (
        <Form name="form" model={{ field: '' }}>
          <FormItem name="field" label="Field"><Events /></FormItem>
        </Form>
      ), { attachTo: document.body })
      await flush()
      expect((wrapper.find('label').element as HTMLLabelElement).control).toBe(wrapper.find('input').element)
      wrapper.unmount()
    })

    it('leaves the id of the control alone without a name', async () => {
      const Control = defineComponent(() => {
        const { id } = useInjectFormItemContext()
        return () => <input id={id.value ?? 'own'} />
      })
      const wrapper = mount(() => <Form><FormItem><Control /></FormItem></Form>)
      await flush()
      expect(wrapper.find('input').attributes('id')).toBe('own')
      wrapper.unmount()
    })

    it('moves the id when the control starts to render it', async () => {
      const open = ref(false)
      const Panel = defineComponent((_, { slots }) => () => <div>{open.value && slots.default?.()}</div>)
      // The slot is rendered by the panel, the control itself does not update
      const updated = vi.fn()
      const Control = defineComponent(() => {
        const { id } = useInjectFormItemContext()
        onUpdated(updated)
        return () => <span><Panel>{{ default: () => <input id={id.value} /> }}</Panel></span>
      })
      const wrapper = mount(() => (
        <Form name="form" model={{ field: '' }}>
          <FormItem name="field" label="Field"><div><Control /></div></FormItem>
        </Form>
      ), { attachTo: document.body })
      await flush()
      expect(updated).not.toHaveBeenCalled()

      open.value = true
      await flush()
      expect((wrapper.find('label').element as HTMLLabelElement).control).toBe(wrapper.find('input').element)
      expect(sameId('form_field')).toBe(1)
      wrapper.unmount()
    })

    it('gives the id back only when the last control is gone', async () => {
      const count = ref(2)
      const wrapper = mount(() => (
        <Form name="form" model={{ field: '' }}>
          <FormItem name="field">
            <div class="child">{Array.from({ length: count.value }, (_, i) => <Wrapped key={i} />)}</div>
          </FormItem>
        </Form>
      ))
      for (const [value, id] of [[2, undefined], [1, undefined], [0, 'form_field'], [1, undefined]] as const) {
        count.value = value
        await flush()
        expect(wrapper.find('.child').attributes('id')).toBe(id)
      }
      wrapper.unmount()
    })

    it('gives the id back while the control is kept alive', async () => {
      const custom = ref(true)
      const wrapper = mount(() => (
        <Form name="form" model={{ field: '' }}>
          <FormItem name="field">
            <div class="child"><KeepAlive>{custom.value ? <Wrapped /> : <i />}</KeepAlive></div>
          </FormItem>
        </Form>
      ))
      for (const [value, id] of [[true, undefined], [false, 'form_field'], [true, undefined]] as const) {
        custom.value = value
        await flush()
        expect(wrapper.find('.child').attributes('id')).toBe(id)
      }
      wrapper.unmount()
    })

    it('gives the id back to the child when the control is gone', async () => {
      const custom = ref(true)
      const wrapper = mount(() => (
        <Form name="form" model={{ field: '' }}>
          <FormItem name="field">{custom.value ? <Wrapped key="custom" /> : <Input key="input" />}</FormItem>
        </Form>
      ), { attachTo: document.body })
      for (const value of [false, true, false]) {
        custom.value = value
        await flush()
        expect(wrapper.find('input').attributes('id')).toBe('form_field')
        expect(sameId('form_field')).toBe(1)
      }
      wrapper.unmount()
    })
  })

  describe('validation', () => {
    it('runs the blur, focus and change rules of a nested control', async () => {
      for (const trigger of ['blur', 'focus', 'input'] as const) {
        const model = reactive({ field: 'x' })
        const wrapper = mount(() => (
          <Form model={model}>
            <FormItem name="field" rules={required} validateTrigger={trigger === 'input' ? 'change' : trigger}>
              <div><Wrapped v-model:value={model.field} /></div>
            </FormItem>
          </Form>
        ))
        if (trigger === 'input') {
          await wrapper.find('input').setValue('')
        }
        else {
          model.field = ''
          await flush()
          expect(wrapper.text()).not.toContain('REQUIRED')
          await wrapper.find('input').trigger(trigger)
        }
        await flush()
        expect(wrapper.text()).toContain('REQUIRED')
        wrapper.unmount()
      }
    })

    it('runs the blur rules once when the event also reaches the FormItem', async () => {
      const validator = vi.fn(async () => {})
      const wrapper = mount(() => (
        <Form model={{ field: '' }}>
          <FormItem name="field" rules={[{ validator }]} validateTrigger="blur"><Root /></FormItem>
        </Form>
      ))
      for (const times of [1, 2]) {
        await wrapper.find('input').trigger('blur')
        await flush()
        expect(validator).toHaveBeenCalledTimes(times)
      }
      wrapper.unmount()
    })

    it('ignores events the rules do not listen to', async () => {
      const wrapper = mount(() => (
        <Form model={{ field: '' }}>
          <FormItem name="field" rules={required}><div><Wrapped /></div></FormItem>
        </Form>
      ))
      await wrapper.find('input').trigger('blur')
      await flush()
      expect(wrapper.text()).not.toContain('REQUIRED')
      wrapper.unmount()
    })

    it('marks the field as touched and clears the result', async () => {
      let context!: FormItemContext
      const Control = defineComponent(() => {
        context = useInjectFormItemContext()
        return () => <i />
      })
      const formRef = ref<any>()
      const wrapper = mount(() => (
        <Form ref={formRef} model={{ field: '' }}>
          <FormItem name="field" rules={required} validateTrigger="blur"><Control /></FormItem>
        </Form>
      ))
      expect(formRef.value.isFieldTouched('field')).toBe(false)
      context.onFieldBlur()
      await flush()
      expect(formRef.value.isFieldTouched('field')).toBe(true)
      expect(formRef.value.getFieldError('field')).toEqual(['REQUIRED'])

      context.clearValidate()
      await flush()
      expect(formRef.value.getFieldError('field')).toEqual([])
      wrapper.unmount()
    })

    // The FormItem watches the value, but not changes inside of it
    it('validates a value that was changed in place with onFieldChange', async () => {
      const model = reactive({ tags: ['a'] })
      let context!: FormItemContext
      const Control = defineComponent(() => {
        context = useInjectFormItemContext()
        return () => <i />
      })
      const wrapper = mount(() => (
        <Form model={model}>
          <FormItem
            name="tags"
            rules={[{ validator: async (_: any, value: string[]) => {
              if (!value.length)
                throw new Error('EMPTY')
            } }]}
          >
            <Control />
          </FormItem>
        </Form>
      ))
      model.tags.pop()
      await flush()
      expect(wrapper.text()).not.toContain('EMPTY')
      context.onFieldChange()
      await flush()
      expect(wrapper.text()).toContain('EMPTY')
      wrapper.unmount()
    })

    it('reports once when the value and onFieldChange both trigger', async () => {
      const Control = defineComponent({
        props: { value: String },
        emits: ['update:value'],
        setup(_, { emit }) {
          const { onFieldChange } = useInjectFormItemContext()
          const onInput = (e: Event) => {
            onChange(emit)(e)
            onFieldChange()
          }
          return () => <span><input onInput={onInput} /></span>
        },
      })
      const model = reactive({ field: '' })
      const onValidate = vi.fn()
      const wrapper = mount(() => (
        <Form model={model} onValidate={onValidate}>
          <FormItem
            name="field"
            rules={[{ validator: async (_: any, value: string) => {
              if (value !== 'ok')
                throw new Error('BAD')
            } }]}
          >
            <Control v-model:value={model.field} />
          </FormItem>
        </Form>
      ))
      await wrapper.find('input').setValue('ok')
      await flush()
      expect(onValidate).toHaveBeenCalledTimes(1)
      expect(onValidate).toHaveBeenCalledWith(['field'], true, null)
      wrapper.unmount()
    })
  })

  describe('scope', () => {
    it('does nothing outside of a FormItem', async () => {
      const wrapper = mount(Wrapped)
      expect(wrapper.find('input').attributes('id')).toBeUndefined()
      await wrapper.find('input').trigger('focus')
      await wrapper.find('input').trigger('blur')
      wrapper.unmount()
    })

    it('uses the closest FormItem', async () => {
      const wrapper = mount(() => (
        <Form name="form" model={{ outer: '', inner: '' }}>
          <FormItem name="outer" rules={required} validateTrigger="blur">
            <Wrapped class="outer" />
            <FormItem name="inner" rules={required} validateTrigger="blur"><div><Wrapped class="inner" /></div></FormItem>
          </FormItem>
        </Form>
      ), { attachTo: document.body })
      await flush()
      expect(wrapper.find('.outer input').attributes('id')).toBe('form_outer')
      expect(wrapper.find('.inner input').attributes('id')).toBe('form_inner')

      await wrapper.find('.inner input').trigger('blur')
      await flush()
      expect(document.querySelector('#form_inner_help')?.textContent).toContain('REQUIRED')
      expect(document.querySelector('#form_outer_help')).toBeNull()
      wrapper.unmount()
    })

    it('hides the FormItem from the components inside of the control', async () => {
      const Control = defineComponent(() => {
        useInjectFormItemContext()
        return () => (
          <div>
            <Checkbox />
            <Wrapped />
          </div>
        )
      })
      const wrapper = mount(() => (
        <Form name="form" model={{ field: '' }}>
          <FormItem name="field" rules={required} validateTrigger="blur"><Control /></FormItem>
        </Form>
      ))
      expect(wrapper.find('.wrapped input').attributes('id')).toBeUndefined()
      await wrapper.find('.ant-checkbox-input').trigger('blur')
      await wrapper.find('.wrapped input').trigger('blur')
      await flush()
      expect(wrapper.text()).not.toContain('REQUIRED')
      wrapper.unmount()
    })
  })

  it('scrolls to the control instead of the element around it', async () => {
    const formRef = ref<any>()
    const wrapper = mount(() => (
      <Form ref={formRef} name="form" model={{ field: '' }}>
        <FormItem name="field"><div><Wrapped /></div></FormItem>
      </Form>
    ), { attachTo: document.body })
    await flush()
    const input = wrapper.find('input').element
    const focus = vi.spyOn(input, 'focus')
    formRef.value.scrollToField('field', { focus: true })
    expect(focus).toHaveBeenCalled()
    wrapper.unmount()
  })

  it('hydrates without a mismatch', async () => {
    vi.useRealTimers()
    const App = () => h(Form, { name: 'form', model: { field: '' } } as any, () => (
      <FormItem name="field" label="Field"><div><Wrapped /></div></FormItem>
    ))
    const html = await renderToString(createSSRApp({ render: App }))
    const container = document.createElement('div')
    container.innerHTML = html
    document.body.appendChild(container)

    const error = vi.spyOn(console, 'error').mockImplementation(() => {})
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => {})
    const app = createSSRApp({ render: App })
    app.mount(container)
    await nextTick()
    const messages = [...error.mock.calls, ...warn.mock.calls].flat().join(' ')
    expect(messages).not.toMatch(/hydration/i)
    expect(container.querySelector('label')!.control).toBe(container.querySelector('input'))
    app.unmount()
    error.mockRestore()
    warn.mockRestore()
  })

  // Only controls that call the hook change where the id goes
  it('leaves other controls unchanged', async () => {
    const Plain = defineComponent(() => () => <span class="plain"><input /></span>)
    const wrapper = rawMount(() => (
      <Form name="form" model={{ a: '', b: '', c: '' }}>
        <FormItem name="a"><Input /></FormItem>
        <FormItem name="b"><div class="element"><Input /></div></FormItem>
        <FormItem name="c"><Plain /></FormItem>
      </Form>
    ))
    await flush()
    expect(wrapper.find('input').attributes('id')).toBe('form_a')
    expect(wrapper.find('.element').attributes('id')).toBe('form_b')
    expect(wrapper.find('.plain').attributes('id')).toBe('form_c')
    wrapper.unmount()
  })
})
