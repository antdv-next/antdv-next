import type { UploadFile } from '../interface'
import { enableAutoUnmount, flushPromises, mount } from '@vue/test-utils'
import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import { nextTick, ref, shallowRef } from 'vue'
import Upload from '..'

// Items show their progress bar after a delay, which must not run once the environment is gone
enableAutoUnmount(afterEach)

// The stubs render the items without their transition, which changes when Vue updates them
const realTransitions = { global: { stubs: { 'transition': false, 'transition-group': false } } }

function createImages(count: number): UploadFile[] {
  return Array.from({ length: count }, (_, i) => ({
    uid: `${i}`,
    name: `${i}.png`,
    status: 'done',
    originFileObj: new File([], `${i}.png`, { type: 'image/png' }) as any,
  }))
}

describe('upload list rendering', () => {
  it.each([false, true])('shows a generated thumbnail once it is ready (controlled=%s)', async (controlled) => {
    const files = createImages(2)
    const resolves: ((url: string) => void)[] = []
    const previewFile = () => new Promise<string>(resolve => resolves.push(resolve))
    const wrapper = mount(() => (
      <Upload
        listType="picture"
        previewFile={previewFile}
        {...(controlled ? { fileList: files } : { defaultFileList: files })}
      />
    ), realTransitions)
    const getThumbnails = () =>
      wrapper.findAll('.ant-upload-list-item-container').map(item => item.find('img').exists() ? item.find('img').attributes('src') : null)
    await flushPromises()
    expect(getThumbnails()).toEqual([null, null])

    resolves[1]!('data:image/png;base64,second')
    await flushPromises()
    expect(getThumbnails()).toEqual([null, 'data:image/png;base64,second'])

    resolves[0]!('data:image/png;base64,first')
    await flushPromises()
    expect(getThumbnails()).toEqual(['data:image/png;base64,first', 'data:image/png;base64,second'])
  })

  describe('items while one file makes progress', () => {
    const updates: Record<string, number> = {}
    const mixin = {
      updated(this: any) {
        const name = this.$options.name
        updates[name] = (updates[name] ?? 0) + 1
      },
    }
    const options = { global: { ...realTransitions.global, mixins: [mixin] } } as any

    const createUploading = (count: number): UploadFile[] =>
      Array.from({ length: count }, (_, i) => ({ uid: `${i}`, name: `file-${i}`, status: 'uploading', percent: 0 }))

    const setPercent = (files: UploadFile[], index: number, percent: number) =>
      files.map((file, i) => i === index ? { ...file, percent } : file)

    beforeEach(() => {
      Object.keys(updates).forEach(name => delete updates[name])
    })

    it('renders only the content of that file', async () => {
      const files = shallowRef(createUploading(10))
      const wrapper = mount(() => <Upload fileList={files.value} />, options)
      // The progress bar appears after a delay
      await new Promise(resolve => setTimeout(resolve, 350))
      const getBars = () => wrapper.findAll('[role="progressbar"]').map(bar => bar.attributes('aria-valuenow'))
      expect(getBars()).toEqual(Array.from({ length: 10 }).fill('0'))
      Object.keys(updates).forEach(name => delete updates[name])

      files.value = setPercent(files.value, 4, 50)
      await nextTick()
      expect(getBars()[4]).toBe('50')
      expect(updates.AButton).toBe(1)
      expect(updates.UploadListItemContent).toBe(1)
    })

    it('follows files that are mutated in place', async () => {
      const files = shallowRef(createUploading(3))
      const wrapper = mount(() => <Upload fileList={files.value} />, options)
      const getNames = () => wrapper.findAll('.ant-upload-list-item-name').map(name => name.text())
      files.value[1]!.name = 'renamed'
      files.value[2]!.url = 'https://example.com/file'
      files.value[2]!.linkProps = { download: 'a' }
      files.value = [...files.value]
      await nextTick()
      expect(getNames()).toEqual(['file-0', 'renamed', 'file-2'])
      expect(wrapper.find('a').attributes('download')).toBe('a')

      files.value[2]!.linkProps.download = 'b'
      files.value = [...files.value]
      await nextTick()
      expect(wrapper.find('a').attributes('download')).toBe('b')

      const reactiveFiles = ref(createUploading(2))
      const reactiveWrapper = mount(() => <Upload fileList={reactiveFiles.value} />, options)
      reactiveFiles.value[0]!.name = 'renamed'
      await nextTick()
      expect(reactiveWrapper.find('.ant-upload-list-item-name').text()).toBe('renamed')
    })

    it('runs custom content of every item again', async () => {
      const files = shallowRef(createUploading(2))
      let plain = 'a'
      const wrapper = mount(() => (
        <Upload fileList={files.value}>
          {{ iconRender: () => <i>{plain}</i>, itemRender: ({ originNode, fileList }: any) => (
            <>
              {originNode}
              <b>{fileList.map((file: UploadFile) => file.percent).join()}</b>
            </>
          ) }}
        </Upload>
      ), options)
      plain = 'b'
      files.value = setPercent(files.value, 1, 30)
      await nextTick()
      expect(wrapper.findAll('i').map(node => node.text())).toEqual(['b', 'b'])
      expect(wrapper.findAll('b').map(node => node.text())).toEqual(['0,30', '0,30'])
    })

    it('follows props that all items share', async () => {
      const files = createUploading(2)
      const disabled = ref(false)
      const showRemoveIcon = ref(true)
      const wrapper = mount(() => (
        <Upload
          fileList={files}
          disabled={disabled.value}
          locale={{ removeFile: disabled.value ? 'no' : 'yes' }}
          showUploadList={{ showRemoveIcon: showRemoveIcon.value }}
        />
      ), options)
      const getButtons = () => wrapper.findAll('.ant-upload-list-item-action').map(node => [node.attributes('title'), node.attributes('disabled')])
      expect(getButtons()).toEqual([['yes', undefined], ['yes', undefined]])
      disabled.value = true
      await nextTick()
      expect(getButtons()).toEqual([['no', ''], ['no', '']])
      showRemoveIcon.value = false
      await nextTick()
      expect(getButtons()).toEqual([])
    })
  })
})
