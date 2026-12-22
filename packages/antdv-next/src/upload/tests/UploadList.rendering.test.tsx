import type { UploadFile } from '../interface'
import { flushPromises, mount } from '@vue/test-utils'
import { describe, expect, it } from 'vitest'
import Upload from '..'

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
})
