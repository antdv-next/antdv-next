import { describe, expect, it, vi } from 'vitest'
import { h } from 'vue'
import Image, { ImagePreviewGroup } from '..'
import ConfigProvider from '../../config-provider'
import rtlTest from '/@tests/shared/rtlTest'
import { flushPromises, mount } from '/@tests/utils'

describe('image string style', () => {
  it('applies a string style prop to the img node', () => {
    // Regression: a string `style` wrapped by useSemanticRootStyle used to be
    // spread un-normalized inside mergeStyles, producing numeric-indexed keys
    // that Vue's patchStyle rejects ("Failed to set an indexed property").
    const errSpy = vi.spyOn(console, 'error').mockImplementation(() => {})
    const wrapper = mount(Image, {
      props: {
        src: 'test_src',
        style: 'max-width: 100px; color: red',
      } as any,
    })
    const img = wrapper.find('img')
    expect(img.attributes('style')).toContain('max-width: 100px')
    expect(img.attributes('style')).toContain('color: red')
    expect(errSpy).not.toHaveBeenCalled()
    errSpy.mockRestore()
  })
})

const src = 'https://example.com/test.png'

describe('image', () => {
  rtlTest(() => h(Image, { src }))

  it('should render basic image', () => {
    const wrapper = mount(Image, {
      props: { src },
    })
    expect(wrapper.find('.ant-image').exists()).toBe(true)
    expect(wrapper.find('img').exists()).toBe(true)
    expect(wrapper.find('img').attributes('src')).toBe(src)
  })

  it('should render with width and height', () => {
    const wrapper = mount(Image, {
      props: { src, width: 200, height: 100 },
    })
    const img = wrapper.find('img')
    expect(img.attributes('width')).toBe('200')
    expect(img.attributes('height')).toBe('100')
  })

  it('should render with alt text', () => {
    const wrapper = mount(() => (
      <Image src={src} alt="Test Image" />
    ))
    // Debug: check what's rendered
    expect(wrapper.html()).toContain('Test Image')
  })

  it('should use fallback as img src when the image fails to load', async () => {
    const fallbackSrc = 'https://example.com/fallback.png'
    // A bare file name is treated as a failed load by @v-c/image in the test env.
    const wrapper = mount(Image, {
      props: { src: 'broken.png', fallback: fallbackSrc },
    })
    await flushPromises()
    expect(wrapper.find('img').attributes('src')).toBe(fallbackSrc)
  })

  it('should not treat slot content as the fallback URL', async () => {
    // Regression: `fallback` is a URL string; a slot VNode used to be forwarded
    // as-is and ended up as `src="[object Object]"`.
    const fallbackSrc = 'https://example.com/fallback.png'
    const wrapper = mount(Image, {
      props: { src: 'broken.png', fallback: fallbackSrc },
      slots: {
        fallback: () => h('img', { src: 'slot.png' }),
      } as any,
    })
    await flushPromises()
    expect(wrapper.find('img').attributes('src')).toBe(fallbackSrc)
  })

  it('should render placeholder via slot', () => {
    const wrapper = mount(Image, {
      props: { src },
      slots: {
        placeholder: () => h('div', { class: 'custom-placeholder' }, 'Loading...'),
      },
    })
    expect(wrapper.find('.custom-placeholder').exists()).toBe(true)
  })

  it('should disable preview when preview is false', () => {
    const wrapper = mount(Image, {
      props: { src, preview: false },
    })
    expect(wrapper.find('.ant-image').exists()).toBe(true)
    // When preview is disabled, cover overlay should not render
    expect(wrapper.find('.ant-image-cover').exists()).toBe(false)
  })

  it('should not throw when preview is disabled but imageRender slot is provided', () => {
    // Regression: the slot used to be assigned onto a `null` preview config,
    // throwing "Cannot set properties of null (setting 'imageRender')".
    const wrapper = mount(Image, {
      props: { src, preview: false },
      slots: {
        imageRender: () => h('img', { class: 'custom-preview-image' }),
      },
    })
    expect(wrapper.find('.ant-image').exists()).toBe(true)
  })

  it('should pass imageRender and cover slots through the preview config', async () => {
    const wrapper = mount(Image, {
      props: { src, preview: { open: true } },
      slots: {
        imageRender: () => h('img', { class: 'custom-preview-image' }),
        cover: () => h('div', { class: 'custom-cover' }, 'cover'),
      },
    })
    expect(wrapper.find('.custom-cover').exists()).toBe(true)
    await new Promise(resolve => setTimeout(resolve, 100))
    expect(document.querySelector('.custom-preview-image')).not.toBeNull()
    wrapper.unmount()
  })

  it('should pass actionsRender slot to the preview toolbar', async () => {
    const actionsRender = vi.fn((_originalNode: any, info: any) => h('div', { class: 'custom-actions' }, Object.keys(info.actions).join(',')))
    const wrapper = mount(Image, {
      props: { src, preview: { open: true } },
      slots: { actionsRender },
    })
    await new Promise(resolve => setTimeout(resolve, 100))
    expect(actionsRender).toHaveBeenCalledTimes(1)
    expect(actionsRender.mock.calls[0]![1].actions).toBeDefined()
    expect(document.querySelector('.custom-actions')).not.toBeNull()
    expect(document.querySelector('.ant-image-preview-actions')).toBeNull()
    wrapper.unmount()
  })

  it('should support preview config object', () => {
    const wrapper = mount(Image, {
      props: {
        src,
        preview: { src: 'https://example.com/large.png' },
      },
    })
    expect(wrapper.find('.ant-image').exists()).toBe(true)
  })

  it('should trigger error event on image error', async () => {
    const onError = vi.fn()
    const wrapper = mount(Image, {
      props: { src: 'broken.png', onError },
    })
    await wrapper.find('img').trigger('error')
    expect(onError).toHaveBeenCalled()
  })

  it('should trigger click event', async () => {
    const onClick = vi.fn()
    const wrapper = mount(Image, {
      props: { src, onClick, preview: false },
    })
    await wrapper.find('img').trigger('click')
    expect(onClick).toHaveBeenCalled()
  })

  it('should support rootClass', () => {
    const wrapper = mount(Image, {
      props: { src, rootClass: 'my-image' },
    })
    expect(wrapper.find('.my-image').exists()).toBe(true)
  })

  it('should match snapshot', () => {
    const wrapper = mount(() => (
      <Image src={src} width={200} alt="Test" />
    ))
    expect(wrapper.html()).toMatchSnapshot()
  })

  it('should match snapshot with preview disabled', () => {
    const wrapper = mount(() => (
      <Image src={src} preview={false} />
    ))
    expect(wrapper.html()).toMatchSnapshot()
  })
})

describe('image.PreviewGroup', () => {
  rtlTest(() => h(ImagePreviewGroup, null, {
    default: () => h(Image, { src }),
  }))

  it('should render PreviewGroup with children', () => {
    const wrapper = mount(ImagePreviewGroup, {
      slots: {
        default: () => [
          h(Image, { key: '1', src }),
          h(Image, { key: '2', src: 'https://example.com/test2.png' }),
        ],
      },
    })
    expect(wrapper.findAll('.ant-image').length).toBe(2)
  })

  it.each([
    ['a placeholder slot', () => <Image src={src} v-slots={{ placeholder: () => <span>loading</span> }} />],
    ['a preview object', () => <Image src={src} preview={{ movable: false }} />],
    ['a src that is new in every render', () => <Image src={`${src}?${Math.random()}`} />],
  ])('should not keep rendering with %s', async (_, renderImage) => {
    let renders = 0
    const wrapper = mount(() => (
      <ImagePreviewGroup>
        {{
          default: () => {
            renders += 1
            return renderImage()
          },
        }}
      </ImagePreviewGroup>
    ))
    await flushPromises()
    await wrapper.find('.ant-image').trigger('click')
    await flushPromises()
    expect(document.querySelector('.ant-image-preview')).toBeTruthy()
    expect(renders).toBe(1)
    wrapper.unmount()
  })

  it('should support preview config on group', () => {
    const wrapper = mount(ImagePreviewGroup, {
      props: {
        preview: { open: false },
      },
      slots: {
        default: () => h(Image, { src }),
      },
    })
    expect(wrapper.find('.ant-image').exists()).toBe(true)
  })

  it('should keep group preview open when clicking mask with mask.closable=false', async () => {
    const wrapper = mount(ImagePreviewGroup, {
      props: { preview: { mask: { closable: false } } },
      slots: {
        default: () => h(Image, { src }),
      },
    })
    await new Promise(resolve => setTimeout(resolve, 200))
    ;(wrapper.find('.ant-image').element as HTMLElement).click()
    await new Promise(resolve => setTimeout(resolve, 200))
    expect(document.querySelector('.ant-image-preview')).not.toBeNull()
    ;(document.querySelector('.ant-image-preview-mask') as HTMLElement).click()
    await new Promise(resolve => setTimeout(resolve, 500))
    expect(document.querySelector('.ant-image-preview')).not.toBeNull()
    wrapper.unmount()
  })

  it('should use RTL switch icons in preview config', async () => {
    const wrapper = mount(() => (
      <ConfigProvider direction="rtl">
        <ImagePreviewGroup preview={{ open: true }}>
          <Image src={src} />
          <Image src="https://example.com/test2.png" />
        </ImagePreviewGroup>
      </ConfigProvider>
    ))

    await new Promise(resolve => setTimeout(resolve, 100))

    expect(
      document.querySelector('.ant-image-preview-switch-prev .anticon-right'),
    ).not.toBeNull()
    expect(
      document.querySelector('.ant-image-preview-switch-next .anticon-left'),
    ).not.toBeNull()

    wrapper.unmount()
  })

  it('should disable preview when preview is false', () => {
    const wrapper = mount(ImagePreviewGroup, {
      props: { preview: false },
      slots: {
        default: () => h(Image, { src }),
      },
    })
    expect(wrapper.find('.ant-image').exists()).toBe(true)
  })

  it('should match snapshot', () => {
    const wrapper = mount(() => (
      <ImagePreviewGroup>
        <Image src={src} width={200} />
        <Image src="https://example.com/test2.png" width={200} />
      </ImagePreviewGroup>
    ))
    expect(wrapper.html()).toMatchSnapshot()
  })

  it('should support mask blur behavior', async () => {
    // 1. Default true mask has blur
    const wrapper = mount(Image, {
      props: {
        src,
        preview: { open: true, mask: true },
      },
    })
    await new Promise(resolve => setTimeout(resolve, 100))
    expect(document.querySelector('.ant-image-preview-mask-blur')).not.toBeNull()
    wrapper.unmount()

    // 2. mask=false should not have blur
    const wrapper2 = mount(Image, {
      props: {
        src,
        preview: { open: true, mask: false },
      },
    })
    await new Promise(resolve => setTimeout(resolve, 100))
    // wait for DOM to update
    expect(document.querySelector('.ant-image-preview-mask-blur')).toBeNull()
    wrapper2.unmount()

    // 3. Object mask can disable blur
    const wrapper3 = mount(Image, {
      props: {
        src,
        preview: { open: true, mask: { blur: false } },
      },
    })
    await new Promise(resolve => setTimeout(resolve, 100))
    expect(document.querySelector('.ant-image-preview-mask-blur')).toBeNull()
    wrapper3.unmount()
  })
  it('should keep preview open when clicking mask with mask.closable=false', async () => {
    const wrapper = mount(Image, {
      props: { src, preview: { mask: { closable: false } } },
    })
    ;(wrapper.find('.ant-image').element as HTMLElement).click()
    await new Promise(resolve => setTimeout(resolve, 200))
    expect(document.querySelector('.ant-image-preview')).not.toBeNull()
    ;(document.querySelector('.ant-image-preview-mask') as HTMLElement).click()
    await new Promise(resolve => setTimeout(resolve, 500))
    expect(document.querySelector('.ant-image-preview')).not.toBeNull()
    wrapper.unmount()
  })

  it('should forward preview.wheel to the preview image', async () => {
    async function zoomWithWheel(wheel?: boolean) {
      const wrapper = mount(Image, {
        props: {
          src,
          preview: { open: true, ...(wheel === undefined ? {} : { wheel }) },
        },
      })
      await new Promise(resolve => setTimeout(resolve, 100))

      const previewImg = document.querySelector('.ant-image-preview-img') as HTMLImageElement
      expect(previewImg).not.toBeNull()

      previewImg.dispatchEvent(new WheelEvent('wheel', { deltaY: -100, clientX: 0, clientY: 0 }))
      await new Promise(resolve => setTimeout(resolve, 100))

      const { transform } = previewImg.style
      wrapper.unmount()
      return transform
    }

    // default: wheel zoom enabled
    expect(await zoomWithWheel()).toContain('scale3d(1.5, 1.5, 1)')
    // explicitly enabled
    expect(await zoomWithWheel(true)).toContain('scale3d(1.5, 1.5, 1)')
    // disabled: scale must stay untouched
    expect(await zoomWithWheel(false)).toContain('scale3d(1, 1, 1)')
  })
})

// https://github.com/ant-design/ant-design/pull/60398
describe('image placeholder without src', () => {
  it('supports a list of nodes, zero and the slot', async () => {
    const wrapper = mount(Image, {
      props: { width: 100, height: 80, placeholder: [h('span', 'Loading'), ' preview'] } as any,
    })
    const root = wrapper.find('.ant-image')
    expect(root.text()).toBe('Loading preview')
    expect(root.attributes('style')).toContain('width: 100px')
    expect(root.attributes('style')).toContain('height: 80px')
    expect(root.attributes('aria-busy')).toBe('true')
    expect(wrapper.find('img').exists()).toBe(false)

    await wrapper.setProps({ placeholder: 0 } as any)
    expect(wrapper.find('.ant-image-placeholder').text()).toBe('0')
    expect(wrapper.find('img').exists()).toBe(false)

    const slotWrapper = mount(Image, { slots: { placeholder: () => h('em', 'From slot') } })
    expect(slotWrapper.find('.ant-image-placeholder em').text()).toBe('From slot')
    expect(slotWrapper.find('img').exists()).toBe(false)
  })

  it('renders the image once src is set', async () => {
    const wrapper = mount(Image, { props: { placeholder: 'Loading' } as any })
    expect(wrapper.find('img').exists()).toBe(false)

    await wrapper.setProps({ src } as any)
    expect(wrapper.find('img').attributes('src')).toBe(src)
    expect(wrapper.findAll('.ant-image')).toHaveLength(1)
  })

  it('keeps the class, semantic styles and data attributes', () => {
    const wrapper = mount(Image, {
      props: {
        placeholder: 'Loading',
        rootClass: 'custom-root',
        classes: { root: 'semantic-root' },
        styles: { root: { color: 'red' } },
      } as any,
      attrs: { 'class': 'custom-class', 'data-testid': 'image' },
    })
    const root = wrapper.find('[data-testid="image"]')
    expect(root.classes()).toEqual(expect.arrayContaining(['ant-image', 'custom-root', 'semantic-root', 'custom-class']))
    expect(root.attributes('style')).toContain('color: red')
  })

  it.each([undefined, null, false, '', true])('keeps the img node when placeholder is %s', (placeholder) => {
    const wrapper = mount(Image, { props: { placeholder } as any })
    expect(wrapper.find('img').exists()).toBe(true)
  })
})
