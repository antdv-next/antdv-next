import type { FormInstance } from '..'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { nextTick, reactive, ref } from 'vue'
import Form, { FormItem } from '..'
import Input from '../../input'
import { mount } from '/@tests/utils'

/**
 * A dynamic list driven step by step. The expected results are the ones of antd 6.7.5: the same
 * steps were run there with `Form.List`, whose operations match changing the list together with
 * the keys of its rows here.
 */
type Step
  // The user types into a row
  = | ['type', row: number, value: string]
  // `setFieldValue` / `setFieldsValue` / `setFields` for one row
    | ['setFieldValue', row: number, value: string]
    | ['setFieldsValue', row: number, value: string]
    | ['setFieldsError', row: number, value: string]
  // `setFields` with errors only
    | ['setError', row: number]
  // `setFieldsValue` with the whole list
    | ['setList', values: string[]]
    | ['validateRow', row: number]
    | ['validateAll']
    | ['clearAll']
  // Change the list in place (`splice`), or by `setFieldsValue` with a new list
    | ['insert' | 'insertBySetter', row: number, value: string]
    | ['remove' | 'removeBySetter', row: number]
    | ['move' | 'moveBySetter', from: number, to: number]

const isBad = (value: string) => value.length < 3

function setup(init: string[]) {
  let rowId = 0
  const calls: string[] = []
  const model = reactive({ list: [...init] })
  const keys = ref(init.map(() => rowId++))
  const formRef = ref<FormInstance>()
  const validator = async (_: any, value: string) => {
    calls.push(value)
    if (isBad(value))
      throw new Error(`BAD:${value}`)
  }
  const wrapper = mount(() => (
    <Form ref={formRef} model={model}>
      {keys.value.map((key, index) => (
        <FormItem key={key} name={['list', index]} rules={[{ validator }]}>
          <Input v-model:value={model.list[index]} />
        </FormItem>
      ))}
    </Form>
  ))
  const form = formRef.value!

  const changeRows = (bySetter: boolean, change: (rows: any[]) => void) => {
    change(keys.value)
    if (bySetter) {
      const list = [...model.list]
      change(list)
      form.setFieldsValue({ list })
    }
    else {
      change(model.list)
    }
  }

  const run = ([type, ...args]: Step) => {
    const [a, b] = args as [any, any]
    const bySetter = type.endsWith('BySetter')
    switch (type) {
      case 'type':
        wrapper.findAll('input')[a]!.setValue(b)
        break
      case 'setFieldValue':
        form.setFieldValue(['list', a], b)
        break
      case 'setFieldsValue':
        form.setFieldsValue({ list: model.list.map((value, index) => (index === a ? b : value)) })
        break
      case 'setFieldsError':
        form.setFields([{ name: ['list', a], value: b, errors: ['GIVEN'] }])
        break
      case 'setError':
        form.setFields([{ name: ['list', a], errors: ['GIVEN'] }])
        break
      case 'setList':
        form.setFieldsValue({ list: a })
        keys.value = a.map((_: string, index: number) => keys.value[index] ?? rowId++)
        break
      case 'validateRow':
        form.validateFields([['list', a]]).catch(() => {})
        break
      case 'validateAll':
        form.validateFields().catch(() => {})
        break
      case 'clearAll':
        form.clearValidate()
        break
      case 'insert':
      case 'insertBySetter':
        changeRows(bySetter, rows => rows.splice(a, 0, rows === keys.value ? rowId++ : b))
        break
      case 'remove':
      case 'removeBySetter':
        changeRows(bySetter, rows => rows.splice(a, 1))
        break
      case 'move':
      case 'moveBySetter':
        changeRows(bySetter, rows => rows.splice(b, 0, rows.splice(a, 1)[0]))
        break
    }
  }

  return {
    async step(step: Step) {
      calls.length = 0
      run(step)
      await nextTick()
      await vi.advanceTimersByTimeAsync(50)
      return {
        calls: [...calls].sort(),
        errors: model.list.map((_, index) => form.getFieldError(['list', index]).join()),
        inputs: wrapper.findAll('input').map(input => input.element.value),
      }
    },
    unmount: () => wrapper.unmount(),
  }
}

describe('dynamic lists behave like Form.List of antd', () => {
  beforeEach(() => {
    vi.useFakeTimers()
  })

  afterEach(() => {
    vi.useRealTimers()
  })

  // `calls`: the values the rule ran for in the last step. `errors`: the error of each row after it.
  it.each<[title: string, init: string[], steps: Step[], calls: string[], errors: string[], inputs: string[]]>([
    // The user
    ['validates only the row the user types into', ['aaa', 'bbb', 'ccc'], [['type', 1, 'x']], ['x'], ['', 'BAD:x', ''], ['aaa', 'x', 'ccc']],
    ['clears the error once the user enters a valid value', ['aaa', 'bbb'], [['type', 1, 'x'], ['type', 1, 'xxxx']], ['xxxx'], ['', ''], ['aaa', 'xxxx']],
    // One row set by code
    ['does not validate a row set by setFieldValue', ['aaa', 'bbb'], [['setFieldValue', 1, 'x']], [], ['', ''], ['aaa', 'x']],
    ['does not validate a row set by setFieldsValue', ['aaa', 'bbb'], [['setFieldsValue', 1, 'x']], [], ['', ''], ['aaa', 'x']],
    ['shows the error given by setFields and runs no rule', ['aaa', 'bbb'], [['setFieldsError', 1, 'x']], [], ['', 'GIVEN'], ['aaa', 'x']],
    ['drops the error of the row that is set', ['aaa', 'bbb'], [['type', 1, 'x'], ['setFieldValue', 1, 'y']], [], ['', ''], ['aaa', 'y']],
    ['keeps the error when another row is set', ['aaa', 'bbb'], [['type', 1, 'x'], ['setFieldValue', 0, 'y']], [], ['', 'BAD:x'], ['y', 'x']],
    ['validates the user input after a row was set', ['aaa', 'bbb'], [['setFieldValue', 1, 'x'], ['type', 1, 'y']], ['y'], ['', 'BAD:y'], ['aaa', 'y']],
    // The whole list set by code
    ['does not validate a list that is set', ['aaa', 'bbb'], [['setList', ['x', 'y']]], [], ['', ''], ['x', 'y']],
    ['does not validate a shorter list', ['aaa', 'bbb'], [['setList', ['x']]], [], [''], ['x']],
    ['does not validate a longer list', ['aaa'], [['setList', ['x', 'y', 'z']]], [], ['', '', ''], ['x', 'y', 'z']],
    ['drops all errors when all values change', ['x', 'y'], [['validateAll'], ['setList', ['p', 'q']]], [], ['', ''], ['p', 'q']],
    ['keeps the error of a row whose value stays the same', ['x', 'y'], [['validateAll'], ['setList', ['p', 'y']]], [], ['', 'BAD:y'], ['p', 'y']],
    // Rows
    ['does not validate a new empty row', ['aaa'], [['insert', 1, '']], [], ['', ''], ['aaa', '']],
    ['does not validate an empty row at the head', ['aaa'], [['insert', 0, '']], [], ['', ''], ['', 'aaa']],
    ['does not validate a row inserted by setFieldsValue', ['aaa'], [['insertBySetter', 0, '']], [], ['', ''], ['', 'aaa']],
    ['does not validate an untouched row that moves up', ['aaa', '', 'ccc'], [['remove', 0]], [], ['', ''], ['', 'ccc']],
    ['moves the error with its row', ['aaa', 'bbb', 'ccc'], [['type', 1, 'x'], ['remove', 0]], [], ['BAD:x', ''], ['x', 'ccc']],
    ['moves the error with its row: setFieldsValue', ['aaa', 'bbb', 'ccc'], [['type', 1, 'x'], ['removeBySetter', 0]], [], ['BAD:x', ''], ['x', 'ccc']],
    ['removes the error with its row', ['aaa', 'bbb', 'ccc'], [['type', 1, 'x'], ['remove', 1]], [], ['', ''], ['aaa', 'ccc']],
    ['removes the error with its row: setFieldsValue', ['aaa', 'bbb', 'ccc'], [['type', 1, 'x'], ['removeBySetter', 1]], [], ['', ''], ['aaa', 'ccc']],
    ['swaps the errors with the rows', ['aaa', 'bbb'], [['type', 0, 'x'], ['move', 0, 1]], [], ['', 'BAD:x'], ['bbb', 'x']],
    ['swaps the errors with the rows: setFieldsValue', ['aaa', 'bbb'], [['type', 0, 'x'], ['moveBySetter', 0, 1]], [], ['', 'BAD:x'], ['bbb', 'x']],
    ['validates the right row after another one was removed', ['aaa', 'bbb', 'ccc'], [['remove', 0], ['type', 0, 'x']], ['x'], ['BAD:x', ''], ['x', 'ccc']],
  ])('%s', async (_, init, steps, calls, errors, inputs) => {
    const list = setup(init)
    let last
    for (const step of steps)
      last = await list.step(step)

    expect(last).toEqual({ calls, errors, inputs })
    list.unmount()
  })

  // The rules of antd in short, checked against antd itself with the same kind of random steps.
  // The one difference: there `setFieldValue` also drops the error when the value stays the same.
  describe('random steps', () => {
    interface Row { value: string, error: string }

    const expectStep = (rows: Row[], [type, ...args]: Step) => {
      const [a, b] = args as [any, any]
      const calls: string[] = []
      const validate = (row: Row) => {
        calls.push(row.value)
        row.error = isBad(row.value) ? `BAD:${row.value}` : ''
      }
      const set = (row: Row, value: string) => {
        if (row.value !== value)
          Object.assign(row, { value, error: '' })
      }
      switch (type) {
        case 'type':
          if (rows[a]!.value !== b) {
            rows[a]!.value = b
            validate(rows[a]!)
          }
          break
        case 'setFieldValue':
        case 'setFieldsValue':
          set(rows[a]!, b)
          break
        case 'setFieldsError':
          Object.assign(rows[a]!, { value: b, error: 'GIVEN' })
          break
        case 'setError':
          rows[a]!.error = 'GIVEN'
          break
        case 'setList':
          rows.length = Math.min(rows.length, a.length)
          a.forEach((value: string, index: number) => {
            if (rows[index])
              set(rows[index], value)
            else
              rows.push({ value, error: '' })
          })
          break
        case 'validateRow':
          validate(rows[a]!)
          break
        case 'validateAll':
          rows.forEach(validate)
          break
        case 'clearAll':
          rows.forEach(row => row.error = '')
          break
        case 'insert':
        case 'insertBySetter':
          rows.splice(a, 0, { value: b, error: '' })
          break
        case 'remove':
        case 'removeBySetter':
          rows.splice(a, 1)
          break
        case 'move':
        case 'moveBySetter':
          rows.splice(b, 0, rows.splice(a, 1)[0]!)
          break
      }
      return { calls: calls.sort(), errors: rows.map(row => row.error), inputs: rows.map(row => row.value) }
    }

    const VALUES = ['', 'x', 'yy', '0', 'aaa', 'bbbb', 'ccccc']

    const createRandom = (seed: number) => () => {
      seed = (seed * 16807) % 2147483647
      return seed / 2147483647
    }

    const createStep = (random: () => number, length: number): Step => {
      const pick = <T,>(items: T[]) => items[Math.floor(random() * items.length)]!
      const values = (count: number) => Array.from({ length: count }, () => pick(VALUES))
      const row = Math.floor(random() * length)
      const insert: Step = [pick(['insert', 'insertBySetter'] as const), Math.floor(random() * (length + 1)), pick(VALUES)]
      if (!length)
        return insert
      return pick<Step>([
        ['type', row, pick(VALUES)],
        ['type', row, pick(VALUES)],
        ['type', row, pick(VALUES)],
        ['setFieldValue', row, pick(VALUES)],
        ['setFieldsValue', row, pick(VALUES)],
        ['setFieldsError', row, pick(VALUES)],
        ['setError', row],
        ['setList', values(length)],
        ['setList', values(Math.floor(random() * 5))],
        ['validateRow', row],
        ['validateAll'],
        ['clearAll'],
        insert,
        [pick(['remove', 'removeBySetter'] as const), row],
        [pick(['move', 'moveBySetter'] as const), row, Math.floor(random() * length)],
      ])
    }

    it.each(Array.from({ length: 40 }, (_, index) => index + 1))('seed %i', async (seed) => {
      const random = createRandom(seed * 7919)
      const init = Array.from({ length: 1 + Math.floor(random() * 4) }, () => VALUES[Math.floor(random() * VALUES.length)]!)
      const rows = init.map(value => ({ value, error: '' }))
      const list = setup(init)
      const steps: Step[] = []
      for (let count = 0; count < 20; count += 1) {
        const step = createStep(random, rows.length)
        steps.push(step)
        const expected = expectStep(rows, step)
        expect(await list.step(step), JSON.stringify({ init, steps })).toEqual(expected)
      }
      list.unmount()
    })
  })
})
