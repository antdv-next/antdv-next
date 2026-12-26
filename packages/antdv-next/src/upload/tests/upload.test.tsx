import type { PropType } from 'vue'
import type { UploadChangeParam, UploadFile } from '../interface'

import process from 'node:process'
import { setImmediate } from 'node:timers'
import { mount } from '@vue/test-utils'
import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest'
import { defineComponent, nextTick, ref } from 'vue'
import Upload from '..'
import { resetWarned } from '../../_util/warning'
import ConfigProvider from '../../config-provider'
import { setup, teardown } from './mock'
import mountTest from '/@tests/shared/mountTest'
import rtlTest from '/@tests/shared/rtlTest'

// Captured before fake timers are installed
const nextNodeTurn = setImmediate

async function waitFakeTimer() {
  for (let i = 0; i < 10; i++) {
    vi.advanceTimersByTime(200)
    await nextTick()
  }
}

function mountControlledUpload(
  customRequest: (options: any) => void,
  onChange?: (info: UploadChangeParam) => void,
) {
  const fileList = ref<UploadFile[]>([])
  const wrapper = mount({
    render: () => (
      <Upload
        action=""
        fileList={fileList.value}
        {...{
          'onUpdate:fileList': (list: UploadFile[]) => {
            fileList.value = list
          },
        }}
        customRequest={customRequest}
        beforeUpload={() => true}
        onChange={onChange}
      >
        <button type="button">upload</button>
      </Upload>
    ),
  })
  return { wrapper, fileList }
}

async function pickFile(wrapper: ReturnType<typeof mount>, name = 'foo.png') {
  const input = wrapper.find('input').element as HTMLInputElement
  Object.defineProperty(input, 'files', {
    value: [{ name }],
    writable: true,
  })
  await wrapper.find('input').trigger('change')
}

describe('upload', () => {
  mountTest(Upload)
  rtlTest(Upload)

  beforeAll(() => {
    vi.useFakeTimers()
  })
  beforeEach(() => setup())
  afterEach(() => {
    vi.clearAllTimers()
    return teardown()
  })
  afterAll(() => {
    vi.useRealTimers()
  })

  it('return promise in beforeUpload', async () => {
    const data = vi.fn()
    const done = vi.fn()
    const props = {
      action: 'http://upload.com',
      beforeUpload: () =>
        new Promise<string>((resolve) => {
          setTimeout(() => resolve('success'), 100)
        }),
      data,
      onChange: ({ file }: any) => {
        if (file.status !== 'uploading') {
          expect(data).toHaveBeenCalled()
          done()
        }
      },
    }

    const wrapper = mount({
      render: () => (
        <Upload {...props}>
          <button type="button">upload</button>
        </Upload>
      ),
    })

    const input = wrapper.find('input').element as HTMLInputElement
    Object.defineProperty(input, 'files', {
      value: [{ name: 'foo.png' }],
      writable: true,
    })

    await wrapper.find('input').trigger('change')

    await waitFakeTimer()
    expect(done).toHaveBeenCalled()
  })

  // https://github.com/ant-design/ant-design/pull/59925
  it('only reports the retained file when a batch replaces a single file', async () => {
    const onChange = vi.fn()
    const wrapper = mount({
      render: () => (
        <Upload multiple maxCount={1} beforeUpload={() => false} onChange={onChange}>
          <button type="button">upload</button>
        </Upload>
      ),
    })

    const input = wrapper.find('input').element as HTMLInputElement
    Object.defineProperty(input, 'files', {
      value: [new File(['a'], 'first.txt'), new File(['b'], 'last.txt')],
      writable: true,
    })

    await wrapper.find('input').trigger('change')
    await waitFakeTimer()

    expect(onChange).toHaveBeenCalledTimes(1)
    const info = onChange.mock.calls[0]![0] as UploadChangeParam
    expect(info.file.name).toBe('last.txt')
    expect(info.fileList.map(f => f.name)).toEqual(['last.txt'])
  })

  it('beforeUpload can be falsy', async () => {
    const done = vi.fn()
    const props = {
      action: 'http://upload.com',
      beforeUpload: () => false,
      onChange: ({ file }: any) => {
        if (file.status !== 'uploading') {
          done()
        }
      },
    }

    const wrapper = mount({
      render: () => (
        <Upload {...props}>
          <button type="button">upload</button>
        </Upload>
      ),
    })

    const input = wrapper.find('input').element as HTMLInputElement
    Object.defineProperty(input, 'files', {
      value: [{ name: 'foo.png' }],
      writable: true,
    })

    await wrapper.find('input').trigger('change')
    await waitFakeTimer()
    expect(done).toHaveBeenCalled()
  })

  it('upload promise return file in beforeUpload', async () => {
    const done = vi.fn()
    const data = vi.fn()
    const props = {
      action: 'http://upload.com',
      beforeUpload: (file: File) =>
        new Promise<File>((resolve) => {
          setTimeout(() => {
            const result = file
            // @ts-expect-error: result.name is readonly
            result.name = 'test.png'
            resolve(result)
          }, 100)
        }),
      data,
      onChange: ({ file }: UploadChangeParam) => {
        if (file.status !== 'uploading') {
          expect(data).toHaveBeenCalled()
          expect(file.name).toEqual('test.png')
          done()
        }
      },
    }

    const wrapper = mount({
      render: () => (
        <Upload {...props}>
          <button type="button">upload</button>
        </Upload>
      ),
    })

    const input = wrapper.find('input').element as HTMLInputElement
    Object.defineProperty(input, 'files', {
      value: [{ name: 'foo.png' }],
      writable: true,
    })

    await wrapper.find('input').trigger('change')
    await waitFakeTimer()

    expect(done).toHaveBeenCalled()
  })

  it('should not stop upload when return value of beforeUpload is false', async () => {
    const done = vi.fn()
    const fileList = [
      {
        uid: 'bar',
        name: 'bar.png',
      },
    ]
    const mockFile = new File(['foo'], 'foo.png', {
      type: 'image/png',
    })
    const data = vi.fn()
    const props = {
      action: 'http://upload.com',
      fileList,
      beforeUpload: () => false,
      data,
      onChange: ({ file: _file, fileList: updatedFileList }: any) => {
        expect(updatedFileList.map((f: any) => f.name)).toEqual(['bar.png', 'foo.png'])
        expect(data).not.toHaveBeenCalled()
        done()
      },
    }

    const wrapper = mount({
      render: () => (
        <Upload {...props}>
          <button type="button">upload</button>
        </Upload>
      ),
    })

    const input = wrapper.find('input').element as HTMLInputElement
    Object.defineProperty(input, 'files', {
      value: [mockFile],
      writable: true,
    })

    await wrapper.find('input').trigger('change')
    await waitFakeTimer()
    expect(done).toHaveBeenCalled()
  })

  it('keeps the paths and modification dates of files selected for manual directory upload', async () => {
    const onChange = vi.fn()
    const wrapper = mount({
      render: () => (
        <Upload directory beforeUpload={() => false} onChange={onChange}>
          <button type="button">upload</button>
        </Upload>
      ),
    })
    const paths = ['project/en/messages.json', 'project/fr/messages.json']
    const files = paths.map((path, index) => {
      const file = new File(['{}'], 'messages.json', { lastModified: 1000 + index })
      Object.defineProperty(file, 'webkitRelativePath', { value: path })
      return file
    })

    const input = wrapper.find('input').element as HTMLInputElement
    Object.defineProperty(input, 'files', {
      value: files,
      writable: true,
    })
    await wrapper.find('input').trigger('change')
    await waitFakeTimer()

    expect(
      onChange.mock.calls.map(([{ file }]) => [file.webkitRelativePath, file.lastModified]),
    ).toEqual([
      [paths[0], 1000],
      [paths[1], 1001],
    ])
  })

  it('keeps file metadata when the File constructor is unavailable for manual upload', async () => {
    const onChange = vi.fn()
    const wrapper = mount({
      render: () => (
        <Upload directory beforeUpload={() => false} onChange={onChange}>
          <button type="button">upload</button>
        </Upload>
      ),
    })
    const modifiedDate = new Date(2000)
    const fileWithDate = new File(['{}'], 'a.json', { lastModified: 2000 })
    Object.defineProperty(fileWithDate, 'webkitRelativePath', { value: 'project/a.json' })
    Object.defineProperty(fileWithDate, 'lastModifiedDate', { value: modifiedDate })
    const fileWithoutDate = new File(['{}'], 'b.json')
    Object.defineProperty(fileWithoutDate, 'lastModified', { value: undefined })

    const OriginFile = globalThis.File
    vi.stubGlobal('File', class extends OriginFile {
      constructor(...args: ConstructorParameters<typeof File>) {
        if (args[0]?.[0] instanceof OriginFile) {
          throw new TypeError('File constructor is not supported')
        }
        super(...args)
      }
    })

    try {
      const input = wrapper.find('input').element as HTMLInputElement
      Object.defineProperty(input, 'files', {
        value: [fileWithDate, fileWithoutDate],
        writable: true,
      })
      await wrapper.find('input').trigger('change')
      await waitFakeTimer()
    }
    finally {
      vi.unstubAllGlobals()
    }

    const [first, second] = onChange.mock.calls.map(([{ file }]) => file)
    expect(first.name).toBe('a.json')
    expect(first.webkitRelativePath).toBe('project/a.json')
    expect(first.lastModified).toBe(2000)
    expect(first.lastModifiedDate).toBe(modifiedDate)
    expect(second.name).toBe('b.json')
    expect(typeof second.lastModified).toBe('number')
    expect(second.lastModifiedDate.getTime()).toBe(second.lastModified)
  })

  it('should not stop upload when return value of beforeUpload is not false', async () => {
    const done = vi.fn()
    const data = vi.fn()
    const props = {
      action: 'http://upload.com',
      beforeUpload() {},
      data,
      onChange: () => {
        expect(data).toHaveBeenCalled()
        done()
      },
    }

    const wrapper = mount({
      render: () => (
        <Upload {...props}>
          <button type="button">upload</button>
        </Upload>
      ),
    })

    const input = wrapper.find('input').element as HTMLInputElement
    Object.defineProperty(input, 'files', {
      value: [{ name: 'foo.png' }],
      writable: true,
    })

    await wrapper.find('input').trigger('change')
    await waitFakeTimer()
    expect(done).toHaveBeenCalled()
  })

  // https://github.com/ant-design/ant-design/issues/14779
  it('should contain input file control if upload button is hidden', async () => {
    const wrapper = mount({
      render: () => (
        <Upload action="http://upload.com">
          <button type="button">upload</button>
        </Upload>
      ),
    })

    expect(wrapper.findAll('input[type="file"]')).toHaveLength(1)

    // To test removal of children, we need a wrapper component or use setProps if possible (but slots can't be changed via setProps easily)
    // So we just mount a new one without children
    const wrapper2 = mount({
      render: () => (
        <Upload action="http://upload.com" />
      ),
    })
    expect(wrapper2.findAll('input[type="file"]')).toHaveLength(1)
  })

  // https://github.com/ant-design/ant-design/issues/14298
  it('should not have id if upload children is null, avoid being triggered by label', async () => {
    const Wrapper = defineComponent({
      props: {
        showChildren: {
          type: Boolean,
          default: undefined,
        },
      },
      setup(props: { showChildren: boolean }) {
        return () => (
          <Upload id="upload">
            {props.showChildren ? <div>upload</div> : null}
          </Upload>
        )
      },
    })

    const showChildren = ref(true)
    const wrapper = mount({
      render: () => (
        <Wrapper showChildren={showChildren.value} />
      ),
    })

    expect(wrapper.find('input#upload').exists()).toBe(true)
    showChildren.value = false
    await nextTick()
    expect(wrapper.find('input#upload').exists()).toBe(false)
  })

  // https://github.com/ant-design/ant-design/issues/16478
  it('should not have id if Upload is disabled, avoid being triggered by label', async () => {
    const Wrapper = defineComponent({
      props: {
        disabled: {
          type: Boolean,
          default: undefined,
        },
      },
      setup(props: { disabled: boolean }) {
        return () => (
          <Upload disabled={props.disabled} id="upload">
            <div>upload</div>
          </Upload>
        )
      },
    })

    const disabled = ref(false)
    const wrapper = mount({
      render: () => (
        <Wrapper disabled={disabled.value} />
      ),
    })
    expect(wrapper.findAll('input#upload').length).toBe(1)
    disabled.value = true
    await nextTick()
    expect(wrapper.findAll('input#upload').length).toBe(0)
  })

  it('should be controlled by fileList', async () => {
    const fileList = ref<UploadFile[]>([])

    const uploadRef = ref()
    const WrapperWithRef = defineComponent({
      props: {
        fileList: {
          type: Array as PropType<UploadFile[]>,
          default: () => [],
        },
      },
      setup(props: { fileList: UploadFile[] }) {
        return () => (
          <Upload ref={uploadRef} fileList={props.fileList} />
        )
      },
    })

    mount({
      render: () => (
        <WrapperWithRef fileList={fileList.value} />
      ),
    })

    expect(uploadRef.value.fileList).toEqual([])

    fileList.value = [
      {
        uid: '-1',
        name: 'foo.png',
        status: 'done',
        url: 'http://www.baidu.com/xxx.png',
      },
    ]
    await nextTick()
    await waitFakeTimer()
    expect(uploadRef.value.fileList).toEqual(fileList.value)
  })

  it('should finish controlled upload when customRequest calls onSuccess synchronously', async () => {
    const onChange = vi.fn()
    const customRequest = vi.fn(({ onProgress, onSuccess }: any) => {
      onProgress?.({ percent: 50 })
      onSuccess?.('ok')
    })

    const { wrapper, fileList } = mountControlledUpload(customRequest, onChange)
    await pickFile(wrapper)
    await waitFakeTimer()

    expect(customRequest).toHaveBeenCalledTimes(1)
    expect(fileList.value).toHaveLength(1)
    expect(fileList.value[0]).toEqual(expect.objectContaining({ status: 'done', percent: 100 }))
    expect(onChange.mock.calls.map(([info]) => info.file.status)).toEqual([
      'uploading',
      'uploading',
      'done',
    ])
  })

  it('should finish controlled upload when customRequest calls onSuccess in a microtask', async () => {
    const customRequest = vi.fn(({ onSuccess }: any) => {
      Promise.resolve().then(() => onSuccess?.('ok'))
    })

    const { wrapper, fileList } = mountControlledUpload(customRequest)
    await pickFile(wrapper)
    await waitFakeTimer()

    expect(fileList.value[0]).toEqual(expect.objectContaining({ status: 'done' }))
  })

  it('should mark controlled upload as error when customRequest calls onError synchronously', async () => {
    const onChange = vi.fn()
    const customRequest = vi.fn(({ onError }: any) => {
      onError?.(new Error('boom'), 'error response')
    })

    const { wrapper, fileList } = mountControlledUpload(customRequest, onChange)
    await pickFile(wrapper)
    await waitFakeTimer()

    expect(fileList.value).toHaveLength(1)
    expect(fileList.value[0]).toEqual(expect.objectContaining({ status: 'error' }))
    expect(onChange).toHaveBeenLastCalledWith(
      expect.objectContaining({
        file: expect.objectContaining({ status: 'error' }),
      }),
    )
  })

  it('should still finish controlled upload when customRequest resolves onSuccess later', async () => {
    const customRequest = vi.fn(({ onSuccess }: any) => {
      setTimeout(() => onSuccess?.('ok'), 100)
    })

    const { wrapper, fileList } = mountControlledUpload(customRequest)
    await pickFile(wrapper)
    await waitFakeTimer()

    expect(fileList.value[0]).toEqual(expect.objectContaining({ status: 'done' }))
  })

  it('should finish uncontrolled upload when customRequest calls onSuccess synchronously', async () => {
    const onChange = vi.fn()
    const uploadRef = ref<any>()
    const customRequest = vi.fn(({ onSuccess }: any) => {
      onSuccess?.('ok')
    })

    const wrapper = mount({
      render: () => (
        <Upload
          ref={uploadRef}
          action=""
          customRequest={customRequest}
          beforeUpload={() => true}
          onChange={onChange}
        >
          <button type="button">upload</button>
        </Upload>
      ),
    })

    await pickFile(wrapper)
    await waitFakeTimer()

    expect(uploadRef.value?.fileList[0]).toEqual(
      expect.objectContaining({ status: 'done' }),
    )
    expect(onChange).toHaveBeenLastCalledWith(
      expect.objectContaining({
        file: expect.objectContaining({ status: 'done' }),
      }),
    )
  })

  it('should finish controlled upload with the default request', async () => {
    const fileList = ref<UploadFile[]>([])
    const wrapper = mount({
      render: () => (
        <Upload
          action="http://upload.com"
          fileList={fileList.value}
          {...{
            'onUpdate:fileList': (list: UploadFile[]) => {
              fileList.value = list
            },
          }}
        >
          <button type="button">upload</button>
        </Upload>
      ),
    })

    await pickFile(wrapper)
    await waitFakeTimer()

    expect(fileList.value[0]).toEqual(
      expect.objectContaining({ status: 'done', percent: 100 }),
    )
  })

  it('should keep files blocked by beforeUpload in controlled mode', async () => {
    const customRequest = vi.fn()
    const fileList = ref<UploadFile[]>([])
    const wrapper = mount({
      render: () => (
        <Upload
          action=""
          fileList={fileList.value}
          {...{
            'onUpdate:fileList': (list: UploadFile[]) => {
              fileList.value = list
            },
          }}
          customRequest={customRequest}
          beforeUpload={() => false}
        >
          <button type="button">upload</button>
        </Upload>
      ),
    })

    await pickFile(wrapper)
    await waitFakeTimer()

    expect(customRequest).not.toHaveBeenCalled()
    expect(fileList.value).toHaveLength(1)
    expect(fileList.value[0]).toEqual(expect.objectContaining({ name: 'foo.png' }))
  })

  it('should not resurrect a controlled file removed by the parent while uploading', async () => {
    const onChange = vi.fn()
    let succeed: (() => void) | undefined
    const customRequest = vi.fn(({ onSuccess }: any) => {
      succeed = () => onSuccess?.('ok')
    })

    const { wrapper, fileList } = mountControlledUpload(customRequest, onChange)
    await pickFile(wrapper)
    await waitFakeTimer()

    expect(fileList.value[0]).toEqual(expect.objectContaining({ status: 'uploading' }))

    // The parent cancels the upload by clearing its controlled list
    fileList.value = []
    await nextTick()
    succeed?.()
    await waitFakeTimer()

    expect(fileList.value).toHaveLength(0)
    expect(onChange).toHaveBeenCalledTimes(1)
  })

  it('should drop callbacks and later updates for a file rejected by the controlled parent', async () => {
    const onChange = vi.fn()
    let succeed: (() => void) | undefined
    const customRequest = vi.fn(({ onSuccess }: any) => {
      succeed = () => onSuccess?.('ok')
    })
    const fileList = ref<UploadFile[]>([])

    const wrapper = mount({
      render: () => (
        <Upload
          action=""
          fileList={fileList.value}
          {...{
            'onUpdate:fileList': (list: UploadFile[]) => {
              // The parent refuses any update that still contains `reject.png`
              if (list.some(file => file.name === 'reject.png')) {
                return
              }
              fileList.value = list
            },
          }}
          customRequest={customRequest}
          beforeUpload={() => true}
          onChange={onChange}
        >
          <button type="button">upload</button>
        </Upload>
      ),
    })

    await pickFile(wrapper, 'reject.png')
    await waitFakeTimer()

    expect(fileList.value).toHaveLength(0)
    expect(onChange).toHaveBeenLastCalledWith(
      expect.objectContaining({
        file: expect.objectContaining({ name: 'reject.png', status: 'uploading' }),
      }),
    )

    succeed?.()
    await waitFakeTimer()

    // The rejected file must not report done nor be carried into the next update
    expect(onChange).toHaveBeenCalledTimes(1)
    expect(onChange).toHaveBeenLastCalledWith(
      expect.objectContaining({
        file: expect.objectContaining({ name: 'reject.png', status: 'uploading' }),
      }),
    )

    await pickFile(wrapper, 'ok.png')
    await waitFakeTimer()

    expect(fileList.value).toHaveLength(1)
    expect(fileList.value[0]).toEqual(
      expect.objectContaining({ name: 'ok.png', status: 'uploading' }),
    )
  })

  it('should be able to get uid at first', () => {
    const fileList = [
      {
        name: 'foo.png',
        status: 'done',
        url: 'http://www.baidu.com/xxx.png',
      },
    ] as UploadFile[]
    mount({
      render: () => (
        <Upload fileList={fileList} />
      ),
    })
    fileList.forEach((file) => {
      expect(file.uid).toBeDefined()
    })
  })

  it('should support linkProps as object', () => {
    const fileList = [
      {
        uid: '-1',
        name: 'foo.png',
        status: 'done',
        url: 'http://www.baidu.com/xxx.png',
        linkProps: {
          download: 'image',
          rel: 'noopener',
        },
      },
    ] as UploadFile[]
    const wrapper = mount({
      render: () => (
        <Upload fileList={fileList} />
      ),
    })
    const linkNode = wrapper.find('a.ant-upload-list-item-name')
    expect(linkNode.attributes('download')).toBe('image')
    expect(linkNode.attributes('rel')).toBe('noopener')
  })

  // https://github.com/ant-design/ant-design/pull/59324
  it.each([
    [false, false],
    [false, true],
    [true, false],
    [true, true],
  ])(
    'should call linkProps.onClick with onPreview=%s and preventDefault=%s',
    (hasPreview, preventDefault) => {
      const onClick = vi.fn((event: MouseEvent) => {
        if (preventDefault) {
          event.preventDefault()
        }
      })
      const onPreview = vi.fn()
      const file: UploadFile = {
        uid: '-1',
        name: 'report.pdf',
        status: 'done',
        url: '#report',
        linkProps: { onClick },
      }
      const wrapper = mount({
        render: () => (
          <Upload defaultFileList={[file]} onPreview={hasPreview ? onPreview : undefined} />
        ),
      })
      const link = wrapper.find('a.ant-upload-list-item-name').element

      const event = new MouseEvent('click', { bubbles: true, cancelable: true })
      expect(link.dispatchEvent(event)).toBe(!hasPreview && !preventDefault)
      expect(onClick).toHaveBeenCalledTimes(1)
      expect(onClick).toHaveBeenCalledWith(
        expect.objectContaining({ type: 'click', target: link }),
      )
      if (hasPreview && !preventDefault) {
        expect(onPreview).toHaveBeenCalledTimes(1)
        expect(onPreview).toHaveBeenCalledWith(expect.objectContaining({ uid: file.uid, name: file.name }))
      }
      else {
        expect(onPreview).not.toHaveBeenCalled()
      }
    },
  )

  it('should support linkProps as json stringify', () => {
    const linkPropsString = JSON.stringify({
      download: 'image',
      rel: 'noopener',
    })
    const fileList = [
      {
        uid: '-1',
        name: 'foo.png',
        status: 'done',
        url: 'http://www.baidu.com/xxx.png',
        linkProps: linkPropsString,
      },
    ] as UploadFile[]
    const wrapper = mount({
      render: () => (
        <Upload fileList={fileList} />
      ),
    })
    const linkNode = wrapper.find('a.ant-upload-list-item-name')
    expect(linkNode.attributes('download')).toBe('image')
    expect(linkNode.attributes('rel')).toBe('noopener')
  })

  it('should ignore linkProps when it is not a valid json string', () => {
    resetWarned()
    const errorSpy = vi.spyOn(console, 'error').mockImplementation(() => {})
    const fileList = [
      {
        uid: '-1',
        name: 'foo.png',
        status: 'done',
        url: 'https://ant.design/foo.png',
        linkProps: '{"download": "image"',
      },
    ] as UploadFile[]
    const wrapper = mount({
      render: () => (
        <Upload fileList={fileList} />
      ),
    })
    const linkNode = wrapper.find('a.ant-upload-list-item-name')
    expect(linkNode.exists()).toBe(true)
    expect(linkNode.attributes('download')).toBeUndefined()
    expect(errorSpy).toHaveBeenCalledWith(
      'Warning: [antd: Upload] `linkProps` is not a valid JSON string. It will be ignored.',
    )
    errorSpy.mockRestore()
  })

  it('should stop remove when return value of onRemove is false', async () => {
    const mockRemove = vi.fn(() => false)
    const props = {
      onRemove: mockRemove,
      fileList: [
        {
          uid: '-1',
          name: 'foo.png',
          status: 'done',
          url: 'http://www.baidu.com/xxx.png',
        },
      ] as UploadFile[],
    }

    const wrapper = mount({
      render: () => (
        <Upload {...props} />
      ),
    })

    await wrapper.find('div.ant-upload-list-item .anticon-delete').trigger('click')

    await waitFakeTimer()

    expect(mockRemove).toHaveBeenCalled()
    expect(props.fileList).toHaveLength(1)
    expect(props.fileList?.[0]?.status).toBe('done')
  })

  // https://github.com/ant-design/ant-design/pull/60213
  describe('rejected removal promises', () => {
    it.each(['immediate', 'deferred'] as const)(
      'should cancel removal without an unhandled rejection (%s)',
      async (timing) => {
        const onUnhandledRejection = vi.fn()
        process.on('unhandledRejection', onUnhandledRejection)

        try {
          const file: UploadFile = { uid: `cancel-${timing}`, name: 'file.txt', status: 'done' }
          const cancellation = new Error(`Upload removal cancelled (${timing})`)
          let rejectRemoval!: (reason: Error) => void
          const onRemove = vi.fn(() =>
            timing === 'deferred'
              ? new Promise<boolean>((_resolve, reject) => {
                  rejectRemoval = reject
                })
              : Promise.reject(cancellation),
          )
          const onChange = vi.fn()
          const wrapper = mount(() => (
            <Upload defaultFileList={[file]} onRemove={onRemove} onChange={onChange} />
          ))

          await wrapper.find('.ant-upload-list-item .anticon-delete').trigger('click')
          if (timing === 'deferred') {
            rejectRemoval(cancellation)
          }
          await waitFakeTimer()
          // Node reports unhandled rejections once the microtask queue is drained
          await new Promise<void>(resolve => nextNodeTurn(() => resolve()))

          expect(onRemove).toHaveBeenCalledWith(expect.objectContaining({ uid: file.uid }))
          expect(onUnhandledRejection).not.toHaveBeenCalled()
          expect(onChange).not.toHaveBeenCalled()
          expect(file.status).toBe('done')
          expect(wrapper.findAll('.ant-upload-list-item')).toHaveLength(1)
          wrapper.unmount()
        }
        finally {
          process.off('unhandledRejection', onUnhandledRejection)
        }
      },
    )

    it('should keep the file when onRemove resolves to false', async () => {
      const file: UploadFile = { uid: 'resolved-false', name: 'file.txt', status: 'done' }
      const onRemove = vi.fn(() => Promise.resolve(false))
      const onChange = vi.fn()
      const wrapper = mount(() => (
        <Upload defaultFileList={[file]} onRemove={onRemove} onChange={onChange} />
      ))

      await wrapper.find('.ant-upload-list-item .anticon-delete').trigger('click')
      await waitFakeTimer()

      expect(onRemove).toHaveBeenCalled()
      expect(onChange).not.toHaveBeenCalled()
      expect(file.status).toBe('done')
      expect(wrapper.findAll('.ant-upload-list-item')).toHaveLength(1)
    })
  })

  it('should not abort uploading until return value of onRemove is resolved as true', async () => {
    const file = {
      uid: '-1',
      name: 'foo.png',
      status: 'uploading',
      url: 'http://www.baidu.com/xxx.png',
    } as UploadFile

    let removePromise: (value: boolean | Promise<undefined | boolean>) => void

    const onRemove = () =>
      new Promise<boolean | void>((resolve) => {
        expect(file.status).toBe('uploading')
        removePromise = resolve
      })
    const onChange = vi.fn()

    const wrapper = mount({
      render: () => (
        <Upload fileList={[file]} onChange={onChange} onRemove={onRemove} />
      ),
    })

    await wrapper.find('div.ant-upload-list-item .anticon-delete').trigger('click')

    // Delay return true for remove
    await waitFakeTimer()

    removePromise!(true)
    await nextTick()
    await waitFakeTimer()

    expect(onChange).toHaveBeenCalled()
    expect(file.status).toBe('removed')
  })

  it('should remove from the latest file list after async onRemove resolves', async () => {
    const removingFile: UploadFile = {
      uid: '-1',
      name: 'foo.png',
      status: 'done',
    }
    const uploadRef = ref<any>()
    let resolveRemove!: (value: boolean | PromiseLike<boolean>) => void

    const wrapper = mount({
      render: () => (
        <Upload
          ref={uploadRef}
          defaultFileList={[removingFile]}
          onRemove={() =>
            new Promise<boolean>((resolve) => {
              resolveRemove = resolve
            })}
        />
      ),
    })

    await wrapper.find('div.ant-upload-list-item .anticon-delete').trigger('click')

    const addedFile = new File([], 'bar.txt') as any
    addedFile.uid = '-2'
    uploadRef.value?.onBatchStart?.([{ file: addedFile, parsedFile: addedFile }])
    await waitFakeTimer()

    expect(uploadRef.value?.fileList.map((file: UploadFile) => file.name)).toEqual(['foo.png', 'bar.txt'])

    resolveRemove(true)
    await waitFakeTimer()

    expect(uploadRef.value?.fileList.map((file: UploadFile) => file.name)).toEqual(['bar.txt'])
  })

  it('should use the latest controlled file list after async onRemove resolves', async () => {
    const removingFile: UploadFile = {
      uid: '-1',
      name: 'foo.png',
      status: 'done',
    }
    const addedFile: UploadFile = {
      uid: '-2',
      name: 'bar.txt',
      status: 'done',
    }
    const onChange = vi.fn()
    let resolveRemove!: (value: boolean | PromiseLike<boolean>) => void
    const fileList = ref<UploadFile[]>([removingFile])

    const wrapper = mount({
      render: () => (
        <Upload
          fileList={fileList.value}
          onChange={onChange}
          onRemove={() =>
            new Promise<boolean>((resolve) => {
              resolveRemove = resolve
            })}
        />
      ),
    })

    await wrapper.find('div.ant-upload-list-item .anticon-delete').trigger('click')

    fileList.value = [removingFile, addedFile]
    await nextTick()

    resolveRemove(true)
    await waitFakeTimer()

    expect(onChange).toHaveBeenLastCalledWith(
      expect.objectContaining({
        fileList: [addedFile],
      }),
    )
  })

  it('should not stop download when return use onDownload', async () => {
    const mockRemove = vi.fn(() => false)
    const props = {
      onRemove: mockRemove,
      showUploadList: {
        showDownloadIcon: true,
      },
      fileList: [
        {
          uid: '-1',
          name: 'foo.png',
          status: 'done',
          url: 'http://www.baidu.com/xxx.png',
        },
      ] as UploadFile[],
    }

    const wrapper = mount({
      render: () => (
        <Upload {...props} onDownload={() => {}} />
      ),
    })

    await wrapper.find('div.ant-upload-list-item .anticon-download').trigger('click')

    await waitFakeTimer()
    expect(props.fileList).toHaveLength(1)
    expect(props.fileList?.[0]?.status).toBe('done')
  })

  it('should apply style to all types of Upload components', () => {
    // Normal type
    const normalWrapper = mount({
      render: () => (
        <Upload style={{ background: 'red' }}>
          <button>upload</button>
        </Upload>
      ),
    })
    const normalEl = normalWrapper.find('.ant-upload')
    expect(normalEl.exists()).toBeTruthy()
    expect(normalEl.attributes('style')).toContain('background: red')

    // Drag type
    const dragWrapper = mount({
      render: () => (
        <Upload type="drag" style={{ background: 'green' }}>
          <button>upload</button>
        </Upload>
      ),
    })
    const dragEl = dragWrapper.find('.ant-upload-drag')
    expect(dragEl.exists()).toBeTruthy()
    expect(dragEl.attributes('style')).toContain('background: green')

    // // Picture-card type
    const pictureCardWrapper = mount({
      render: () => (
        <Upload listType="picture-card" style={{ background: 'blue' }}>
          <button>upload</button>
        </Upload>
      ),
    })
    const pictureCardEl = pictureCardWrapper.find('.ant-upload')
    expect(pictureCardEl.exists()).toBeTruthy()
    expect(pictureCardEl.attributes('style')).toContain('background: blue')
  })

  // https://github.com/ant-design/ant-design/issues/25077
  it('should support events', async () => {
    const onClick = vi.fn()
    const onMouseenter = vi.fn()
    const onMouseleave = vi.fn()
    const props = { onClick, onMouseenter, onMouseleave }
    const wrapper = mount({
      render: () => (
        <Upload {...props}>
          <button>upload</button>
        </Upload>
      ),
    })

    await wrapper.trigger('click')
    expect(onClick).toHaveBeenCalled()

    await wrapper.trigger('mouseenter')
    expect(onMouseenter).toHaveBeenCalled()

    await wrapper.trigger('mouseleave')
    expect(onMouseleave).toHaveBeenCalled()
  })

  it('should consume accept from ConfigProvider upload config', () => {
    const wrapper = mount({
      render: () => (
        <ConfigProvider upload={{ accept: '.jpg,image/jpeg' }}>
          <Upload>
            <button type="button">upload</button>
          </Upload>
        </ConfigProvider>
      ),
    })

    expect(wrapper.find('input[type="file"]').attributes('accept')).toBe('.jpg,image/jpeg')
  })

  it('accept prop should override ConfigProvider upload config', () => {
    const wrapper = mount({
      render: () => (
        <ConfigProvider upload={{ accept: '.jpg,image/jpeg' }}>
          <Upload accept=".png">
            <button type="button">upload</button>
          </Upload>
        </ConfigProvider>
      ),
    })

    expect(wrapper.find('input[type="file"]').attributes('accept')).toBe('.png')
  })

  it('should emit preview event when clicking file name', async () => {
    const onPreview = vi.fn()
    const file: UploadFile = {
      uid: '-1',
      name: 'foo.png',
      status: 'done',
      url: '#report',
    }
    const wrapper = mount({
      render: () => <Upload defaultFileList={[file]} onPreview={onPreview} />,
    })
    await wrapper.find('a.ant-upload-list-item-name').trigger('click')
    expect(onPreview).toHaveBeenCalledTimes(1)
    expect(onPreview).toHaveBeenCalledWith(expect.objectContaining({ uid: '-1', name: 'foo.png' }))
    const uploadWrapper = wrapper.findComponent(Upload)
    expect(uploadWrapper.emitted('preview')).toHaveLength(1)
    expect(uploadWrapper.emitted('preview')![0]![0]).toEqual(expect.objectContaining({ uid: '-1', name: 'foo.png' }))
  })

  it('should emit download event when clicking download icon', async () => {
    const onDownload = vi.fn()
    const props = {
      showUploadList: { showDownloadIcon: true },
      fileList: [{ uid: '-1', name: 'foo.png', status: 'done', url: '#report' }] as UploadFile[],
    }
    const wrapper = mount({
      render: () => <Upload {...props} onDownload={onDownload} />,
    })
    await wrapper.find('div.ant-upload-list-item .anticon-download').trigger('click')
    expect(onDownload).toHaveBeenCalledTimes(1)
    expect(wrapper.findComponent(Upload).emitted('download')).toHaveLength(1)
  })

  it('should fall back to opening url when no download listener', () => {
    const open = vi.spyOn(window, 'open').mockImplementation(() => null)
    const props = {
      showUploadList: { showDownloadIcon: true },
      fileList: [{ uid: '-1', name: 'foo.png', status: 'done', url: 'http://example.com/foo.png' }] as UploadFile[],
    }
    const wrapper = mount({
      render: () => <Upload {...props} />,
    })
    wrapper.find('div.ant-upload-list-item .anticon-download').trigger('click')
    expect(open).toHaveBeenCalledWith('http://example.com/foo.png', '_blank', 'noopener')
    expect(wrapper.findComponent(Upload).emitted('download')).toHaveLength(1)
    open.mockRestore()
  })

  it('should update preview interactivity when listener is toggled', async () => {
    const showPreview = ref(false)
    const wrapper = mount({
      render: () => (
        <Upload
          defaultFileList={[{ uid: '-1', name: 'foo.png', status: 'done' }]}
          onPreview={showPreview.value ? () => {} : undefined}
        />
      ),
    })
    expect(wrapper.find('.ant-upload-list-item-name').attributes('role')).toBeUndefined()
    showPreview.value = true
    await nextTick()
    expect(wrapper.find('.ant-upload-list-item-name').attributes('role')).toBe('button')
    expect(wrapper.find('.ant-upload-list-item-name').attributes('tabindex')).toBe('0')
  })

  it('should treat once listeners as registered listeners', async () => {
    const open = vi.spyOn(window, 'open').mockImplementation(() => null)
    const onPreviewOnce = vi.fn()
    const onDownloadOnce = vi.fn()
    const onceBindings = { onPreviewOnce, onDownloadOnce } as any
    const wrapper = mount({
      render: () => (
        <Upload
          defaultFileList={[
            { uid: '-1', name: 'foo.png', status: 'done' },
            { uid: '-2', name: 'bar.png', status: 'done', url: 'http://example.com/bar.png' },
          ]}
          showUploadList={{ showDownloadIcon: true }}
          {...onceBindings}
        />
      ),
    })

    const name = wrapper.find('.ant-upload-list-item-name')
    expect(name.attributes('role')).toBe('button')
    await name.trigger('click')
    expect(onPreviewOnce).toHaveBeenCalledTimes(1)
    await name.trigger('click')
    expect(onPreviewOnce).toHaveBeenCalledTimes(1)

    await wrapper.findAll('div.ant-upload-list-item .anticon-download')[1]!.trigger('click')
    expect(onDownloadOnce).toHaveBeenCalledTimes(1)
    expect(open).not.toHaveBeenCalled()
    open.mockRestore()
  })
})
