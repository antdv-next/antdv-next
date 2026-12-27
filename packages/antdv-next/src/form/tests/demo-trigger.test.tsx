import type { VueWrapper } from '/@tests/utils'
import scrollIntoView from 'scroll-into-view-if-needed'
import { afterEach, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest'
import { nextTick } from 'vue'
import message from '../../message'
import { validateRules } from '../utils/validateUtil'
import { DOMWrapper, mount } from '/@tests/utils'

// Counts every run of the rules, also one whose result is dropped or not shown
vi.mock('../utils/validateUtil', async (importOriginal) => {
  const origin = await importOriginal<typeof import('../utils/validateUtil')>()
  return { ...origin, validateRules: vi.fn(origin.validateRules) }
})
vi.mock('scroll-into-view-if-needed', () => ({ default: vi.fn() }))

const demoModules = import.meta.glob<{ default: any }>('../../../../../docs/src/pages/components/form/demo/*.vue')

let antd: any
let wrapper: VueWrapper
let log: any
let runCount = 0
let changeCounts = new Map<Element, number>()

async function flush() {
  await nextTick()
  // Enough for the motion of errors, popups and modals
  await vi.advanceTimersByTimeAsync(1000)
}

async function openDemo(name: string) {
  const { default: Demo } = await demoModules[`../../../../../docs/src/pages/components/form/demo/${name}.vue`]!()
  wrapper = mount(Demo, { global: { plugins: [antd] }, attachTo: document.body }) as VueWrapper
  await flush()
}

const getForm = (index = 0): any => wrapper.findAllComponents({ name: 'AForm' })[index]!
const getModel = (index = 0) => getForm(index).props('model')
const print = (value: any) => typeof value === 'string' ? value : JSON.stringify(value)

/** `{ names: [, 'b'] }` => `['names.1=b']` */
function flatten(value: any, fields: string[], path: string[] = []): string[] {
  if (value && typeof value === 'object' && !fields.includes(path.join('.')))
    return Object.keys(value).flatMap(key => flatten(value[key], fields, [...path, key]))
  return [`${path.join('.')}=${print(value)}`]
}

/** The runs of the rules since the last call, of all forms */
function takeRuns() {
  const calls = vi.mocked(validateRules).mock.calls
  const runs = calls.slice(runCount).map(([name, value]) => `${name.join('.')}=${print(value)}`)
  runCount = calls.length
  return runs
}

/** What happened since the last call: the runs of all forms, the events and errors of one form. */
function takeStep(index = 0) {
  const form = getForm(index)
  const states = Object.values<any>(form.vm.getFieldsError())
  const names = states.map(({ name }) => name.join('.'))
  const events = form.emitted('valuesChange') ?? []
  const step = {
    runs: takeRuns(),
    changes: events.slice(changeCounts.get(form.element) ?? 0).flatMap(([changed]: any[]) => flatten(changed, names)) as string[],
    errors: Object.fromEntries(states.filter(({ errors }) => errors.length).map(({ name, errors }) => [name.join('.'), errors.join()])),
  }
  changeCounts.set(form.element, events.length)
  return step
}

interface Step {
  /** Runs of the rules, `field=value` */
  runs?: string[]
  /** `valuesChange` events, `field=value` */
  changes?: string[]
  errors?: Record<string, string>
}

function visibleErrors(root: Element = document.body) {
  return Array.from(root.querySelectorAll('.ant-form-item-explain-error'), node => node.textContent)
}

/** What is not given must not have happened. */
function expectStep({ runs = [], changes = [], errors = {} }: Step, index = 0) {
  expect(takeStep(index)).toEqual({ runs, changes, errors })
  expect(visibleErrors(getForm(index).element).sort()).toEqual(Object.values(errors).sort())
}

/** One event and one run for every input */
const input = (values: string[], errors: Record<string, string> = {}): Step => ({ runs: values, changes: values, errors })

async function click(target: string | Element, index = 0) {
  const nodes = typeof target !== 'string'
    ? [target]
    : target.startsWith('.')
      ? Array.from(document.querySelectorAll(target))
      : Array.from(document.querySelectorAll('button')).filter(node => node.textContent!.trim() === target)
  await new DOMWrapper(nodes[index]!).trigger('click')
  await flush()
}

function getInput(target: string | number) {
  return (typeof target === 'number'
    ? document.querySelectorAll('form input')[target]
    : document.getElementById(target)) as HTMLInputElement
}

async function type(target: string | number, value: any) {
  // The input that had the focus gets a blur event
  getInput(target).focus()
  await new DOMWrapper(getInput(target)).setValue(value)
  await flush()
}

async function check(selector: string, checked = true, index = 0) {
  await new DOMWrapper(document.querySelectorAll<HTMLInputElement>(selector)[index]!).setValue(checked)
  await flush()
}

async function select(target: string | Element, label: string) {
  const node = typeof target === 'string' ? document.getElementById(target)! : target
  await new DOMWrapper(node.closest('.ant-select')!).trigger('mousedown')
  await flush()
  const options = document.querySelectorAll('.ant-select-dropdown:not(.ant-select-dropdown-hidden) .ant-select-item-option')
  await click(Array.from(options).find(option => option.textContent!.trim() === label)!)
}

async function openPicker(id: string) {
  const node = getInput(id)
  node.focus()
  await new DOMWrapper(node).trigger('mousedown')
  await new DOMWrapper(node).trigger('click')
  await flush()
}

const lastPopup = () => Array.from(document.querySelectorAll('.ant-picker-dropdown:not(.ant-picker-dropdown-hidden)')).pop()!
function pickCell(text: string) {
  return click(Array.from(lastPopup().querySelectorAll('.ant-picker-cell-in-view')).find(cell => cell.textContent!.trim() === text)!)
}
const pickOk = () => click(lastPopup().querySelector('.ant-picker-ok')!)

// The demos load the whole library, which takes long on a slow machine
describe('form demos: what triggers a validation', { timeout: 20000 }, () => {
  beforeAll(async () => {
    antd = (await import('../../index')).default
  }, 60000)

  beforeEach(() => {
    vi.useFakeTimers()
    vi.setSystemTime(new Date(2024, 0, 15, 12))
    log = vi.spyOn(console, 'log').mockImplementation(() => {})
    vi.mocked(validateRules).mockClear()
    vi.mocked(scrollIntoView).mockClear()
    runCount = 0
    changeCounts = new Map()
  })

  afterEach(async () => {
    wrapper.unmount()
    await flush()
    document.body.innerHTML = ''
    vi.restoreAllMocks()
    vi.useRealTimers()
  })

  describe('dynamic lists with stable keys', () => {
    describe('dynamic-form-item', () => {
      const REQUIRED = 'Please input passenger\'s name or delete this field.'

      /** Rows: '' with an error, 'b', 'c' */
      async function setup() {
        await openDemo('dynamic-form-item')
        await click('Add field')
        await click('Add field')
        expectStep({})
        await type(1, 'b')
        await type(2, 'c')
        expectStep(input(['names.1=b', 'names.2=c']))
        await click('Submit')
        expectStep({ runs: ['names.0=', 'names.1=b', 'names.2=c'], errors: { 'names.0': REQUIRED } })
      }

      it.each<[string, number, string[], Step]>([
        ['first', 0, ['b', 'c'], {}],
        ['middle', 1, ['', 'c'], { errors: { 'names.0': REQUIRED } }],
        ['last', 2, ['', 'b'], { errors: { 'names.0': REQUIRED } }],
      ])('removes the %s row after a failed submit and types again', async (_, index, names, step) => {
        await setup()
        await click('.dynamic-delete-button', index)
        expect(getModel().names).toEqual(names)
        expectStep(step)

        await type(0, 'z')
        expectStep(input(['names.0=z']))
        await type(1, '')
        expectStep(input(['names.1='], { 'names.1': REQUIRED }))
        expect(getModel().names).toEqual(['z', ''])
      })

      it('moves the error with its row when a row is inserted at the head', async () => {
        await openDemo('dynamic-form-item')
        await click('Submit')
        expectStep({ runs: ['names.0='], errors: { 'names.0': REQUIRED } })

        await click('Add field at head')
        expect(getModel().names).toEqual(['The head item', ''])
        expectStep({ errors: { 'names.1': REQUIRED } })

        await type(1, 'x')
        await type(1, '')
        expectStep(input(['names.1=x', 'names.1='], { 'names.1': REQUIRED }))

        await click('Add field at head')
        expectStep({ errors: { 'names.2': REQUIRED } })
        await click('Submit')
        expectStep({
          // In the order in which the rows were added
          runs: ['names.2=', 'names.1=The head item', 'names.0=The head item'],
          errors: { 'names.2': REQUIRED },
        })
        expect(log).not.toHaveBeenCalled()
      })

      it('shows no error on an untouched row that is shifted', async () => {
        await openDemo('dynamic-form-item')
        await click('Add field')
        await click('Add field')
        await type(1, 'b')
        expectStep(input(['names.1=b']))
        await click('.dynamic-delete-button', 0)
        expect(getModel().names).toEqual(['b', ''])
        expectStep({})
      })

      it('drops the error of a removed row when the next row holds the same value', async () => {
        await openDemo('dynamic-form-item')
        await type(0, 'a')
        await type(0, '')
        await click('Add field')
        expectStep(input(['names.0=a', 'names.0='], { 'names.0': REQUIRED }))
        await click('.dynamic-delete-button', 0)
        expect(getModel().names).toEqual([''])
        expectStep({})
      })

      it('submits what is left', async () => {
        await setup()
        await click('.dynamic-delete-button', 0)
        await click('Submit')
        expect(log).toHaveBeenCalledTimes(1)
        expect(log).toHaveBeenCalledWith('Received values of form:', { names: ['b', 'c'] })
      })
    })

    describe.each([
      ['dynamic-form-items', 'users'],
      ['dynamic-form-items-no-style', 'items'],
    ])('%s', (demo, list) => {
      const FIRST = 'Missing first name'
      const LAST = 'Missing last name'
      const at = (paths: string[]) => paths.map(path => `${list}.${path}`)
      const errorsAt = (errors: Record<string, string>) =>
        Object.fromEntries(Object.entries(errors).map(([path, message]) => [`${list}.${path}`, message]))

      /** Rows: ['', 'L0'], ['F1', ''], ['F2', 'L2'], validated */
      async function setup() {
        await openDemo(demo)
        await click('Add field')
        await click('Add field')
        await type(1, 'L0')
        await type(2, 'F1')
        await type(4, 'F2')
        await type(5, 'L2')
        expectStep(input(at(['0.last=L0', '1.first=F1', '2.first=F2', '2.last=L2'])))
        getForm().vm.submit()
        await flush()
        expectStep({
          runs: at(['0.first=', '0.last=L0', '1.first=F1', '1.last=', '2.first=F2', '2.last=L2']),
          errors: errorsAt({ '0.first': FIRST, '1.last': LAST }),
        })
      }

      it.each<[string, number, string[][], Record<string, string>, Record<string, string>]>([
        ['first', 0, [['F1', ''], ['F2', 'L2']], { '0.last': LAST }, { '0.last': LAST }],
        ['middle', 1, [['', 'L0'], ['F2', 'L2']], { '0.first': FIRST }, {}],
        ['last', 2, [['', 'L0'], ['F1', '']], { '0.first': FIRST, '1.last': LAST }, { '1.last': LAST }],
      ])('removes the %s row after a failed submit and types again', async (_, index, rows, errors, errorsLeft) => {
        await setup()
        await click('.anticon-minus-circle', index)
        expect(getModel()[list]).toMatchObject(rows.map(([first, last]) => ({ first, last })))
        expectStep({ errors: errorsAt(errors) })

        await type(0, 'z')
        expectStep(input(at(['0.first=z']), errorsAt(errorsLeft)))
      })

      it('starts without errors after all rows were removed', async () => {
        await openDemo(demo)
        await type(0, 'a')
        await type(0, '')
        expectStep(input(at(['0.first=a', '0.first=']), errorsAt({ '0.first': FIRST })))
        await click('.anticon-minus-circle')
        expect(getModel()[list]).toEqual([])
        expectStep({})
        await click('Add field')
        expectStep({})
        await type(1, 'L')
        expectStep(input(at(['0.last=L'])))
      })
    })

    it('dynamic-form-items-complex: reports only what is typed, not the shifted fields', async () => {
      await openDemo('dynamic-form-items-complex')
      await type(0, 'n0')
      await click('+ Add Sub Item')
      await type(3, 'f1')
      expectStep({ changes: ['items.0.name=n0', 'items.0.list.1.first=f1'] })
      await click('+ Add Item')
      expectStep({})

      await click('.ant-space .anticon-close', 0)
      expectStep({})
      expect(getModel().items).toMatchObject([
        { name: 'n0', list: [{ first: 'f1', second: '' }] },
        { name: '', list: [{ first: '', second: '' }] },
      ])

      await click('.ant-card-extra .anticon-close', 0)
      expectStep({})
      await type(1, 'x')
      expectStep({ changes: ['items.0.list.0.first=x'] })
      expect(getModel().items).toMatchObject([{ name: '', list: [{ first: 'x', second: '' }] }])
    })

    // Data that a page loads into the demo through its form instance
    describe.each<[string, boolean, (form: any, name: string, value: any) => void]>([
      // Reports the list first, then every row that changed
      ['setFieldValue', true, (form, name, value) => form.setFieldValue(name, value)],
      ['setFieldsValue', false, (form, name, value) => form.setFieldsValue({ [name]: value })],
      ['setFields', false, (form, name, value) => form.setFields([{ name, value }])],
    ])('%s with a whole list', (_, reportsList, setList) => {
      it('dynamic-form-item: grows and shrinks the list without validating', async () => {
        const REQUIRED = 'Please input passenger\'s name or delete this field.'
        await openDemo('dynamic-form-item')
        await click('Submit')
        expectStep({ runs: ['names.0='], errors: { 'names.0': REQUIRED } })

        setList(getForm().vm, 'names', ['x', '', 'c'])
        await flush()
        expect(getInput(2).value).toBe('c')
        expectStep({ changes: [...(reportsList ? ['names.0=x', 'names.1=', 'names.2=c'] : []), 'names.0=x'] })

        // The rows still react to the user and to `splice`
        await type(0, '')
        expectStep(input(['names.0='], { 'names.0': REQUIRED }))
        await click('.dynamic-delete-button', 1)
        expectStep(input(['names.1=c'], { 'names.0': REQUIRED }))

        setList(getForm().vm, 'names', ['y'])
        await flush()
        expectStep({ changes: [...(reportsList ? ['names.0=y'] : []), 'names.0=y'] })
        await type(0, 'z')
        expectStep(input(['names.0=z']))
        expect(getModel().names).toEqual(['z'])
      })

      it.each([
        ['dynamic-form-items', 'users'],
        ['dynamic-form-items-no-style', 'items'],
      ])('%s: only drops the errors of changed fields', async (demo, list) => {
        await openDemo(demo)
        getForm().vm.submit()
        await flush()
        expectStep({
          runs: [`${list}.0.first=`, `${list}.0.last=`],
          errors: { [`${list}.0.first`]: 'Missing first name', [`${list}.0.last`]: 'Missing last name' },
        })

        // The first row keeps its id, so it stays the same row
        const [{ id }] = getModel()[list]
        setList(getForm().vm, list, [{ id, first: 'F', last: '' }, { id: 'new', first: '', last: '' }])
        await flush()
        expectStep({
          changes: [
            ...(reportsList ? [`${list}.0.id=${id}`, `${list}.0.first=F`, `${list}.0.last=`, `${list}.1.id=new`, `${list}.1.first=`, `${list}.1.last=`] : []),
            `${list}.0.first=F`,
          ],
          errors: { [`${list}.0.last`]: 'Missing last name' },
        })

        await type(3, 'L')
        expectStep(input([`${list}.1.last=L`], { [`${list}.0.last`]: 'Missing last name' }))
        expect(getModel()[list]).toMatchObject([{ first: 'F', last: '' }, { first: '', last: 'L' }])
      })
    })
  })

  describe('fill and reset buttons', () => {
    const NOTE = { note: 'Please enter Note' }
    const GENDER = { gender: 'Please enter Gender' }

    it.each(['control-hooks', 'use-form'])('%s: fills without validating and clears the errors', async (demo) => {
      await openDemo(demo)
      await click('Submit')
      expectStep({ runs: ['note=', 'gender=undefined'], errors: { ...NOTE, ...GENDER } })

      const filled = ['note=Hello world!', 'gender=male']
      await click('Fill form')
      expectStep({ changes: filled })
      expect(getInput(`${demo}_note`).value).toBe('Hello world!')
      await click('Fill form')
      expectStep({})

      await type(`${demo}_note`, '')
      expectStep(input(['note='], NOTE))
      await click('.ant-select-clear')
      expectStep(input(['gender=undefined'], { ...NOTE, ...GENDER }))

      await click('Reset')
      expectStep({})
      await click('Fill form')
      expectStep({ changes: filled })
      await click('Submit')
      expectStep({ runs: filled })
      expect(log).toHaveBeenCalledTimes(1)
    })

    it.each(['control-hooks', 'use-form'])('%s: validates the first input after a reset', async (demo) => {
      await openDemo(demo)
      await click('Fill form')
      await click('Reset')
      expect(getModel()).toMatchObject({ note: '', gender: undefined })
      expectStep({ changes: ['note=Hello world!', 'gender=male'] })
      await type(`${demo}_note`, 'a')
      expectStep(input(['note=a']))
      await type(`${demo}_note`, '')
      expectStep(input(['note='], NOTE))
    })

    it('control-hooks: validates the note that the select writes to the model', async () => {
      await openDemo('control-hooks')
      await select('control-hooks_gender', 'other')
      expectStep(input(['note=Hi there!', 'gender=other']))

      await click('Submit')
      expectStep({
        runs: ['note=Hi there!', 'gender=other', 'customizeGender='],
        errors: { customizeGender: 'Please enter Customize Gender' },
      })
      // The field for `other` is removed together with its error
      await click('Fill form')
      expectStep({ changes: ['note=Hello world!', 'gender=male'] })
      expect(getInput('control-hooks_customizeGender')).toBeNull()
    })

    it('use-form: validates with the instance of the hook', async () => {
      await openDemo('use-form')
      await click('Validate')
      expectStep({ runs: ['note=', 'gender=undefined'], errors: { ...NOTE, ...GENDER } })
      await select('use-form_gender', 'female')
      expectStep(input(['gender=female'], NOTE))
    })

    it('use-form-name: copies the validated username to the other form, which reports it once', async () => {
      const USERNAME = { username: 'Please enter Username' }
      await openDemo('use-form-name')
      await type('login_username', 'bob')
      expectStep(input(['username=bob']), 0)
      await click('Sync username → nickname')
      expectStep({ runs: ['username=bob'] }, 0)
      expectStep({ changes: ['nickname=bob'] }, 1)
      expect(getInput('profile_nickname').value).toBe('bob')

      await click('Reset all')
      expectStep({}, 0)
      expectStep({}, 1)
      expect([getModel(0), getModel(1)]).toEqual([{ username: '', password: '' }, { nickname: '', bio: '' }])
      await type('login_username', 'a')
      await type('login_username', '')
      expectStep(input(['username=a', 'username='], USERNAME), 0)
      expectStep({}, 1)
    })

    it('use-form-name: shows the error and leaves the other form alone when the username is empty', async () => {
      await openDemo('use-form-name')
      await click('Sync username → nickname')
      expectStep({ runs: ['username='], errors: { username: 'Please enter Username' } }, 0)
      expectStep({}, 1)
      // An unhandled rejection would fail the test run
      expect(log).toHaveBeenCalledTimes(1)
      expect(log.mock.lastCall[0]).toBe('Validate failed:')
    })

    it('warning-only: drops the old error and warning, submit validates the filled value', async () => {
      const visibleWarnings = () => Array.from(document.querySelectorAll('.ant-form-item-explain-warning'), node => node.textContent)
      const onSuccess = vi.spyOn(message, 'success').mockImplementation(() => undefined as any)
      await openDemo('warning-only')
      await type('url', 'abc')
      expectStep(input(['url=abc'], { url: 'URL must be at least 6 characters' }))
      expect(visibleWarnings()).toEqual(['URL is not a valid url'])
      await type('url', 'abcdef')
      expectStep(input(['url=abcdef']))
      expect(visibleWarnings()).toEqual(['URL is not a valid url'])

      await click('Fill')
      expectStep({ changes: ['url=https://taobao.com/'] })
      expect(visibleWarnings()).toEqual([])
      await click('Submit')
      expectStep({ runs: ['url=https://taobao.com/'] })
      expect(onSuccess).toHaveBeenCalledTimes(1)

      await type('url', '')
      expectStep(input(['url='], { url: 'Please enter URL' }))
    })

    it('advanced-search: clears all fields, also those shown later', async () => {
      const names = (from: number, to: number) => Array.from({ length: to - from }, (_, i) => `field-${from + i}`)
      const errorsOf = (fields: string[]) =>
        Object.fromEntries(fields.map(name => [name, Number(name.slice(6)) % 3 ? 'Input something!' : 'Select something!']))
      await openDemo('advanced-search')
      await click('Search')
      expectStep({ runs: names(0, 6).map(name => `${name}=undefined`), errors: errorsOf(names(0, 6)) })
      await select('advanced_search_field-0', '222')
      await type('advanced_search_field-1', 'a')
      expectStep(input(['field-0=2', 'field-1=a'], errorsOf(names(2, 6))))

      await click('Expand')
      expectStep({ errors: errorsOf(names(2, 6)) })
      await click('Clear')
      expectStep({})
      expect(getInput('advanced_search_field-1').value).toBe('')
      await type('advanced_search_field-1', 'b')
      await type('advanced_search_field-7', 'c')
      await type('advanced_search_field-7', '')
      expectStep(input(['field-1=b', 'field-7=c', 'field-7='], errorsOf(['field-7'])))

      // The hidden fields are neither validated nor do they keep an error
      await click('Collapse')
      expectStep({})
      await click('Search')
      expectStep({
        runs: ['field-0=undefined', 'field-1=b', ...names(2, 6).map(name => `${name}=undefined`)],
        errors: errorsOf(['field-0', ...names(2, 6)]),
      })
    })

    it('validate-scroll-to-field: moves to the first field that failed', async () => {
      const USERNAME = { username: 'Please enter Username' }
      const BIO = { bio: 'Please enter Bio' }
      await openDemo('validate-scroll-to-field')
      await click('Submit')
      expectStep({ runs: ['username=', 'bio='], errors: { ...USERNAME, ...BIO } })
      expect(document.activeElement!.id).toBe('username')
      expect(vi.mocked(scrollIntoView).mock.calls).toEqual([[getInput('username'), { behavior: 'instant', block: 'end', focus: true }]])

      await type('username', 'u')
      expectStep(input(['username=u'], BIO))
      await click('Submit')
      expectStep({ runs: ['username=u', 'bio='], errors: BIO })
      expect(document.activeElement!.id).toBe('bio')

      await click('Reset')
      expectStep({})
      await type('username', 'u')
      await type('username', '')
      expectStep(input(['username=u', 'username='], USERNAME))
      await click('Scroll to Bio')
      expectStep({ errors: USERNAME })
      expect(document.activeElement!.id).toBe('bio')
    })
  })

  describe('forms in a modal', () => {
    it.each([
      ['form-in-modal', 'form_in_modal'],
      ['use-form-ref', 'use_form_ref'],
    ])('%s: validates on create and on input', async (demo, name) => {
      const TITLE = { title: 'Please input the title of collection!' }
      await openDemo(demo)
      await click('New Collection')
      expectStep({})
      await click('Create')
      expectStep({ runs: ['title='], errors: TITLE })
      await type(`${name}_title`, 'T')
      expectStep(input(['title=T']))
      await check('input[type=radio]', true, 1)
      await type(`${name}_description`, 'D')
      expectStep({ changes: ['modifier=private', 'description=D'] })

      await click('Create')
      // The modal is closed now and may have removed the form
      expect(takeRuns()).toEqual(['title=T'])
      expect(visibleErrors()).toEqual([])
      expect(JSON.parse(document.querySelector('pre')!.textContent!)).toEqual({ title: 'T', description: 'D', modifier: 'private' })
    })

    it.each([
      ['form-in-modal', 'form_in_modal'],
      ['use-form-ref', 'use_form_ref'],
    ])('%s: opens empty and without errors after a cancel', async (demo, name) => {
      const TITLE = { title: 'Please input the title of collection!' }
      await openDemo(demo)
      await click('New Collection')
      await click('Create')
      expectStep({ runs: ['title='], errors: TITLE })
      await type(`${name}_description`, 'D')
      await click('Cancel')
      expect(document.querySelector('form')).toBeNull()

      await click('New Collection')
      expect(takeRuns()).toEqual([])
      expect(visibleErrors()).toEqual([])
      expect(getModel()).toEqual({ title: '', description: '', modifier: 'public' })
      expect(getInput(`${name}_description`).value).toBe('')
      expect(Array.from(document.querySelectorAll<HTMLInputElement>('input[type=radio]'), node => node.checked)).toEqual([true, false])
      await click('Create')
      expectStep({ runs: ['title='], errors: TITLE })
    })

    it('form-context: resets the form when the modal closes and validates again', async () => {
      const GROUP = { group: 'Please enter Group Name' }
      const NAME = { name: 'Please enter User Name' }
      const AGE = { age: 'Please enter User Age' }
      await openDemo('form-context')
      await click('Submit')
      expectStep({ runs: ['group='], errors: GROUP })

      await click('Add User')
      await click('Create')
      expectStep({ runs: ['name=', 'age=undefined'], errors: { ...NAME, ...AGE } }, 1)
      await type('userForm_name', 'bob')
      expectStep(input(['name=bob'], AGE), 1)
      await type('userForm_age', '5')
      expectStep(input(['age=5']), 1)
      await click('Create')
      expectStep({ runs: ['name=bob', 'age=5'] }, 1)
      expect(getModel(1)).toEqual({ name: '', age: undefined })
      expect(getForm().text()).toContain('bob - 5')
      // The other form is left alone
      expectStep({ errors: GROUP })

      await click('Add User')
      await type('userForm_name', 'a')
      await type('userForm_name', '')
      expectStep(input(['name=a', 'name='], NAME), 1)
      await click('Cancel')
      expectStep({}, 1)
      await click('Add User')
      await type('userForm_name', 'a')
      await type('userForm_name', '')
      expectStep(input(['name=a', 'name='], NAME), 1)
    })
  })

  describe('fields that validate each other', () => {
    const MISMATCH = 'The new password that you entered do not match!'

    it('form-dependencies: runs the rules of the second password once per change of the first', async () => {
      const values = ['password=y', 'password=x', 'password=']
      const PASSWORD = { password: 'Please enter Password' }
      await openDemo('form-dependencies')
      await type('dependencies_password', 'a')
      expectStep(input(['password=a']))
      await type('dependencies_password2', 'x')
      expectStep(input(['password2=x'], { password2: MISMATCH }))
      const errors: Record<string, string>[] = [{ password2: MISMATCH }, {}, { ...PASSWORD, password2: MISMATCH }]
      for (const [index, value] of values.entries()) {
        await type('dependencies_password', value.slice('password='.length))
        const { runs, ...step } = takeStep()
        expect(runs.sort()).toEqual([value, 'password2=x'].sort())
        expect(step).toEqual({ changes: [value], errors: errors[index] })
      }
    })

    it('register: does the same with other rules on the page', async () => {
      await openDemo('register')
      await type('register_password', 'p')
      expectStep(input(['password=p']))
      await type('register_confirm', 'q')
      expectStep(input(['confirm=q'], { confirm: MISMATCH }))
      await type('register_password', 'q')
      const { runs, ...step } = takeStep()
      expect(runs.sort()).toEqual(['confirm=q', 'password=q'])
      expect(step).toEqual({ changes: ['password=q'], errors: {} })
    })

    it('register: validates every control once, the first field that failed gets the focus', async () => {
      await openDemo('register')
      await click('Register')
      const errors: Record<string, string> = {
        email: 'Please input your E-mail!',
        password: 'Please input your password!',
        confirm: 'Please confirm your password!',
        nickname: 'Please input your nickname!',
        phone: 'Please input your phone number!',
        donation: 'Please input donation amount!',
        website: 'Please input website!',
        intro: 'Please input Intro',
        captcha: 'Please input the captcha you got!',
      }
      const step = takeStep()
      expect(step.runs).toHaveLength(11)
      expect(new Set(step.runs).size).toBe(11)
      expect(step.changes).toEqual([])
      expect(step.errors).toEqual(errors)
      expect(document.activeElement!.id).toBe('register_email')

      errors.email = 'The input is not valid E-mail!'
      await type('register_email', 'x')
      expectStep(input(['email=x'], errors))
      delete errors.email
      await type('register_email', 'a@b.co')
      expectStep(input(['email=a@b.co'], errors))
      delete errors.website
      await type('register_website', 'w')
      expectStep(input(['website=w'], errors))
      await select('register_gender', 'Other')
      expectStep(input(['gender=other'], errors))
      // A field without rules and a control that belongs to no field
      await check('input[type=checkbox]')
      expectStep({ changes: ['agreement=true'], errors })
      await select(document.querySelectorAll('.ant-select')[1]!, '+87')
      expect(getModel().prefix).toBe('87')
      expectStep({ errors })
    })

    it('register: can be submitted', async () => {
      await openDemo('register')
      const values = {
        email: 'a@b.co',
        password: 'p',
        confirm: 'p',
        nickname: 'n',
        phone: '1',
        donation: '5',
        website: 'w',
        intro: 'i',
        captcha: 'c',
      }
      const inputs = Array.from(document.querySelectorAll('form input'))
      // The id of these two is on the element around the input and the select
      const nested: Record<string, string> = { phone: '#register_phone .ant-input', donation: '#register_donation .ant-input-number-input' }
      for (const [name, value] of Object.entries(values))
        await type(nested[name] ? inputs.indexOf(document.querySelector(nested[name])!) : `register_${name}`, value)
      expect(takeStep().errors).toEqual({})
      await click('Register')
      expect(takeStep()).toMatchObject({ changes: [], errors: {} })
      expect(log).toHaveBeenCalledTimes(1)
      expect(log.mock.lastCall[1]).toMatchObject({ ...values, donation: 5, gender: 'male', agreement: false })
    })

    it('dynamic-rule: validates the nickname when the checkbox changes', async () => {
      const USERNAME = { username: 'Please input your name' }
      const NICKNAME = { nickname: 'Please input your nickname' }
      await openDemo('dynamic-rule')
      await click('Check')
      expectStep({ runs: ['username=', 'nickname='], errors: USERNAME })
      await check('input[type=checkbox]')
      expectStep({ runs: ['nickname='], errors: { ...USERNAME, ...NICKNAME } })
      await type('dynamic_rule_nickname', 'x')
      await type('dynamic_rule_nickname', '')
      expectStep(input(['nickname=x', 'nickname='], { ...USERNAME, ...NICKNAME }))
      await check('input[type=checkbox]', false)
      expectStep({ runs: ['nickname='], errors: USERNAME })
      await click('Check')
      expectStep({ runs: ['username=', 'nickname='], errors: USERNAME })
    })
  })

  it('validate-trigger: validates each field on its own trigger only', async () => {
    const BLUR = { blurInput: 'Please input on blur.' }
    const CHANGE = { changeInput: 'Please input on change.' }
    await openDemo('validate-trigger')
    await type('blurInput', 'a')
    await type('blurInput', '')
    expectStep({ changes: ['blurInput=a', 'blurInput='] })
    getInput('blurInput').blur()
    await flush()
    expectStep({ runs: ['blurInput='], errors: BLUR })

    // The old error stays until the next blur
    await type('blurInput', 'x')
    expectStep({ changes: ['blurInput=x'], errors: BLUR })
    getInput('changeInput').focus()
    await flush()
    expectStep({ runs: ['blurInput=x'] })

    await type('changeInput', 'a')
    await type('changeInput', '')
    expectStep(input(['changeInput=a', 'changeInput='], CHANGE))
    getInput('changeInput').blur()
    await flush()
    expectStep({ errors: CHANGE })
  })

  it('validate-only: runs the rules without showing the result', async () => {
    const USERNAME = { username: 'Please enter Username' }
    const onSuccess = vi.spyOn(message, 'success').mockImplementation(() => undefined as any)
    const onError = vi.spyOn(message, 'error').mockImplementation(() => undefined as any)
    await openDemo('validate-only')
    await click('Validate Only')
    expectStep({ runs: ['username=', 'password='] })
    expect(onError).toHaveBeenCalledTimes(1)

    await type('username', 'a')
    await type('username', '')
    expectStep(input(['username=a', 'username='], USERNAME))
    // An error that is already there stays
    await click('Validate Only')
    expectStep({ runs: ['username=', 'password='], errors: USERNAME })
    await click('Submit')
    expectStep({ runs: ['username=', 'password='], errors: { ...USERNAME, password: 'Please enter Password' } })

    await type('username', 'a')
    await type('password', 'b')
    expectStep(input(['username=a', 'password=b']))
    await click('Validate Only')
    expectStep({ runs: ['username=a', 'password=b'] })
    expect(onSuccess).toHaveBeenCalledTimes(1)
  })

  describe('validates every input once', () => {
    type Action = [() => Promise<void>, string[], Record<string, string>]

    it.each<[string, () => Action[], any]>([
      ['form-zod', () => [
        [() => type('form-zod_username', 'ab'), ['username=ab'], { username: 'Username must be at least 3 characters' }],
        [() => type('form-zod_username', 'abc'), ['username=abc'], {}],
        [() => type('form-zod_email', 'x'), ['email=x'], { email: 'Please enter a valid email' }],
        [() => type('form-zod_password', 'password'), ['password=password'], { email: 'Please enter a valid email', password: 'Must contain an uppercase letter' }],
        [() => type('form-zod_email', 'a@b.co'), ['email=a@b.co'], { password: 'Must contain an uppercase letter' }],
        [() => type('form-zod_password', 'Password1'), ['password=Password1'], {}],
        [() => type('form-zod_website', 'x'), ['website=x'], { website: 'Please enter a valid URL' }],
        [() => type('form-zod_website', ''), ['website='], {}],
      ], { username: 'abc', email: 'a@b.co', password: 'Password1', website: '' }],
      ['complex-form-control', () => [
        [() => type('username', 'u'), ['username=u'], {}],
        [() => type('username', ''), ['username='], { username: 'Username is required' }],
        [() => select('complex-form_address_province', 'Jiangsu'), ['address.province=Jiangsu'], { username: 'Username is required' }],
        [() => type('complex-form_address_street', 's'), ['address.street=s'], { username: 'Username is required' }],
        [() => type('username', 'v'), ['username=v'], {}],
        [() => type('complex-form_year', '1'), ['year=1'], {}],
        [() => type('complex-form_year', ''), ['year='], { year: 'Please enter year' }],
        [() => type('complex-form_year', '2'), ['year=2'], {}],
        [() => type('complex-form_month', '3'), ['month=3'], {}],
      ], { username: 'v', address: { province: 'Jiangsu', street: 's' }, year: '2', month: '3' }],
      ['customized-form-controls', () => [
        [() => select(document.querySelector('.ant-select')!, 'Dollar'), ['price={"number":0,"currency":"dollar"}'], { price: 'Price must be greater than zero!' }],
        [() => type(0, '5'), ['price={"number":5,"currency":"dollar"}'], {}],
        [() => type(0, ''), ['price={"number":0,"currency":"dollar"}'], { price: 'Price must be greater than zero!' }],
        [() => type(0, '6'), ['price={"number":6,"currency":"dollar"}'], {}],
        [() => select(document.querySelector('.ant-select')!, 'RMB'), ['price={"number":6,"currency":"rmb"}'], {}],
      ], { price: { number: 6, currency: 'rmb' } }],
      ['login', () => [
        [() => type('login_username', 'u'), ['username=u'], {}],
        [() => type('login_password', 'p'), ['password=p'], {}],
        [() => type('login_password', ''), ['password='], { password: 'Please input your Password!' }],
        [() => type('login_password', 'q'), ['password=q'], {}],
      ], { username: 'u', password: 'q', remember: true }],
      ['nest-messages', () => [
        [() => type('nest-messages_user_name', 'u'), ['user.name=u'], {}],
        [() => type('nest-messages_user_name', ''), ['user.name='], { 'user.name': 'Name is required!' }],
        [() => type('nest-messages_user_email', 'e'), ['user.email=e'], { 'user.name': 'Name is required!', 'user.email': 'Email is not a valid email!' }],
        [() => type('nest-messages_user_age', '100'), ['user.age=100'], { 'user.name': 'Name is required!', 'user.email': 'Email is not a valid email!', 'user.age': 'Age must be between 0 and 99' }],
        [() => type('nest-messages_user_name', 'n'), ['user.name=n'], { 'user.email': 'Email is not a valid email!', 'user.age': 'Age must be between 0 and 99' }],
        [() => type('nest-messages_user_age', '9'), ['user.age=9'], { 'user.email': 'Email is not a valid email!' }],
        [() => type('nest-messages_user_email', 'a@b.co'), ['user.email=a@b.co'], {}],
      ], { user: { name: 'n', email: 'a@b.co', age: 9, website: '', introduction: '' } }],
    ])('%s', async (demo, getActions, submitted) => {
      await openDemo(demo)
      for (const [act, values, errors] of getActions()) {
        await act()
        expectStep(input(values, errors))
      }
      await click(document.querySelector('button[type=submit]')!)
      expect(takeStep()).toMatchObject({ changes: [], errors: {} })
      expect(log).toHaveBeenCalledTimes(1)
      expect(log.mock.lastCall.pop()).toEqual(submitted)
    })

    it('form-item-path', async () => {
      const NAME = { 'user.name': 'Please enter User Name' }
      const CITY = { 'addresses.0.city': 'Please enter City' }
      await openDemo('form-item-path')
      await type('user_name', 'a')
      await type('user_name', '')
      expectStep(input(['user.name=a', 'user.name='], NAME))
      await type('user_contact_email', 'a')
      expectStep(input(['user.contact.email=a'], { ...NAME, 'user.contact.email': 'Email is not a valid email' }))
      await type('user_contact_email', 'a@b.co')
      await type('addresses_0_city', 'a')
      await type('addresses_0_city', '')
      expectStep(input(['user.contact.email=a@b.co', 'addresses.0.city=a', 'addresses.0.city='], { ...NAME, ...CITY }))
      // The sibling in the same row has no rules
      await type('addresses_0_street', 's')
      expectStep({ changes: ['addresses.0.street=s'], errors: { ...NAME, ...CITY } })
      expect(getModel()).toEqual({
        user: { name: '', contact: { email: 'a@b.co' } },
        addresses: [{ city: '', street: 's' }],
      })
    })

    it('getValueProps-normalize: the control writes through a computed', async () => {
      const january10 = String(new Date(2024, 0, 10).valueOf())
      await openDemo('getValueProps-normalize')
      await openPicker('getValueProps_date')
      await pickCell('10')
      expectStep(input([`date=${january10}`]))
      expect(getInput('getValueProps_date').value).toBe('2024-01-10')
      await click('.ant-picker-clear')
      expectStep(input(['date='], { date: 'Please enter Date' }))
      expect(getModel()).toEqual({ date: '' })
    })

    it('time-related-controls', async () => {
      const id = (name: string) => `time_related_controls_${name}`
      const MESSAGE = 'Please select time!'
      const fields = ['datePicker', 'dateTimePicker', 'monthPicker', 'rangePicker', 'rangeTimePicker', 'timePicker']
      const errors = Object.fromEntries(fields.map(name => [name, MESSAGE]))
      const nameOf = (value: string) => value.split('=')[0]
      const expectPicked = (name: string, ...formatted: string[]) => {
        delete errors[name]
        const step = takeStep()
        expect(step.runs.map(nameOf)).toEqual([name])
        expect(step.changes.map(nameOf)).toEqual([name])
        expect(step.errors).toEqual(errors)
        expect(visibleErrors()).toHaveLength(Object.keys(errors).length)
        expect([getModel()[name]].flat().map(date => date.format('YYYY-MM-DD HH:mm:ss'))).toEqual(formatted)
      }
      await openDemo('time-related-controls')
      await click('Submit')
      expect(takeStep()).toMatchObject({ runs: { length: 6 }, changes: [], errors })

      await openPicker(id('datePicker'))
      await pickCell('10')
      expectPicked('datePicker', '2024-01-10 00:00:00')
      await openPicker(id('monthPicker'))
      await pickCell('Mar')
      expectPicked('monthPicker', '2024-03-15 00:00:00')

      // Nothing happens before the value is confirmed or complete
      await openPicker(id('dateTimePicker'))
      await pickCell('10')
      expectStep({ errors })
      await pickOk()
      expectPicked('dateTimePicker', '2024-01-10 00:00:00')
      await openPicker(id('rangePicker'))
      await pickCell('10')
      expectStep({ errors })
      await pickCell('12')
      expectPicked('rangePicker', '2024-01-10 00:00:00', '2024-01-12 00:00:00')
      await openPicker(id('rangeTimePicker'))
      await pickCell('10')
      await pickOk()
      expectStep({ errors })
      await pickCell('12')
      await pickOk()
      expectPicked('rangeTimePicker', '2024-01-10 00:00:00', '2024-01-12 00:00:00')
      await openPicker(id('timePicker'))
      await click(lastPopup().querySelector('.ant-picker-now')!)
      expect(takeStep()).toMatchObject({ runs: { length: 1 }, changes: { length: 1 } })

      await click('.ant-picker-clear')
      expect(takeStep().errors).toEqual({ datePicker: MESSAGE })
    })

    it('validate-other', async () => {
      await openDemo('validate-other')
      await select('validate_other_select', 'China')
      await select('validate_other_selectMultiple', 'Red')
      await select('validate_other_selectMultiple', 'Blue')
      await select('validate_other_selectMultiple', 'Red')
      expectStep(input(['select=china', 'selectMultiple=["red"]', 'selectMultiple=["red","blue"]', 'selectMultiple=["blue"]']))
      await click('.ant-switch')
      await check('input[type=checkbox]', true, 2)
      expectStep({ changes: ['switch=true', 'checkboxGroup=["A","B","C"]'] })
      await check('input[type=radio]', true, 4)
      expectStep(input(['radioButton=b']))
      await click('.ant-select-selection-item-remove')
      expectStep(input(['selectMultiple=[]'], { selectMultiple: 'Please select your favourite colors!' }))
    })
  })

  it('useWatch: reports every input once to the form and to the watcher', async () => {
    await openDemo('useWatch')
    await type('username', 'a')
    await type('age', '1')
    expectStep({ changes: ['username=a', 'age=1'] })
    expect(log.mock.calls).toEqual([
      ['form values changed:', { username: 'a', age: 18 }],
      ['form values changed:', { username: 'a', age: 1 }],
    ])
    expect(JSON.parse(document.querySelector('pre')!.textContent!)).toEqual({ username: 'a', age: 1 })
  })

  it('ref-item: focuses the controls', async () => {
    await openDemo('ref-item')
    await click('Focus Form.Item')
    expect(document.activeElement!.id).toBe('test')
    await click('Focus List Item')
    expect(document.activeElement!.id).toBe('list_0')
  })
})
