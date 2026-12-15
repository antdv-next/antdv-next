import { mount } from '@vue/test-utils'
import { afterEach, describe, expect, it } from 'vitest'
import { h, nextTick, ref } from 'vue'
import {
  AutoComplete,
  DirectoryTree,
  Image,
  Input,
  Mentions,
  MentionsOption,
  Select,
  SelectOptGroup,
  SelectOption,
  Tree,
} from '../../index'

async function flush() {
  await nextTick()
  await nextTick()
}

describe('options and nodes passed as children', () => {
  afterEach(() => {
    document.body.innerHTML = ''
  })

  it.each([
    ['Select', Select, '.ant-select-item-option', 'ant-select-item-option-disabled'],
    ['AutoComplete', AutoComplete, '.ant-select-item-option', 'ant-select-item-option-disabled'],
  ])('%s follows a changed label and disabled', async (_, Component: any, selector, disabledClass) => {
    const label = ref('first')
    const disabled = ref(false)
    const wrapper = mount(() => (
      <Component open>
        <SelectOption value="1" disabled={disabled.value}>{label.value}</SelectOption>
      </Component>
    ), { attachTo: document.body })
    await flush()
    expect(document.querySelector(selector)!.textContent).toBe('first')
    label.value = 'second'
    disabled.value = true
    await flush()
    const option = document.querySelector(selector)!
    expect(option.textContent).toBe('second')
    expect(option.classList.contains(disabledClass)).toBe(true)
    wrapper.unmount()
  })

  it.each([['Tree', Tree], ['DirectoryTree', DirectoryTree]])('%s follows a changed title and disabled', async (_, Component: any) => {
    const title = ref('first')
    const disabled = ref(false)
    const wrapper = mount(() => (
      <Component>
        <Tree.TreeNode key="1" title={title.value} disabled={disabled.value} />
      </Component>
    ))
    await flush()
    expect(wrapper.find('.ant-tree-title').text()).toBe('first')
    title.value = 'second'
    disabled.value = true
    await flush()
    expect(wrapper.find('.ant-tree-title').text()).toBe('second')
    expect(wrapper.find('.ant-tree-treenode-disabled').exists()).toBe(true)
  })

  it('SelectOptGroup keeps its options when its slot is compiled', async () => {
    // What a compiled template passes: slots as functions, flagged as stable
    const wrapper = mount(() => h(Select, { open: true }, {
      default: () => h(SelectOptGroup, { label: 'group' }, {
        default: () => h(SelectOption, { value: '1' }, { default: () => 'one', _: 1 }),
        _: 1,
      }),
      _: 1,
    }), { attachTo: document.body })
    await flush()
    expect([...document.querySelectorAll('.ant-select-item')].map(node => node.textContent)).toEqual(['group', 'one'])
    wrapper.unmount()
  })

  it('Mentions shows its option children', async () => {
    const wrapper = mount(() => (
      <Mentions>
        <MentionsOption value="one">one</MentionsOption>
      </Mentions>
    ), { attachTo: document.body })
    const textarea = wrapper.find('textarea')
    textarea.element.value = '@'
    textarea.element.setSelectionRange(1, 1)
    await textarea.trigger('input')
    const event = new KeyboardEvent('keyup', { key: '@', bubbles: true })
    Object.defineProperty(event, 'which', { value: 50 })
    textarea.element.dispatchEvent(event)
    await flush()
    expect(document.querySelector('.ant-mentions-dropdown-menu-item')?.textContent).toBe('one')
    wrapper.unmount()
  })

  it('Input clearIcon appears and follows its slot', async () => {
    const text = ref('')
    const wrapper = mount(() => {
      const current = text.value
      return <Input allowClear value="a" v-slots={current ? { clearIcon: () => <i class="mark">{current}</i> } : {}} />
    })
    await flush()
    expect(wrapper.find('.mark').exists()).toBe(false)
    for (const value of ['first', 'second']) {
      text.value = value
      await flush()
      expect(wrapper.find('.mark').text()).toBe(value)
    }
  })
  it('Image shows a placeholder that is added while loading', async () => {
    const on = ref(false)
    // jsdom takes an absolute path for a valid image, and never finishes loading it
    const wrapper = mount(() => <Image src="/a.png" v-slots={on.value ? { placeholder: () => <i class="mark">wait</i> } : {}} />)
    await flush()
    expect(wrapper.find('.mark').exists()).toBe(false)
    on.value = true
    await flush()
    expect(wrapper.find('.mark').text()).toBe('wait')
    await wrapper.find('img').trigger('load')
    expect(wrapper.find('.mark').exists()).toBe(false)
  })
})
