import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { ref } from 'vue'
import Slider from '..'
import { mount, waitFakeTimer } from '/@tests/utils'

describe('slider range tooltip align', () => {
  beforeEach(() => {
    vi.useFakeTimers()
  })

  afterEach(() => {
    vi.restoreAllMocks()
    vi.useRealTimers()
    document.body.innerHTML = ''
  })

  // https://github.com/ant-design/ant-design/pull/60446
  it('follows the handle when the formatter returns the same content', async () => {
    // Each percent of the slider is 10px wide
    vi.spyOn(HTMLElement.prototype, 'getBoundingClientRect').mockImplementation(function (this: HTMLElement) {
      const isHandle = this.classList.contains('ant-slider-handle')
      const x = isHandle ? Number.parseFloat(this.style.left) * 10 : 0
      return { x, y: 100, left: x, top: 100, right: x + 10, bottom: 110, width: 10, height: 10 } as DOMRect
    })

    const value = ref([10, 90])
    const wrapper = mount(() => (
      <Slider range value={value.value} tooltip={{ formatter: () => 'fixed' }} />
    ), { attachTo: document.body })
    const getTooltipLeft = () => Number.parseFloat(document.querySelector<HTMLElement>('.ant-tooltip')!.style.left)

    await wrapper.find('.ant-slider-handle').trigger('focus')
    await waitFakeTimer()
    const originLeft = getTooltipLeft()

    value.value = [40, 90]
    await waitFakeTimer()
    expect(getTooltipLeft() - originLeft).toBe(300)

    wrapper.unmount()
  })
})
