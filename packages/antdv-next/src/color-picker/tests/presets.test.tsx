import { afterEach, describe, expect, it } from 'vitest'
import { defineComponent, h, nextTick } from 'vue'
import ColorPicker from '..'
import { mount } from '/@tests/utils'

const presets = [{ label: 'red', colors: ['#f5222d', '#ff4d4f'] }]

function getPresetBlocks() {
  return Array.from(document.querySelectorAll<HTMLElement>('.ant-color-picker-presets-color'))
}

// Preset colors are rendered by `@v-c/color-picker` as `<button><span /></button>`.
// Without the button reset and `display: block`, the inline `<span>` collapses
// to 0x0 and only the transparent checkerboard of the block stays visible.
function expectPresetBlocksFilled() {
  const blocks = getPresetBlocks()
  expect(blocks).toHaveLength(2)

  blocks.forEach((block) => {
    expect(block.tagName).toBe('BUTTON')
    const blockStyle = getComputedStyle(block)
    expect(blockStyle.appearance).toBe('none')
    expect(blockStyle.padding).toBe('0px')
    expect(blockStyle.backgroundColor).toBe('rgba(0, 0, 0, 0)')

    const inner = block.querySelector<HTMLElement>('.ant-color-picker-color-block-inner')!
    expect(inner.tagName).toBe('SPAN')
    expect(getComputedStyle(inner).display).toBe('block')
  })

  expect(blocks.map(block => block.querySelector<HTMLElement>('.ant-color-picker-color-block-inner')!.style.background))
    .toEqual(['rgb(245, 34, 45)', 'rgb(255, 77, 79)'])
}

describe('color-picker presets', () => {
  afterEach(() => {
    document.body.innerHTML = ''
  })

  it('fills preset color blocks', async () => {
    mount(ColorPicker, {
      attachTo: document.body,
      props: { open: true, presets },
    })
    await nextTick()

    expectPresetBlocksFilled()
  })

  it('fills preset color blocks rendered by panelRender extra components', async () => {
    mount(defineComponent(() => () => (
      <ColorPicker open presets={presets}>
        {{
          panelRender: ({ extra }: any) => (
            <div class="custom-panel">
              {h(extra.components.Presets)}
              {h(extra.components.Picker)}
            </div>
          ),
        }}
      </ColorPicker>
    )), { attachTo: document.body })
    await nextTick()

    expect(document.querySelector('.custom-panel .ant-color-picker-presets')).toBeTruthy()
    expectPresetBlocksFilled()
  })

  it('renders function label by invoking it instead of printing its source', async () => {
    mount(ColorPicker, {
      attachTo: document.body,
      props: {
        open: true,
        presets: [{ label: () => h('b', 'preset label'), colors: ['#f5222d'] }],
      },
    })
    await nextTick()

    const label = document.querySelector<HTMLElement>('.ant-color-picker-presets-label')!
    expect(label.querySelector('b')).toBeTruthy()
    expect(label.textContent).toBe('preset label')
  })

  it('shows a focus outline on keyboard focused preset colors', async () => {
    mount(ColorPicker, {
      attachTo: document.body,
      props: { open: true, presets },
    })
    await nextTick()

    const css = Array.from(document.querySelectorAll('style')).map(style => style.innerHTML).join('\n')
    const focusRule = css.match(/\.ant-color-picker-presets-color:focus-visible\{([^}]*)\}/)?.[1]
    expect(focusRule).toContain('outline:')
    expect(focusRule).toContain('outline-offset:1px')
  })
})
