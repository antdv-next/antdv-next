import type { FormInstance } from '..'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { defineComponent, nextTick, reactive, ref, watch } from 'vue'
import Form, { FormItem } from '..'
import Input from '../../input'
import { enableAutoUnmount, mount } from '/@tests/utils'

enableAutoUnmount(afterEach)

interface Row { id: number, first: string, last?: string }

const texts: Record<number, string> = { 1: 'a', 2: 'bbb', 3: 'c', 4: 'd', 5: 'x', 6: 'yyy', 7: 'z' }
const rowsOf = (ids: number[]): Row[] => ids.map(id => ({ id, first: texts[id]! }))

async function flush(ms = 50) {
  await nextTick()
  await vi.advanceTimersByTimeAsync(ms)
}

type Setter = (form: FormInstance, name: string, value: any) => void
const setters: [string, Setter][] = [
  ['setFieldValue', (form, name, value) => form.setFieldValue(name, value)],
  ['setFieldsValue', (form, name, value) => form.setFieldsValue({ [name]: value })],
  ['setFields', (form, name, value) => form.setFields([{ name, value }])],
]

type KeyMode = 'id' | 'index'

/** A rule that needs three characters. Its message holds the value, so a result on the wrong row shows. */
function createRule(delay = 0) {
  const calls: string[] = []
  const rule = {
    validator: async (rule: any, value: any) => {
      calls.push(`${rule.field}=${value}`)
      if (delay)
        await new Promise(resolve => setTimeout(resolve, delay))
      if ((value ?? '').length < 3)
        throw new Error(`BAD ${value}`)
    },
  }
  return { calls, rule }
}

function setupUsers(ids: number[], keyMode: KeyMode, { delay = 0, itemProps = {}, formProps = {} }: any = {}) {
  const model = reactive({ users: rowsOf(ids) })
  const form = ref<FormInstance>()
  const { calls, rule } = createRule(delay)
  const changes: any[] = []
  const onFinish = vi.fn()
  const wrapper = mount(() => (
    <Form ref={form} model={model} onValuesChange={(changed: any) => changes.push(JSON.parse(JSON.stringify(changed)))} onFinish={onFinish} {...formProps}>
      {model.users.map((user, index) => (
        <div class="row" key={keyMode === 'id' ? user.id : index}>
          <FormItem name={['users', index, 'first']} rules={[rule]} {...itemProps}>
            <Input v-model:value={user.first} />
          </FormItem>
        </div>
      ))}
    </Form>
  ))
  /** What the page shows: the value of each row and its error */
  const view = () => wrapper.findAll('.row').map((node) => {
    const error = node.findAll('.ant-form-item-explain-error').map(item => item.text()).join()
    return node.find('input').element.value + (error && ` [${error}]`)
  })
  const input = (index: number, value: string) => wrapper.findAll('input')[index]!.setValue(value)
  const clear = () => {
    calls.length = 0
    changes.length = 0
  }
  return { model, form: form.value!, calls, changes, onFinish, wrapper, view, input, clear }
}

beforeEach(() => {
  vi.useFakeTimers()
})

afterEach(() => {
  vi.useRealTimers()
})

describe('the whole list of objects', () => {
  const ops: [string, number[], Record<KeyMode, string[]>][] = [
    ['appends a row', [1, 2, 3, 4], { id: ['a [BAD a]', 'bbb', 'c [BAD c]', 'd'], index: ['a [BAD a]', 'bbb', 'c [BAD c]', 'd'] }],
    ['inserts a row at the head', [4, 1, 2, 3], { id: ['d', 'a [BAD a]', 'bbb', 'c [BAD c]'], index: ['d', 'a', 'bbb', 'c'] }],
    ['inserts a row in the middle', [1, 4, 2, 3], { id: ['a [BAD a]', 'd', 'bbb', 'c [BAD c]'], index: ['a [BAD a]', 'd', 'bbb', 'c'] }],
    ['removes the first row', [2, 3], { id: ['bbb', 'c [BAD c]'], index: ['bbb', 'c'] }],
    ['removes the middle row', [1, 3], { id: ['a [BAD a]', 'c [BAD c]'], index: ['a [BAD a]', 'c'] }],
    ['removes the last row', [1, 2], { id: ['a [BAD a]', 'bbb'], index: ['a [BAD a]', 'bbb'] }],
    ['swaps two rows', [3, 2, 1], { id: ['c [BAD c]', 'bbb', 'a [BAD a]'], index: ['c', 'bbb', 'a'] }],
    ['rotates the rows', [2, 3, 1], { id: ['bbb', 'c [BAD c]', 'a [BAD a]'], index: ['bbb', 'c', 'a'] }],
    ['replaces all rows', [5, 6, 7], { id: ['x', 'yyy', 'z'], index: ['x', 'yyy', 'z'] }],
    ['writes a copy with the same content', [1, 2, 3], { id: ['a [BAD a]', 'bbb', 'c [BAD c]'], index: ['a [BAD a]', 'bbb', 'c [BAD c]'] }],
  ]

  describe.each<KeyMode>(['id', 'index'])('key by %s', (keyMode) => {
    describe.each(setters)('%s', (_, setValue) => {
      it.each(ops)('%s without a validation', async (_title, ids, expected) => {
        const { model, form, calls, changes, onFinish, view, input, clear } = setupUsers([1, 2, 3], keyMode)
        await form.validateFields().catch(() => {})
        await flush()
        expect(view()).toEqual(['a [BAD a]', 'bbb', 'c [BAD c]'])
        clear()

        setValue(form, 'users', rowsOf(ids))
        await flush()
        expect(calls).toEqual([])
        expect(model.users).toEqual(rowsOf(ids))
        expect(view()).toEqual(expected[keyMode])

        // The next user input of every row validates this row only, once
        for (let index = 0; index < ids.length; index += 1) {
          clear()
          await input(index, `n${index}`)
          await flush()
          expect(calls).toEqual([`users.${index}.first=n${index}`])
          expect(changes).toHaveLength(1)
          expect(changes[0].users[index]).toEqual({ first: `n${index}` })
        }
        expect(view()).toEqual(ids.map((_, index) => `n${index} [BAD n${index}]`))

        for (let index = 0; index < ids.length; index += 1)
          await input(index, `good${index}`)
        await flush()
        form.submit()
        await flush()
        expect(onFinish).toHaveBeenCalledTimes(1)
        expect(onFinish.mock.calls[0]![0]).toEqual({ users: ids.map((_, index) => ({ first: `good${index}` })) })
      })

      it('empties the list and fills it again', async () => {
        const { form, calls, view, input } = setupUsers([1, 2, 3], keyMode)
        await form.validateFields().catch(() => {})
        await flush()
        calls.length = 0

        setValue(form, 'users', [])
        await flush()
        expect(view()).toEqual([])
        expect(form.getFieldsError()).toEqual([])

        // Same content as before, but new rows: no error may come back
        setValue(form, 'users', rowsOf([1, 2]))
        await flush()
        expect(view()).toEqual(['a', 'bbb'])
        expect(calls).toEqual([])

        await input(0, 'aa')
        await flush()
        expect(calls).toEqual(['users.0.first=aa'])
        expect(view()).toEqual(['aa [BAD aa]', 'bbb'])
      })
    })
  })
})

type Context = ReturnType<typeof setupUsers>

/** Three rows that show the result of `validateFields`: `a` and `c` are too short. */
async function setupErrors(keyMode: KeyMode, options?: any) {
  const context = setupUsers([1, 2, 3], keyMode, options)
  await context.form.validateFields().catch(() => {})
  await flush()
  expect(context.view()).toEqual(['a [BAD a]', 'bbb', 'c [BAD c]'])
  context.clear()
  return context
}

/** The next input of every row must validate this row once, and nothing else */
async function expectInputsToValidate({ calls, changes, input, clear, model }: Context) {
  for (let index = 0; index < model.users.length; index += 1) {
    clear()
    await input(index, `n${index}`)
    await flush()
    expect(calls).toEqual([`users.${index}.first=n${index}`])
    expect(changes).toHaveLength(1)
  }
}

describe.each<KeyMode>(['id', 'index'])('one row, key by %s', (keyMode) => {
  it.each<[string, (form: FormInstance) => void]>([
    ['setFieldValue on the item', form => form.setFieldValue(['users', 0, 'first'], 'x')],
    ['setFieldValue on the row', form => form.setFieldValue(['users', 0], { id: 1, first: 'x' })],
    ['setFieldValue with a string path', form => form.setFieldValue('users.0.first', 'x')],
    ['setFields on the item', form => form.setFields([{ name: ['users', 0, 'first'], value: 'x' }])],
    ['setFields on the row', form => form.setFields([{ name: ['users', 0], value: { id: 1, first: 'x' } }])],
    ['setFieldsValue with the other rows', form => form.setFieldsValue({ users: [{ id: 1, first: 'x' }, ...rowsOf([2, 3])] })],
  ])('drops only the result of this row: %s', async (_, write) => {
    const context = await setupErrors(keyMode)
    write(context.form)
    await flush()
    expect(context.calls).toEqual([])
    expect(context.model.users).toEqual([{ id: 1, first: 'x' }, ...rowsOf([2, 3])])
    expect(context.view()).toEqual(['x', 'bbb', 'c [BAD c]'])
    expect(context.form.isFieldTouched(['users', 0, 'first'])).toBe(true)
    expect(context.form.isFieldTouched(['users', 1, 'first'])).toBe(false)
    await expectInputsToValidate(context)
  })

  it.each<[string, (form: FormInstance, rows: Row[]) => void]>([
    ['setFieldValue', (form, rows) => {
      form.setFieldValue(['users', 0], rows[2])
      form.setFieldValue(['users', 2], rows[0])
    }],
    ['setFields', (form, rows) => form.setFields([{ name: ['users', 0], value: rows[2] }, { name: ['users', 2], value: rows[0] }])],
  ])('swaps two rows by writing both: %s', async (_, write) => {
    const context = await setupErrors(keyMode)
    write(context.form, [...context.model.users])
    await flush()
    expect(context.calls).toEqual([])
    expect(context.model.users).toEqual(rowsOf([3, 2, 1]))
    expect(context.view()).toEqual(keyMode === 'id' ? ['c [BAD c]', 'bbb', 'a [BAD a]'] : ['c', 'bbb', 'a'])
    await expectInputsToValidate(context)
  })

  // E.g. shares or numbers that depend on the whole list
  it.each<[string, (context: Context) => void, string[]]>([
    ['removes a row', ({ form, model }) => form.setFieldValue('users', model.users.slice(1)), ['n0', 'n1']],
    ['adds a row at the head', ({ form, model }) => form.setFieldsValue({ users: [...rowsOf([4]), ...model.users] }), ['n0', 'n1', 'n2', 'n3']],
    ['reverses the rows', ({ form, model }) => form.setFields([{ name: 'users', value: [...model.users].reverse() }]), ['n0', 'n1', 'n2']],
  ])('%s and then writes every item in the same tick', async (_, write, expected) => {
    const context = await setupErrors(keyMode)
    write(context)
    expected.forEach((value, index) => context.form.setFieldValue(['users', index, 'first'], value))
    await flush()
    expect(context.calls).toEqual([])
    expect(context.view()).toEqual(expected)
  })

  it.each<[string, (context: Context) => void, string[]]>([
    ['removes a row', ({ form, model }) => form.setFieldValue('users', model.users.slice(1)), ['n1', 'n2']],
    ['adds a row at the head', ({ form, model }) => form.setFieldsValue({ users: [...rowsOf([4]), ...model.users] }), ['d', 'n0', 'n1', 'n2']],
    ['reverses the rows', ({ form, model }) => form.setFields([{ name: 'users', value: [...model.users].reverse() }]), ['n2', 'n1', 'n0']],
  ])('writes every item and then %s in the same tick', async (_, write, expected) => {
    const context = await setupErrors(keyMode)
    ;[0, 1, 2].forEach(index => context.form.setFieldValue(['users', index, 'first'], `n${index}`))
    write(context)
    await flush()
    expect(context.calls).toEqual([])
    expect(context.view()).toEqual(expected)
  })

  it('writes an item behind the end of the list', async () => {
    const context = await setupErrors(keyMode)
    context.form.setFieldValue(['users', 3], { id: 4, first: 'x' })
    await flush()
    expect(context.calls).toEqual([])
    expect(context.view()).toEqual(['a [BAD a]', 'bbb', 'c [BAD c]', 'x'])
    await expectInputsToValidate(context)
  })
})

describe('rows changed directly in the model', () => {
  const ops: [string, (model: { users: Row[] }) => void, { id: string[], index: string[], calls: string[] }][] = [
    ['push', model => model.users.push(...rowsOf([4])), {
      id: ['a [BAD a]', 'bbb', 'c [BAD c]', 'd'],
      index: ['a [BAD a]', 'bbb', 'c [BAD c]', 'd'],
      calls: [],
    }],
    ['unshift', model => model.users.unshift(...rowsOf([4])), {
      id: ['d', 'a [BAD a]', 'bbb', 'c [BAD c]'],
      // The last item is new, so it has nothing to compare with
      index: ['d [BAD d]', 'a [BAD a]', 'bbb', 'c'],
      calls: ['users.0.first=d', 'users.1.first=a', 'users.2.first=bbb'],
    }],
    ['insert by splice', model => model.users.splice(1, 0, ...rowsOf([4])), {
      id: ['a [BAD a]', 'd', 'bbb', 'c [BAD c]'],
      index: ['a [BAD a]', 'd [BAD d]', 'bbb', 'c'],
      calls: ['users.1.first=d', 'users.2.first=bbb'],
    }],
    ['remove the first by splice', model => model.users.splice(0, 1), {
      id: ['bbb', 'c [BAD c]'],
      index: ['bbb', 'c [BAD c]'],
      calls: ['users.0.first=bbb', 'users.1.first=c'],
    }],
    ['remove the middle by splice', model => model.users.splice(1, 1), {
      id: ['a [BAD a]', 'c [BAD c]'],
      index: ['a [BAD a]', 'c [BAD c]'],
      calls: ['users.1.first=c'],
    }],
    ['pop', model => model.users.pop(), { id: ['a [BAD a]', 'bbb'], index: ['a [BAD a]', 'bbb'], calls: [] }],
    ['remove all', model => model.users.splice(0), { id: [], index: [], calls: [] }],
    ['reverse', model => model.users.reverse(), {
      id: ['c [BAD c]', 'bbb', 'a [BAD a]'],
      index: ['c [BAD c]', 'bbb', 'a [BAD a]'],
      calls: ['users.0.first=c', 'users.2.first=a'],
    }],
    ['sort', model => model.users.sort((a, b) => b.first.localeCompare(a.first)), {
      id: ['c [BAD c]', 'bbb', 'a [BAD a]'],
      index: ['c [BAD c]', 'bbb', 'a [BAD a]'],
      calls: ['users.0.first=c', 'users.2.first=a'],
    }],
    ['assign a filtered list', (model) => { model.users = model.users.filter(user => user.id !== 1) }, {
      id: ['bbb', 'c [BAD c]'],
      index: ['bbb', 'c [BAD c]'],
      calls: ['users.0.first=bbb', 'users.1.first=c'],
    }],
    ['assign a copy', (model) => { model.users = rowsOf([1, 2, 3]) }, {
      id: ['a [BAD a]', 'bbb', 'c [BAD c]'],
      index: ['a [BAD a]', 'bbb', 'c [BAD c]'],
      calls: [],
    }],
    ['assign other rows', (model) => { model.users = rowsOf([5, 6, 7]) }, {
      id: ['x', 'yyy', 'z'],
      index: ['x [BAD x]', 'yyy', 'z [BAD z]'],
      calls: ['users.0.first=x', 'users.1.first=yyy', 'users.2.first=z'],
    }],
  ]

  it.each(ops)('validates nothing with stable keys: %s', async (_, run, expected) => {
    const context = await setupErrors('id')
    run(context.model)
    await flush()
    expect(context.calls).toEqual([])
    expect(context.changes).toEqual([])
    expect(context.view()).toEqual(expected.id)
    await expectInputsToValidate(context)
  })

  it.each(ops)('validates the shifted rows with index keys: %s', async (_, run, expected) => {
    const context = await setupErrors('index')
    run(context.model)
    await flush()
    expect(context.calls).toEqual(expected.calls)
    expect(context.changes).toHaveLength(expected.calls.length)
    expect(context.view()).toEqual(expected.index)
    await expectInputsToValidate(context)
  })
})

describe('a form method and a direct change in the same tick', () => {
  const itemSetters: [string, (form: FormInstance, index: number, value: string) => void][] = [
    ['setFieldValue', (form, index, value) => form.setFieldValue(['users', index, 'first'], value)],
    ['setFields', (form, index, value) => form.setFields([{ name: ['users', index, 'first'], value }])],
  ]

  describe.each(itemSetters)('%s on an item', (_, setItem) => {
    it.each<[string, KeyMode, (context: Context) => void, string[], string[]]>([
      ['before push', 'id', ({ form, model }) => {
        setItem(form, 0, 'x')
        model.users.push(...rowsOf([4]))
      }, [], ['x', 'bbb', 'c [BAD c]', 'd']],
      ['before push', 'index', ({ form, model }) => {
        setItem(form, 0, 'x')
        model.users.push(...rowsOf([4]))
      }, [], ['x', 'bbb', 'c [BAD c]', 'd']],
      ['after push, on the new row', 'id', ({ form, model }) => {
        model.users.push(...rowsOf([4]))
        setItem(form, 3, 'x')
      }, [], ['a [BAD a]', 'bbb', 'c [BAD c]', 'x']],
      ['after push, on the new row', 'index', ({ form, model }) => {
        model.users.push(...rowsOf([4]))
        setItem(form, 3, 'x')
      }, [], ['a [BAD a]', 'bbb', 'c [BAD c]', 'x']],
      ['after unshift, on a moved row', 'id', ({ form, model }) => {
        model.users.unshift(...rowsOf([4]))
        setItem(form, 1, 'x')
      }, [], ['d', 'x', 'bbb', 'c [BAD c]']],
      ['after a removal, on a moved row', 'id', ({ form, model }) => {
        model.users.splice(0, 1)
        setItem(form, 0, 'x')
      }, [], ['x', 'c [BAD c]']],
      ['before the last row is removed', 'id', ({ form, model }) => {
        setItem(form, 0, 'x')
        model.users.splice(2, 1)
      }, [], ['x', 'bbb']],
      ['before the last row is removed', 'index', ({ form, model }) => {
        setItem(form, 0, 'x')
        model.users.splice(2, 1)
      }, [], ['x', 'bbb']],
      // The direct change shifts the rows behind it, the written item is not one of them
      ['before a later row is removed', 'index', ({ form, model }) => {
        setItem(form, 0, 'x')
        model.users.splice(1, 1)
      }, ['users.1.first=c'], ['x', 'c [BAD c]']],
    ])('%s, key by %s', async (_title, keyMode, run, calls, rows) => {
      const context = await setupErrors(keyMode)
      run(context)
      await flush()
      expect(context.calls).toEqual(calls)
      expect(context.view()).toEqual(rows)
      await expectInputsToValidate(context)
    })
  })

  describe.each(setters)('%s on the list', (_, setValue) => {
    it.each<[string, KeyMode, (context: Context) => void, string[], string[]]>([
      ['the same list after splice', 'id', ({ form, model }) => {
        model.users.splice(0, 1)
        setValue(form, 'users', [...model.users])
      }, [], ['bbb', 'c [BAD c]']],
      ['the same list after splice', 'index', ({ form, model }) => {
        model.users.splice(0, 1)
        setValue(form, 'users', [...model.users])
      }, ['users.0.first=bbb', 'users.1.first=c'], ['bbb', 'c [BAD c]']],
      ['new rows after splice', 'id', ({ form, model }) => {
        model.users.splice(0, 1)
        setValue(form, 'users', rowsOf([5, 6]))
      }, [], ['x', 'yyy']],
      ['a longer list before splice', 'id', ({ form, model }) => {
        setValue(form, 'users', rowsOf([1, 2, 3, 4]))
        model.users.splice(0, 1)
      }, [], ['bbb', 'c [BAD c]', 'd']],
      ['new rows before splice', 'id', ({ form, model }) => {
        setValue(form, 'users', rowsOf([5, 6, 7]))
        model.users.splice(0, 1)
      }, [], ['yyy', 'z']],
      ['new rows before push', 'index', ({ form, model }) => {
        setValue(form, 'users', rowsOf([5, 6]))
        model.users.push(...rowsOf([4]))
      }, ['users.2.first=d'], ['x', 'yyy', 'd [BAD d]']],
      ['a longer list before push', 'index', ({ form, model }) => {
        setValue(form, 'users', rowsOf([5, 6, 7]))
        model.users.push(...rowsOf([4]))
      }, [], ['x', 'yyy', 'z', 'd']],
    ])('%s, key by %s', async (_title, keyMode, run, calls, rows) => {
      const context = await setupErrors(keyMode)
      run(context)
      await flush()
      expect(context.calls).toEqual(calls)
      expect(context.view()).toEqual(rows)
      await expectInputsToValidate(context)
    })
  })
})

describe('a form method right after user input', () => {
  describe.each(setters)('%s', (_, setValue) => {
    it.each<[string, KeyMode, (rows: Row[]) => Row[], string[], string[]]>([
      ['writes the entered value back', 'id', rows => rows.map(row => ({ ...row })), ['users.1.first=q'], ['a [BAD a]', 'q [BAD q]', 'c [BAD c]']],
      ['writes the entered value back', 'index', rows => rows.map(row => ({ ...row })), ['users.1.first=q'], ['a [BAD a]', 'q [BAD q]', 'c [BAD c]']],
      ['changes the other rows', 'id', rows => rows.map(row => row.id === 2 ? row : { ...row, first: 'x' }), ['users.1.first=q'], ['x', 'q [BAD q]', 'x']],
      ['changes the other rows', 'index', rows => rows.map(row => row.id === 2 ? row : { ...row, first: 'x' }), ['users.1.first=q'], ['x', 'q [BAD q]', 'x']],
      ['changes the entered value', 'id', rows => rows.map(row => ({ ...row, first: row.first.toUpperCase() })), ['users.1.first=Q'], ['A', 'Q [BAD Q]', 'C']],
      ['changes the entered value', 'index', rows => rows.map(row => ({ ...row, first: row.first.toUpperCase() })), ['users.1.first=Q'], ['A', 'Q [BAD Q]', 'C']],
      ['appends a row', 'id', rows => [...rows, ...rowsOf([4])], ['users.1.first=q'], ['a [BAD a]', 'q [BAD q]', 'c [BAD c]', 'd']],
      ['appends a row', 'index', rows => [...rows, ...rowsOf([4])], ['users.1.first=q'], ['a [BAD a]', 'q [BAD q]', 'c [BAD c]', 'd']],
      ['moves the row down', 'id', rows => [...rowsOf([4]), ...rows], ['users.2.first=q'], ['d', 'a [BAD a]', 'q [BAD q]', 'c [BAD c]']],
      ['moves the row up', 'id', rows => rows.slice(1), ['users.0.first=q'], ['q [BAD q]', 'c [BAD c]']],
      ['removes the row', 'id', rows => rows.filter(row => row.id !== 2), [], ['a [BAD a]', 'c [BAD c]']],
      ['replaces all rows', 'id', () => rowsOf([5, 6, 7]), [], ['x', 'yyy', 'z']],
    ])('%s, key by %s', async (_title, keyMode, next, calls, rows) => {
      const context = await setupErrors(keyMode)
      // Not awaited: both happen before the next flush
      context.input(1, 'q')
      setValue(context.form, 'users', next([...context.model.users]))
      await flush()
      expect(context.calls).toEqual(calls)
      expect(context.view()).toEqual(rows)
      await expectInputsToValidate(context)
    })

    it('keeps the result of the input when it writes the list in a later tick', async () => {
      const context = await setupErrors('index')
      await context.input(1, 'q')
      await flush()
      setValue(context.form, 'users', [...context.model.users, ...rowsOf([4])])
      await flush()
      expect(context.calls).toEqual(['users.1.first=q'])
      expect(context.view()).toEqual(['a [BAD a]', 'q [BAD q]', 'c [BAD c]', 'd'])
    })
  })
})

describe('a validation that runs while its row is moved or removed', () => {
  const head = rowsOf([4])
  const ops: [string, KeyMode, (context: Context) => void, string[], string[]][] = [
    ['the row before it is spliced', 'id', ({ model }) => model.users.splice(0, 1), ['q [BAD q]', 'c'], ['users,0,first:BAD q']],
    ['the row itself is spliced', 'id', ({ model }) => model.users.splice(1, 1), ['a', 'c'], []],
    ['a row is unshifted', 'id', ({ model }) => model.users.unshift(...head), ['d', 'a', 'q [BAD q]', 'c'], ['users,2,first:BAD q']],
    ['the row before it is removed by setFieldValue', 'id', ({ form, model }) => form.setFieldValue('users', model.users.slice(1)), ['q [BAD q]', 'c'], ['users,0,first:BAD q']],
    ['the row itself is removed by setFieldsValue', 'id', ({ form, model }) => form.setFieldsValue({ users: model.users.filter(user => user.id !== 2) }), ['a', 'c'], []],
    ['a row is added at the head by setFields', 'id', ({ form, model }) => form.setFields([{ name: 'users', value: [...head, ...model.users] }]), ['d', 'a', 'q [BAD q]', 'c'], ['users,2,first:BAD q']],
    // With index keys the item stays and gets the value of another row
    ['the row before it is removed by setFieldValue', 'index', ({ form, model }) => form.setFieldValue('users', model.users.slice(1)), ['q', 'c'], []],
    ['the row itself is removed by setFieldsValue', 'index', ({ form, model }) => form.setFieldsValue({ users: model.users.filter(user => user.id !== 2) }), ['a', 'c'], []],
    ['a row is added at the head by setFields', 'index', ({ form, model }) => form.setFields([{ name: 'users', value: [...head, ...model.users] }]), ['d', 'a', 'q', 'c'], []],
    ['the other rows are swapped by setFieldValue', 'index', ({ form, model }) => form.setFieldValue('users', [...model.users].reverse()), ['c', 'q [BAD q]', 'a'], ['users,1,first:BAD q']],
    ['the row itself is spliced', 'index', ({ model }) => model.users.splice(1, 1), ['a', 'c [BAD c]'], ['users,1,first:BAD c']],
  ]

  it.each(ops)('async rule: %s, key by %s', async (_, keyMode, run, rows, results) => {
    const onValidate = vi.fn()
    const context = setupUsers([1, 2, 3], keyMode, { delay: 30, formProps: { onValidate } })
    await context.input(1, 'q')
    expect(context.form.isFieldValidating(['users', 1, 'first'])).toBe(true)
    run(context)
    await flush(100)
    expect(context.calls[0]).toBe('users.1.first=q')
    expect(context.view()).toEqual(rows)
    expect(onValidate.mock.calls.map(([name, , errors]) => `${name}:${errors}`)).toEqual(results)
    expect(context.form.isFieldsValidating()).toBe(false)
  })

  it.each(ops)('validateDebounce: %s, key by %s', async (_, keyMode, run, rows, results) => {
    const context = setupUsers([1, 2, 3], keyMode, { itemProps: { validateDebounce: 30 } })
    await context.input(1, 'q')
    expect(context.calls).toEqual([])
    run(context)
    await flush(100)
    // Only the value and the path at the end of the wait are validated
    expect(context.calls).toEqual(results.map((result) => {
      const [name, error] = result.split(':')
      return `${name!.replace(/,/g, '.')}=${error!.slice(4)}`
    }))
    expect(context.view()).toEqual(rows)
    expect(context.form.isFieldsValidating()).toBe(false)
  })

  it.each(setters)('gives nothing to a new row at the same index: %s', async (_, setValue) => {
    const context = setupUsers([1, 2, 3], 'index', { delay: 30 })
    await context.input(1, 'q')
    setValue(context.form, 'users', [])
    await nextTick()
    setValue(context.form, 'users', [{ id: 1, first: 'a' }, { id: 2, first: 'q' }])
    await flush(100)
    expect(context.calls).toEqual(['users.1.first=q'])
    expect(context.view()).toEqual(['a', 'q'])
  })
})

const errorsOf = (form: FormInstance) => Object.fromEntries(form.getFieldsError().map(({ name, errors }) => [name.join('.'), errors.join()]))

describe('a list of strings whose keys come from another ref', () => {
  function setupNames(initial: string[], useKeys: boolean) {
    const model = reactive({ names: initial })
    const keys = ref(initial.map((_, index) => index + 1))
    const form = ref<FormInstance>()
    const { calls, rule } = createRule()
    const onFinish = vi.fn()
    const wrapper = mount(() => (
      <Form ref={form} model={model} onFinish={onFinish}>
        {(useKeys ? keys.value : model.names).map((key, index) => (
          <FormItem key={useKeys ? key : index} name={['names', index]} rules={[rule]}>
            <Input v-model:value={model.names[index]} />
          </FormItem>
        ))}
      </Form>
    ))
    return { model, keys, form: form.value!, calls, onFinish, wrapper }
  }

  const ops: [string, number[], string[], Record<string, string>][] = [
    ['append', [1, 2, 3, 4], ['a', 'bbb', 'c', 'd'], { 'names.0': 'BAD a', 'names.1': '', 'names.2': 'BAD c', 'names.3': '' }],
    ['insert at the head', [4, 1, 2, 3], ['d', 'a', 'bbb', 'c'], { 'names.0': '', 'names.1': 'BAD a', 'names.2': '', 'names.3': 'BAD c' }],
    ['remove the first', [2, 3], ['bbb', 'c'], { 'names.0': '', 'names.1': 'BAD c' }],
    ['remove the middle', [1, 3], ['a', 'c'], { 'names.0': 'BAD a', 'names.1': 'BAD c' }],
    ['swap', [3, 2, 1], ['c', 'bbb', 'a'], { 'names.0': 'BAD c', 'names.1': '', 'names.2': 'BAD a' }],
  ]

  describe.each([true, false])('keys first: %s', (keysFirst) => {
    it.each(ops.flatMap(op => setters.map(([name, setValue]) => [...op, name, setValue] as const)))('%s keeps the errors with their rows', async (_title, nextKeys, names, errors, _name, setValue) => {
      const { model, keys, form, calls, onFinish, wrapper } = setupNames(['a', 'bbb', 'c'], true)
      await form.validateFields().catch(() => {})
      calls.length = 0

      if (keysFirst)
        keys.value = nextKeys
      setValue(form, 'names', [...names])
      if (!keysFirst)
        keys.value = nextKeys
      await flush()
      expect(calls).toEqual([])
      expect(model.names).toEqual(names)
      expect(errorsOf(form)).toEqual(errors)

      for (const [index, node] of wrapper.findAll('input').entries())
        await node.setValue(`good${index}`)
      await flush()
      expect(calls).toEqual(names.map((_, index) => `names.${index}=good${index}`))
      form.submit()
      await flush()
      expect(onFinish.mock.calls.map(([values]) => values)).toEqual([{ names: names.map((_, index) => `good${index}`) }])
    })
  })

  it.each(setters)('replaces, empties and refills the list with index keys: %s', async (_, setValue) => {
    const { model, form, calls, wrapper } = setupNames(['a', 'bbb'], false)
    await form.validateFields().catch(() => {})
    calls.length = 0
    for (const names of [['a', 'c', 'd'], [], ['x'], ['x', 'y']]) {
      setValue(form, 'names', [...names])
      await flush()
      expect(model.names).toEqual(names)
      expect(wrapper.findAll('input').map(node => node.element.value)).toEqual(names)
    }
    expect(calls).toEqual([])
    expect(errorsOf(form)).toEqual({ 'names.0': '', 'names.1': '' })
    await wrapper.findAll('input')[1]!.setValue('yy')
    await flush()
    expect(calls).toEqual(['names.1=yy'])
  })

  it('changes one string without touching the others', async () => {
    const { model, form, calls } = setupNames(['a', 'bbb', 'c'], false)
    await form.validateFields().catch(() => {})
    calls.length = 0
    form.setFieldValue(['names', 0], 'x')
    form.setFields([{ name: ['names', 1], value: 'y' }])
    await flush()
    expect(model.names).toEqual(['x', 'y', 'c'])
    expect(calls).toEqual([])
    expect(errorsOf(form)).toEqual({ 'names.0': '', 'names.1': '', 'names.2': 'BAD c' })
  })
})

describe('a list in a list', () => {
  interface Group { id: number, title: string, list: Row[] }

  const createGroups = (): Group[] => [
    { id: 1, title: 'g', list: rowsOf([1, 2]) },
    { id: 2, title: 'h', list: rowsOf([3, 4]) },
  ]

  async function setupGroups(keyMode: KeyMode) {
    const model = reactive({ groups: createGroups() })
    const form = ref<FormInstance>()
    const { calls, rule } = createRule()
    const wrapper = mount(() => (
      <Form ref={form} model={model}>
        {model.groups.map((group, i) => (
          <section key={keyMode === 'id' ? group.id : i}>
            <FormItem name={['groups', i, 'title']} rules={[rule]}><Input v-model:value={group.title} /></FormItem>
            {group.list.map((row, j) => (
              <FormItem key={keyMode === 'id' ? row.id : j} name={['groups', i, 'list', j, 'first']} rules={[rule]}>
                <Input v-model:value={row.first} />
              </FormItem>
            ))}
          </section>
        ))}
      </Form>
    ))
    await form.value!.validateFields().catch(() => {})
    expect(errorsOf(form.value!)).toEqual({
      'groups.0.title': 'BAD g',
      'groups.0.list.0.first': 'BAD a',
      'groups.0.list.1.first': '',
      'groups.1.title': 'BAD h',
      'groups.1.list.0.first': 'BAD c',
      'groups.1.list.1.first': 'BAD d',
    })
    calls.length = 0
    const input = (index: number, value: string) => wrapper.findAll('input')[index]!.setValue(value)
    return { model, form: form.value!, calls, input }
  }

  const other = { 'groups.1.title': 'BAD h', 'groups.1.list.0.first': 'BAD c', 'groups.1.list.1.first': 'BAD d' }
  it.each<[string, KeyMode, (form: FormInstance) => void, Record<string, string>]>([
    ['removes an inner row', 'id', form => form.setFieldValue(['groups', 0, 'list'], rowsOf([2])), { 'groups.0.title': 'BAD g', 'groups.0.list.0.first': '', ...other }],
    ['removes an inner row', 'index', form => form.setFieldValue(['groups', 0, 'list'], rowsOf([2])), { 'groups.0.title': 'BAD g', 'groups.0.list.0.first': '', ...other }],
    ['inserts an inner row', 'id', form => form.setFields([{ name: ['groups', 0, 'list'], value: rowsOf([5, 1, 2]) }]), { 'groups.0.title': 'BAD g', 'groups.0.list.0.first': '', 'groups.0.list.1.first': 'BAD a', 'groups.0.list.2.first': '', ...other }],
    ['changes an inner item', 'id', form => form.setFieldValue(['groups', 0, 'list', 0, 'first'], 'x'), { 'groups.0.title': 'BAD g', 'groups.0.list.0.first': '', 'groups.0.list.1.first': '', ...other }],
    ['changes the title of a group', 'index', form => form.setFieldValue(['groups', 0, 'title'], 'x'), { 'groups.0.title': '', 'groups.0.list.0.first': 'BAD a', 'groups.0.list.1.first': '', ...other }],
    ['removes the first group', 'id', form => form.setFieldsValue({ groups: createGroups().slice(1) }), { 'groups.0.title': 'BAD h', 'groups.0.list.0.first': 'BAD c', 'groups.0.list.1.first': 'BAD d' }],
    ['removes the first group', 'index', form => form.setFieldsValue({ groups: createGroups().slice(1) }), { 'groups.0.title': '', 'groups.0.list.0.first': '', 'groups.0.list.1.first': '' }],
    ['swaps the groups', 'id', form => form.setFieldValue('groups', createGroups().reverse()), { 'groups.0.title': 'BAD h', 'groups.0.list.0.first': 'BAD c', 'groups.0.list.1.first': 'BAD d', 'groups.1.title': 'BAD g', 'groups.1.list.0.first': 'BAD a', 'groups.1.list.1.first': '' }],
    ['writes the same groups', 'index', form => form.setFieldsValue({ groups: createGroups() }), { 'groups.0.title': 'BAD g', 'groups.0.list.0.first': 'BAD a', 'groups.0.list.1.first': '', ...other }],
  ])('%s without a validation, key by %s', async (_, keyMode, write, errors) => {
    const { form, calls, input } = await setupGroups(keyMode)
    write(form)
    await flush()
    expect(calls).toEqual([])
    expect(errorsOf(form)).toEqual(errors)

    await input(1, 'q')
    await flush()
    expect(calls).toEqual(['groups.0.list.0.first=q'])
    expect(errorsOf(form)).toEqual({ ...errors, 'groups.0.list.0.first': 'BAD q' })
  })

  it('validates one group, or the exact path only', async () => {
    const { form, calls } = await setupGroups('id')
    form.clearValidate()
    await form.validateFields([['groups', 1]], { recursive: true }).catch(() => {})
    expect(calls).toEqual(['groups.1.title=h', 'groups.1.list.0.first=c', 'groups.1.list.1.first=d'])
    expect(Object.entries(errorsOf(form)).filter(([, error]) => error).map(([name]) => name)).toEqual(Object.keys(other))
    calls.length = 0
    await expect(form.validateFields([['groups', 1]])).resolves.toBeDefined()
    expect(calls).toEqual([])
  })
})

describe('noStyle items whose errors a parent shows', () => {
  async function setupNoStyle(keyMode: KeyMode, shared: boolean) {
    const model = reactive({ users: rowsOf([1, 2, 3]) })
    const form = ref<FormInstance>()
    const { calls, rule } = createRule()
    const renderItem = (user: Row, index: number) => (
      <FormItem key={keyMode === 'id' ? user.id : index} noStyle name={['users', index, 'first']} rules={[rule]}>
        <Input v-model:value={user.first} />
      </FormItem>
    )
    const wrapper = mount(() => (
      <Form ref={form} model={model}>
        {shared
          ? <FormItem label="Names">{model.users.map(renderItem)}</FormItem>
          : model.users.map((user, index) => (
              <FormItem key={keyMode === 'id' ? user.id : index} label="Name">{renderItem(user, index)}</FormItem>
            ))}
      </Form>
    ))
    await form.value!.validateFields().catch(() => {})
    await flush()
    /** The errors in the page, one list per parent */
    const shown = () => wrapper.findAll('.ant-form-item').map(node => node.findAll('.ant-form-item-explain-error').map(item => item.text()).sort())
    expect(shown()).toEqual(shared ? [['BAD a', 'BAD c']] : [['BAD a'], [], ['BAD c']])
    calls.length = 0
    return { model, form: form.value!, calls, wrapper, shown }
  }

  describe.each(setters)('%s', (_, setValue) => {
    it.each<[string, KeyMode, number[], string[][]]>([
      ['removes the first row', 'id', [2, 3], [[], ['BAD c']]],
      ['removes the first row', 'index', [2, 3], [[], []]],
      ['removes the last row', 'id', [1, 2], [['BAD a'], []]],
      ['inserts a row', 'id', [4, 1, 2, 3], [[], ['BAD a'], [], ['BAD c']]],
      ['inserts a row', 'index', [4, 1, 2, 3], [[], [], [], []]],
      ['reverses the rows', 'id', [3, 2, 1], [['BAD c'], [], ['BAD a']]],
      ['removes all rows', 'id', [], []],
    ])('one parent per row: %s, key by %s', async (_title, keyMode, ids, errors) => {
      const { form, calls, shown } = await setupNoStyle(keyMode, false)
      setValue(form, 'users', rowsOf(ids))
      await flush()
      expect(calls).toEqual([])
      expect(shown()).toEqual(errors)
    })

    it.each<[string, KeyMode, number[], string[]]>([
      ['appends a row', 'id', [1, 2, 3, 4], ['BAD a', 'BAD c']],
      ['inserts a row at the head', 'id', [4, 1, 2, 3], ['BAD a', 'BAD c']],
      ['removes the first row', 'id', [2, 3], ['BAD c']],
      ['removes the middle row', 'id', [1, 3], ['BAD a', 'BAD c']],
      ['removes the last row', 'id', [1, 2], ['BAD a']],
      ['reverses the rows', 'id', [3, 2, 1], ['BAD a', 'BAD c']],
      ['removes the first row', 'index', [2, 3], []],
      ['removes the last row', 'index', [1, 2], ['BAD a']],
      ['removes all rows', 'index', [], []],
      ['replaces all rows', 'index', [5, 6, 7], []],
    ])('one parent for all rows: %s, key by %s', async (_title, keyMode, ids, errors) => {
      const { form, calls, shown } = await setupNoStyle(keyMode, true)
      setValue(form, 'users', rowsOf(ids))
      await flush()
      expect(calls).toEqual([])
      expect(shown()).toEqual([errors])
    })
  })

  it('shows the error of the next input in the parent', async () => {
    const { form, calls, wrapper, shown } = await setupNoStyle('index', true)
    form.setFieldValue(['users', 0, 'first'], 'x')
    await flush()
    expect(shown()).toEqual([['BAD c']])
    await wrapper.findAll('input')[1]!.setValue('q')
    await flush()
    expect(calls).toEqual(['users.1.first=q'])
    expect(shown()).toEqual([['BAD c', 'BAD q']])
  })
})

describe('a value that is derived in every row', () => {
  interface Item { price: string, count: string, total: number }

  type Derive = (form: FormInstance, model: { rows: Item[] }, index: number) => void
  const totalOf = (item: Item) => Number(item.price) * Number(item.count)
  const derives: [string, Derive][] = [
    ['setFieldValue on the total', (form, model, index) => form.setFieldValue(['rows', index, 'total'], totalOf(model.rows[index]!))],
    ['setFields on the total', (form, model, index) => form.setFields([{ name: ['rows', index, 'total'], value: totalOf(model.rows[index]!) }])],
    ['setFieldValue on the row', (form, model, index) => form.setFieldValue(['rows', index], { ...model.rows[index], total: totalOf(model.rows[index]!) })],
    ['setFieldsValue on the list', (form, model) => form.setFieldsValue({ rows: model.rows.map(item => ({ ...item, total: totalOf(item) })) })],
  ]

  function setupRows(derive: Derive, where: 'change' | 'valuesChange' | 'watch') {
    const model = reactive<{ rows: Item[] }>({ rows: [{ price: '1', count: '1', total: 1 }, { price: '2', count: '2', total: 4 }] })
    const form = ref<FormInstance>()
    const calls: string[] = []
    const changes: string[] = []
    const rule = {
      validator: async (rule: any, value: any) => {
        calls.push(`${rule.field}=${value}`)
        if (Number(value) > 10)
          throw new Error(`BIG ${value}`)
      },
    }
    const onInput = (index: number) => where === 'change' ? derive(form.value!, model, index) : undefined
    const wrapper = mount(() => (
      <Form
        ref={form}
        model={model}
        onValuesChange={(changed: any) => {
          const index = changed.rows.length - 1
          const [key] = Object.keys(changed.rows[index])
          changes.push(`${index}.${key}`)
          if (where === 'valuesChange' && key !== 'total' && Object.keys(changed.rows[index]).length === 1)
            derive(form.value!, model, index)
        }}
      >
        {model.rows.map((item, index) => (
          <div key={index}>
            <FormItem name={['rows', index, 'price']} rules={[rule]}><Input v-model:value={item.price} onChange={() => onInput(index)} /></FormItem>
            <FormItem name={['rows', index, 'count']} rules={[rule]}><Input v-model:value={item.count} onChange={() => onInput(index)} /></FormItem>
            <FormItem name={['rows', index, 'total']} rules={[rule]}><output>{item.total}</output></FormItem>
          </div>
        ))}
      </Form>
    ))
    if (where === 'watch') {
      model.rows.forEach((_, index) => watch(
        [() => model.rows[index]!.price, () => model.rows[index]!.count],
        () => derive(form.value!, model, index),
      ))
    }
    const input = (index: number, value: string) => wrapper.findAll('input')[index]!.setValue(value)
    return { model, form: form.value!, calls, changes, input, wrapper }
  }

  describe.each(['change', 'valuesChange', 'watch'] as const)('in %s', (where) => {
    it.each(derives)('validates the entered field only: %s', async (_, derive) => {
      const { model, form, calls, input, wrapper } = setupRows(derive, where)
      await input(2, '9')
      await flush()
      expect(calls).toEqual(['rows.1.price=9'])
      expect(model.rows).toEqual([{ price: '1', count: '1', total: 1 }, { price: '9', count: '2', total: 18 }])
      expect(wrapper.findAll('output').map(node => node.text())).toEqual(['1', '18'])
      expect(errorsOf(form)['rows.1.total']).toBe('')

      // The error of the total disappears with the next value
      await form.validateFields().catch(() => {})
      expect(errorsOf(form)['rows.1.total']).toBe('BIG 18')
      calls.length = 0
      await input(3, '3')
      await flush()
      expect(calls).toEqual(['rows.1.count=3'])
      expect(model.rows[1]!.total).toBe(27)
      expect(errorsOf(form)['rows.1.total']).toBe('')
    })
  })

  it('reports the entered and the derived value once', async () => {
    const { changes, input } = setupRows(derives[0]![1], 'change')
    await input(2, '9')
    await flush()
    expect(changes.sort()).toEqual(['1.price', '1.total'])
  })
})

describe('two fields of a row that depend on each other', () => {
  function setupRanges(revalidate: boolean) {
    const model = reactive({ rows: [{ id: 1, start: '1', end: '5' }, { id: 2, start: '2', end: '6' }] })
    const form = ref<FormInstance>()
    const calls: string[] = []
    const startRule = {
      validator: async (rule: any, value: any) => {
        calls.push(`${rule.field}=${value}`)
      },
    }
    const endRule = {
      validator: async (rule: any, value: any) => {
        calls.push(`${rule.field}=${value}`)
        const [, index] = rule.field.split('.')
        if (Number(form.value!.getFieldValue(['rows', Number(index), 'start'])) > Number(value))
          throw new Error('ORDER')
      },
    }
    const wrapper = mount(() => (
      <Form ref={form} model={model}>
        {model.rows.map((row, index) => (
          <div key={row.id}>
            <FormItem name={['rows', index, 'start']} rules={[startRule]}>
              <Input
                v-model:value={row.start}
                onChange={() => {
                  if (revalidate)
                    form.value!.validateFields([['rows', index, 'end']]).catch(() => {})
                }}
              />
            </FormItem>
            <FormItem name={['rows', index, 'end']} rules={[endRule]}><Input v-model:value={row.end} /></FormItem>
          </div>
        ))}
      </Form>
    ))
    const input = (index: number, value: string) => wrapper.findAll('input')[index]!.setValue(value)
    return { model, form: form.value!, calls, input }
  }

  it('validates the other field of the same row when the control asks for it', async () => {
    const { model, form, calls, input } = setupRanges(true)
    await input(2, '9')
    await flush()
    expect(calls).toEqual(['rows.1.end=6', 'rows.1.start=9'])
    expect(errorsOf(form)).toEqual({ 'rows.0.start': '', 'rows.0.end': '', 'rows.1.start': '', 'rows.1.end': 'ORDER' })

    // The handler knows the index that the row has now
    form.setFieldValue('rows', model.rows.slice(1))
    await flush()
    expect(errorsOf(form)).toEqual({ 'rows.0.start': '', 'rows.0.end': 'ORDER' })
    calls.length = 0
    await input(0, '3')
    await flush()
    expect(calls).toEqual(['rows.0.end=6', 'rows.0.start=3'])
    expect(errorsOf(form)).toEqual({ 'rows.0.start': '', 'rows.0.end': '' })
  })

  it.each(setters)('validates neither field when a form method changes one: %s', async (_, setValue) => {
    const { model, form, calls, input } = setupRanges(false)
    setValue(form, 'rows', model.rows.map(row => ({ ...row, start: '9' })))
    await flush()
    expect(calls).toEqual([])
    await form.validateFields().catch(() => {})
    expect(errorsOf(form)).toEqual({ 'rows.0.start': '', 'rows.0.end': 'ORDER', 'rows.1.start': '', 'rows.1.end': 'ORDER' })

    // `end` keeps its value, so its error stays until it is validated again, like in antd
    calls.length = 0
    form.setFieldValue(['rows', 0, 'start'], '1')
    await flush()
    expect(calls).toEqual([])
    expect(errorsOf(form)['rows.0.end']).toBe('ORDER')

    // The user validates the field that changes, but not the other one
    await input(0, '2')
    await flush()
    expect(calls).toEqual(['rows.0.start=2'])
    expect(errorsOf(form)['rows.0.end']).toBe('ORDER')
  })
})

describe('methods of the form on list items', () => {
  describe.each<KeyMode>(['id', 'index'])('key by %s', (keyMode) => {
    it('validateFields runs the rules of the given row at its new index', async () => {
      const { form, model, calls, view } = await setupErrors(keyMode)
      form.setFieldValue('users', model.users.slice(1))
      await flush()
      form.clearValidate()
      await expect(form.validateFields([['users', 1, 'first']])).rejects.toMatchObject({
        errorFields: [{ name: ['users', 1, 'first'], errors: ['BAD c'] }],
        values: { users: [undefined, { first: 'c' }] },
      })
      await flush()
      expect(calls).toEqual(['users.1.first=c'])
      expect(view()).toEqual(['bbb', 'c [BAD c]'])

      calls.length = 0
      await expect(form.validateFields(['users'], { recursive: true })).rejects.toMatchObject({ errorFields: [{ name: ['users', 1, 'first'] }] })
      expect(calls).toEqual(['users.0.first=bbb', 'users.1.first=c'])
      calls.length = 0
      await expect(form.validateFields([['users', 0]], { recursive: true })).resolves.toEqual({ users: [{ first: 'bbb' }] })
      expect(calls).toEqual(['users.0.first=bbb'])
      calls.length = 0
      await form.validateFields([['users', 2, 'first']])
      expect(calls).toEqual([])
    })

    it('validateFields after a form method in the same tick uses the new values', async () => {
      const { form, calls, view } = await setupErrors(keyMode)
      form.setFieldsValue({ users: rowsOf([1, 2, 3]).map(row => ({ ...row, first: 'good' })) })
      await expect(form.validateFields()).resolves.toEqual({ users: [{ first: 'good' }, { first: 'good' }, { first: 'good' }] })
      await flush()
      expect(calls).toEqual(['users.0.first=good', 'users.1.first=good', 'users.2.first=good'])
      expect(view()).toEqual(['good', 'good', 'good'])
    })

    it('clearValidate clears one row and leaves the values', async () => {
      const context = await setupErrors(keyMode)
      const { form, model, calls, view } = context
      form.setFieldValue('users', [...model.users, ...rowsOf([4])])
      form.clearValidate([['users', 0, 'first']])
      await flush()
      expect(calls).toEqual([])
      expect(view()).toEqual(['a', 'bbb', 'c [BAD c]', 'd'])
      form.clearValidate()
      await flush()
      expect(view()).toEqual(['a', 'bbb', 'c', 'd'])
      await expectInputsToValidate(context)
    })

    it('resetFields restores values that a form method wrote, without a validation', async () => {
      const context = await setupErrors(keyMode)
      const { form, model, calls, view } = context
      form.setFieldsValue({ users: rowsOf([1, 2, 3]).map(row => ({ ...row, first: `x${row.id}` })) })
      await flush()
      form.resetFields()
      await flush()
      expect(model.users).toEqual(rowsOf([1, 2, 3]))
      expect(view()).toEqual(['a', 'bbb', 'c'])
      expect(form.isFieldsTouched()).toBe(false)
      expect(calls).toEqual([])
      await expectInputsToValidate(context)
    })

    it('resetFields restores one row only', async () => {
      const context = await setupErrors(keyMode)
      const { form, calls, view } = context
      form.setFieldValue(['users', 0, 'first'], 'x')
      form.setFieldValue(['users', 1, 'first'], 'y')
      await flush()
      form.resetFields([['users', 0, 'first']])
      await flush()
      expect(calls).toEqual([])
      expect(view()).toEqual(['a', 'y', 'c [BAD c]'])
      await expectInputsToValidate(context)
    })

    it.each(setters)('fills the list after resetFields in the same tick: %s', async (_, setValue) => {
      const context = await setupErrors(keyMode)
      context.form.resetFields()
      setValue(context.form, 'users', rowsOf([5, 6, 7, 4]))
      await flush()
      expect(context.calls).toEqual([])
      expect(context.view()).toEqual(['x', 'yyy', 'z', 'd'])
      await expectInputsToValidate(context)
    })
  })

  // antd restores the whole initial list, also the removed row. A known difference of this port:
  // every item restores its own value, and nobody restores the list.
  it('resetFields after a removal restores the rows that are left, stable keys', async () => {
    const { form, calls, view } = await setupErrors('id')
    form.setFieldValue('users', [{ id: 2, first: 'x' }, { id: 3, first: 'y' }])
    await flush()
    form.resetFields()
    await flush()
    expect(calls).toEqual([])
    expect(view()).toEqual(['bbb', 'c'])
  })
})

describe('errors given by setFields', () => {
  it.each<[string, KeyMode, (context: Context) => void, string[]]>([
    ['go with the row when an earlier one is spliced', 'id', ({ model }) => model.users.splice(0, 1), ['bbb [SERVER]', 'c [BAD c]']],
    ['go with the row when one is unshifted', 'id', ({ model }) => model.users.unshift(...rowsOf([4])), ['d', 'a [BAD a]', 'bbb [SERVER]', 'c [BAD c]']],
    ['disappear with their row', 'id', ({ model }) => model.users.splice(1, 1), ['a [BAD a]', 'c [BAD c]']],
    ['stay when a row is pushed', 'index', ({ model }) => model.users.push(...rowsOf([4])), ['a [BAD a]', 'bbb [SERVER]', 'c [BAD c]', 'd']],
    ['disappear when another row gets the index', 'index', ({ form, model }) => form.setFieldValue('users', model.users.slice(1)), ['bbb', 'c']],
  ])('%s, key by %s', async (_, keyMode, run, rows) => {
    for (const isSameTick of [true, false]) {
      const context = await setupErrors(keyMode)
      context.form.setFields([{ name: ['users', 1, 'first'], errors: ['SERVER'] }])
      if (!isSameTick)
        await flush()
      run(context)
      await flush()
      expect(context.calls).toEqual([])
      expect(context.view()).toEqual(rows)
    }
  })

  it.each<KeyMode>(['id', 'index'])('belong to the values written in the same call, key by %s', async (keyMode) => {
    const context = await setupErrors(keyMode)
    context.form.setFields([
      { name: 'users', value: [{ id: 1, first: 'x' }, { id: 2, first: 'y' }, { id: 3, first: 'z' }] },
      { name: ['users', 1, 'first'], errors: ['SERVER'] },
    ])
    await flush()
    expect(context.calls).toEqual([])
    expect(context.view()).toEqual(['x', 'y [SERVER]', 'z'])
    await expectInputsToValidate(context)
  })
})

describe('preserve=false', () => {
  it.each(setters.flatMap(([name, setValue]) => (['id', 'index'] as const).map(keyMode => [name, keyMode, setValue] as const)))('removes only the rows that are gone: %s, key by %s', async (_, keyMode, setValue) => {
    const context = await setupErrors(keyMode, { formProps: { preserve: false } })
    setValue(context.form, 'users', rowsOf([2, 3]))
    await flush()
    expect(context.model.users).toEqual(rowsOf([2, 3]))
    setValue(context.form, 'users', rowsOf([5, 6, 7]))
    await flush()
    expect(context.model.users).toEqual(rowsOf([5, 6, 7]))
    context.model.users.splice(1, 1)
    await flush()
    expect(context.model.users).toEqual(rowsOf([5, 7]))
    context.clear()
    await context.input(1, 'q')
    await flush()
    expect(context.calls).toEqual(['users.1.first=q'])
  })

  it('drops the values of rows that are hidden, and shows them again without a validation', async () => {
    const model = reactive<{ names: string[] }>({ names: ['a', 'bbb', 'c'] })
    const count = ref(3)
    const form = ref<FormInstance>()
    const { calls, rule } = createRule()
    mount(() => (
      <Form ref={form} model={model} preserve={false}>
        {Array.from({ length: count.value }, (_, index) => (
          <FormItem key={index} name={['names', index]} rules={[rule]}><Input v-model:value={model.names[index]} /></FormItem>
        ))}
      </Form>
    ))
    count.value = 2
    await flush()
    expect(model.names[2]).toBeUndefined()
    expect(form.value!.getFieldsValue()).toEqual({ names: ['a', 'bbb'] })
    form.value!.setFieldValue(['names', 2], 'x')
    count.value = 3
    await flush()
    expect(model.names).toEqual(['a', 'bbb', 'x'])
    expect(calls).toEqual([])
    expect(errorsOf(form.value!)).toEqual({ 'names.0': '', 'names.1': '', 'names.2': '' })
  })
})

describe('valuesChange', () => {
  const at = (index: number, first: string) => ({ users: [...Array.from({ length: index }).fill(null), { first }] })

  it.each<[string, KeyMode, (form: FormInstance) => void, any[]]>([
    ['setFieldValue on an item', 'id', form => form.setFieldValue(['users', 1, 'first'], 'x'), [at(1, 'x')]],
    ['setFields on an item', 'id', form => form.setFields([{ name: ['users', 1, 'first'], value: 'x' }]), [at(1, 'x')]],
    ['setFields with errors only', 'id', form => form.setFields([{ name: ['users', 1, 'first'], errors: ['x'] }]), []],
    ['setFieldValue on the list', 'id', form => form.setFieldValue('users', rowsOf([5, 6])), [{ users: rowsOf([5, 6]) }]],
    ['setFieldValue on the list', 'index', form => form.setFieldValue('users', rowsOf([5, 2])), [{ users: rowsOf([5, 2]) }, at(0, 'x')]],
    ['setFieldsValue on the list, one item changed', 'id', form => form.setFieldsValue({ users: [...rowsOf([1, 2]), { id: 3, first: 'x' }] }), [at(2, 'x')]],
    ['setFieldsValue on the list, all items changed', 'index', form => form.setFieldsValue({ users: rowsOf([5, 6, 7]) }), [at(0, 'x'), at(1, 'yyy'), at(2, 'z')]],
    ['setFieldsValue with a copy', 'index', form => form.setFieldsValue({ users: rowsOf([1, 2, 3]) }), []],
    // Fields report, not lists: rows that only appear, move or go away are silent
    ['setFieldsValue that removes a row', 'id', form => form.setFieldsValue({ users: rowsOf([2, 3]) }), []],
    ['setFieldsValue that adds a row', 'index', form => form.setFieldsValue({ users: rowsOf([1, 2, 3, 4]) }), []],
  ])('%s, key by %s', async (_, keyMode, write, expected) => {
    const { form, changes, calls } = await setupErrors(keyMode)
    write(form)
    await flush()
    expect(changes).toEqual(expected)
    expect(calls).toEqual([])
  })
})

it.each(setters)('validates the right row when every row is an own component: %s', async (_, setValue) => {
  const model = reactive({ users: rowsOf([1, 2, 3]) })
  const form = ref<FormInstance>()
  const { calls, rule } = createRule()
  const mounted = vi.fn()
  const UserRow = defineComponent<{ index: number, row: Row }>((props) => {
    mounted()
    return () => (
      <FormItem name={['users', props.index, 'first']} rules={[rule]}>
        <Input value={props.row.first} onUpdate:value={(value: any) => { props.row.first = value }} />
      </FormItem>
    )
  }, { props: ['index', 'row'] as any })
  const wrapper = mount(() => (
    <Form ref={form} model={model}>
      {model.users.map((row, index) => <UserRow key={row.id} index={index} row={row} />)}
    </Form>
  ))
  await form.value!.validateFields().catch(() => {})
  calls.length = 0
  setValue(form.value!, 'users', rowsOf([4, 3, 1]))
  await flush()
  expect(calls).toEqual([])
  expect(mounted).toHaveBeenCalledTimes(4)
  expect(errorsOf(form.value!)).toEqual({ 'users.0.first': '', 'users.1.first': 'BAD c', 'users.2.first': 'BAD a' })
  await wrapper.findAll('input')[2]!.setValue('q')
  await flush()
  expect(calls).toEqual(['users.2.first=q'])
  expect(model.users.map(row => row.first)).toEqual(['d', 'c', 'q'])
})

describe('controls without v-model, whose update calls a form method', () => {
  type Layout = 'as the only child' | 'next to a delete icon'

  // Each setter writes the path of its own row. `setFieldsValue` can only do it with the whole list.
  const objectSetters: [string, (form: FormInstance, rows: Row[], index: number, value: string) => void][] = [
    ['setFieldValue', (form, _, index, value) => form.setFieldValue(['rows', index, 'first'], value)],
    ['setFieldsValue', (form, rows, index, value) => form.setFieldsValue({ rows: rows.map((row, i) => i === index ? { ...row, first: value } : row) })],
    ['setFields', (form, _, index, value) => form.setFields([{ name: ['rows', index, 'first'], value }])],
  ]
  const stringSetters: [string, (form: FormInstance, rows: string[], index: number, value: string) => void][] = [
    ['setFieldValue', (form, _, index, value) => form.setFieldValue(['rows', index], value)],
    ['setFieldsValue', (form, rows, index, value) => form.setFieldsValue({ rows: rows.map((row, i) => i === index ? value : row) })],
    ['setFields', (form, _, index, value) => form.setFields([{ name: ['rows', index], value }])],
  ]

  function setupControlled<T extends Row | string>(rows: T[], layout: Layout, set: (form: FormInstance, rows: T[], index: number, value: string) => void) {
    const model = reactive({ rows }) as { rows: T[] }
    const form = ref<FormInstance>()
    const { calls, rule } = createRule()
    const onValuesChange = vi.fn()
    const remove = (index: number) => form.value!.setFieldValue('rows', model.rows.filter((_, i) => i !== index))
    const wrapper = mount(() => (
      <Form ref={form} model={model} onValuesChange={onValuesChange}>
        {model.rows.map((row, index) => {
          const isString = typeof row === 'string'
          const control = <Input value={isString ? row : row.first} onUpdate:value={(value: string) => set(form.value!, model.rows, index, value)} />
          return (
            <FormItem key={isString ? index : row.id} name={isString ? ['rows', index] : ['rows', index, 'first']} rules={[rule]}>
              {layout === 'as the only child' ? control : [control, <i class="delete" onClick={() => remove(index)} />]}
            </FormItem>
          )
        })}
      </Form>
    ))
    return { model, form: form.value!, calls, onValuesChange, remove, wrapper }
  }

  /** `path` makes the name of the field of a row, `values` reads what the rows hold */
  async function expectOneRunPerInput(
    { form, calls, onValuesChange, remove, wrapper }: ReturnType<typeof setupControlled>,
    layout: Layout,
    path: (index: number) => string,
    values: () => string[],
    setOutside: (index: number, value: string) => void,
  ) {
    const input = async (index: number, value: string) => {
      calls.length = 0
      onValuesChange.mockClear()
      await wrapper.findAll('input')[index]!.setValue(value)
      await flush()
    }
    for (const [index, value] of ['p', 'q', 'good'].entries()) {
      await input(index, value)
      expect(calls).toEqual([`${path(index)}=${value}`])
      expect(onValuesChange).toHaveBeenCalledTimes(1)
    }
    expect(values()).toEqual(['p', 'q', 'good'])
    expect(errorsOf(form)).toEqual({ [path(0)]: 'BAD p', [path(1)]: 'BAD q', [path(2)]: '' })

    // The same setter outside of an event
    calls.length = 0
    setOutside(1, 'x')
    await flush()
    expect(calls).toEqual([])
    expect(errorsOf(form)).toEqual({ [path(0)]: 'BAD p', [path(1)]: '', [path(2)]: '' })

    // A click is no input
    if (layout === 'as the only child')
      remove(0)
    else
      await wrapper.find('.delete').trigger('click')
    await flush()
    expect(calls).toEqual([])
    expect(values()).toEqual(['x', 'good'])
    expect(errorsOf(form)).toEqual({ [path(0)]: '', [path(1)]: '' })

    // The rows that are left write to their new path
    await input(1, 'r')
    expect(calls).toEqual([`${path(1)}=r`])
    expect(values()).toEqual(['x', 'r'])
    expect(errorsOf(form)).toEqual({ [path(0)]: '', [path(1)]: 'BAD r' })
  }

  describe.each<Layout>(['as the only child', 'next to a delete icon'])('%s', (layout) => {
    it.each(objectSetters)('validates each input of an object row once: %s', async (_, set) => {
      const context = setupControlled(rowsOf([1, 2, 3]), layout, set)
      const { form, model } = context
      await expectOneRunPerInput(context as any, layout, index => `rows.${index}.first`, () => model.rows.map(row => row.first), (index, value) => set(form, model.rows, index, value))
      // The rest of the row stays
      expect(model.rows.map(row => row.id)).toEqual([2, 3])
    })

    it.each(stringSetters)('validates each input of a string row once: %s', async (_, set) => {
      const context = setupControlled(['a', 'bbb', 'c'], layout, set)
      const { form, model } = context
      await expectOneRunPerInput(context as any, layout, index => `rows.${index}`, () => [...model.rows], (index, value) => set(form, model.rows, index, value))
    })
  })
})

describe('300 rows', () => {
  const createRows = (prefix: string): Row[] => Array.from({ length: 300 }, (_, id) => ({ id, first: `${prefix}${id}` }))

  // One event for every item, and `setFieldValue` also reports the list
  it.each([
    [...setters[0]!, 301] as const,
    [...setters[1]!, 300] as const,
    [...setters[2]!, 300] as const,
  ])('runs no validator for %s, and one for an input', async (_, setValue, events) => {
    const context = setupUsers([], 'index')
    const { form, model, calls, changes, clear, input } = context
    setValue(form, 'users', createRows('a'))
    await flush()
    clear()
    setValue(form, 'users', createRows('b'))
    await flush()
    expect(calls).toEqual([])
    expect(changes).toHaveLength(events)
    expect(model.users).toEqual(createRows('b'))

    clear()
    await input(299, 'q')
    await flush()
    expect(calls).toEqual(['users.299.first=q'])
    expect(changes).toHaveLength(1)
  })
})
