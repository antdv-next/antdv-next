import type { UploadProps } from '../interface'

import { mount } from '@vue/test-utils'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import Upload from '..'
import ConfigProvider from '../../config-provider'
import zhTW from '../../locale/zh_TW'
import { setup, teardown } from './mock'

const fileList: UploadProps['fileList'] = [
  {
    uid: 'report',
    name: 'report.pdf',
    status: 'done',
    url: '/report.pdf',
  },
]

describe('upload accessibility', () => {
  beforeEach(() => setup())
  afterEach(() => teardown())

  it.each<[string, Pick<UploadProps, 'type' | 'listType'>]>([
    ['select', {}],
    ['drag', { type: 'drag' }],
    ['picture-card', { listType: 'picture-card' }],
  ])('forwards focus events from the %s layout', async (_, uploadProps) => {
    const onFocus = vi.fn()

    const wrapper = mount({
      render: () => (
        <Upload {...uploadProps} onFocus={onFocus}>
          <button type="button">Upload trigger</button>
        </Upload>
      ),
    }, { attachTo: document.body })

    await wrapper.find('button').trigger('focusin')

    expect(onFocus).toHaveBeenCalledTimes(1)
    wrapper.unmount()
  })

  // https://github.com/ant-design/ant-design/pull/60430
  it.each(['Enter', ' '])('previews a file only once while holding "%s"', async (key) => {
    const onPreview = vi.fn()
    const wrapper = mount(Upload, {
      props: {
        defaultFileList: [{ uid: 'report', name: 'report.txt', status: 'done' }],
        onPreview,
      },
      attachTo: document.body,
    })

    const fileName = wrapper.get('[role="button"].ant-upload-list-item-name')
    await fileName.trigger('keydown', { key })
    const repeated = new KeyboardEvent('keydown', { key, repeat: true, bubbles: true, cancelable: true })
    fileName.element.dispatchEvent(repeated)
    expect(repeated.defaultPrevented).toBe(true)
    expect(onPreview).toHaveBeenCalledTimes(1)

    await fileName.trigger('keyup', { key })
    await fileName.trigger('keydown', { key })
    expect(onPreview).toHaveBeenCalledTimes(2)
    wrapper.unmount()
  })

  it('uses the merged locale for default file actions', () => {
    const wrapper = mount({
      render: () => (
        <Upload
          fileList={fileList}
          listType="picture-card"
          locale={{ removeFile: 'Localized remove' }}
          showUploadList={{ showDownloadIcon: true }}
        />
      ),
    })

    expect(wrapper.find('a[title="Preview file"]').attributes('aria-label')).toBe('Preview file')
    expect(wrapper.find('button[title="Download file"]').attributes('aria-label')).toBe('Download file')
    expect(wrapper.find('button[title="Localized remove"]').attributes('aria-label')).toBe('Localized remove')
  })

  it('keeps localized action names when custom icons have their own names', () => {
    const wrapper = mount({
      render: () => (
        <ConfigProvider locale={zhTW}>
          <Upload
            fileList={fileList}
            listType="picture-card"
            showUploadList={{
              showDownloadIcon: true,
              removeIcon: () => <span role="img" aria-label="Remove icon" />,
              previewIcon: () => <span role="img" aria-label="Preview icon" />,
              downloadIcon: () => <span role="img" aria-label="Download icon" />,
            }}
          />
        </ConfigProvider>
      ),
    })

    expect(wrapper.find('button[aria-label="移除檔案"]').attributes('title')).toBe('移除檔案')
    expect(wrapper.find('a[aria-label="預覽檔案"]').attributes('title')).toBe('預覽檔案')
    expect(wrapper.find('button[aria-label="下載檔案"]').attributes('title')).toBe('下載檔案')
  })

  it('keeps the icon fallback when an action locale is empty', () => {
    const wrapper = mount({
      render: () => (
        <Upload
          fileList={fileList}
          listType="picture-card"
          locale={{ removeFile: '', previewFile: '' }}
        />
      ),
    })

    const removeButton = wrapper.find('.ant-upload-list-item-actions button')
    const previewLink = wrapper.find('.ant-upload-list-item-actions a')
    expect(removeButton.exists()).toBe(true)
    expect(previewLink.exists()).toBe(true)
    expect(removeButton.attributes('aria-label')).toBeUndefined()
    expect(previewLink.attributes('aria-label')).toBeUndefined()
    expect(removeButton.find('.anticon-delete').exists()).toBe(true)
    expect(previewLink.find('.anticon-eye').exists()).toBe(true)
  })
})
