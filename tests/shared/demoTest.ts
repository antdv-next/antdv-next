/// <reference types="vite/client" />
import { beforeAll, describe, expect, it } from 'vitest'
import { mount } from '../utils'

// Listed with `import.meta.glob` rather than `node:fs`: jsdom test files resolve
// imports like a browser, so a `node:*` import breaks the run under
// NODE_ENV=production (Vite drops the builtin name from the browser-external id).
const demoModules = import.meta.glob('../../docs/src/pages/components/*/demo/*.vue')

interface DemoTestOptions {
  /** Skip all demos or specific demo names (without .vue extension) */
  skip?: boolean | string[]
}

export default function demoTest(component: string, options: DemoTestOptions = {}) {
  const prefix = `../../docs/src/pages/components/${component}/demo/`

  const files = Object.keys(demoModules)
    .filter(key => key.startsWith(prefix))
    .map(key => key.slice(prefix.length))
    .sort()

  if (options.skip === true || files.length === 0) {
    describe.skip(`${component} demo`, () => {
      it('skipped', () => {})
    })
    return
  }

  describe(`${component} demo`, () => {
    let antd: any
    beforeAll(async () => {
      const mod = await import('../../packages/antdv-next/src/index')
      antd = mod.default
    }, 60000)

    files.forEach((file) => {
      const name = file.replace(/\.vue$/, '')
      const shouldSkip = Array.isArray(options.skip) && options.skip.includes(name)
      const testFn = shouldSkip ? it.skip : it

      testFn(`renders ${name} correctly`, async () => {
        const { default: Demo } = await (demoModules[prefix + file] as () => Promise<any>)()

        const wrapper = mount(Demo, {
          global: {
            plugins: [antd],
          },
          attachTo: document.body,
        })

        expect(wrapper.element).toMatchSnapshot()
        wrapper.unmount()
      }, 30000)
    })
  })
}
