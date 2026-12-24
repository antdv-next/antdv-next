/**
 * Per-instance render budget.
 *
 * Counts how many components render again for a single instance when its parent
 * renders with the same values, and when one prop changes, and compares the
 * numbers against `render-baseline.json`. The usual cause of a higher number is a
 * handler, object or icon that is created during render and passed to an inner
 * component, so the inner component never finds its props unchanged.
 *
 * - A number going DOWN is an improvement: update the baseline.
 * - A number going UP fails the test. If the increase is intentional, update the
 *   baseline in the same PR so the change is reviewed on purpose.
 *
 * Update the baseline with:
 *   UPDATE_PERF_BASELINE=1 pnpm -F antdv-next test tests/perf
 */
import fs from 'node:fs'
import path from 'node:path'
import process from 'node:process'
import { fileURLToPath } from 'node:url'
import dayjs from 'dayjs'
import { describe, expect, it } from 'vitest'
import { createApp, defineComponent, h, nextTick, shallowRef } from 'vue'
import {
  Alert,
  Avatar,
  Button,
  Checkbox,
  CheckboxGroup,
  DatePicker,
  DateRangePicker,
  Descriptions,
  Drawer,
  Input,
  Modal,
  Popover,
  Radio,
  Rate,
  Select,
  Space,
  Switch,
  Tag,
  Tooltip,
  Transfer,
} from '../../src'

interface Metrics {
  /** Renders when the parent renders again with the same values */
  parent: number
  /** Renders when one prop changes */
  prop: number
}

/** Renders one instance. `changed` switches one prop. Listeners are new on every render, as in a template. */
type Scenario = (changed: boolean) => any

function noop() {}
const text = () => 'text'
const options = ['a', 'b', 'c']
const day = dayjs('2024-01-01')
const nextDay = day.add(1, 'day')
const descriptionItems = options.map(key => ({ key, label: key, content: key }))
const transferItems = Array.from({ length: 5 }, (_, i) => ({ key: `${i}`, title: `Item ${i}` }))
const renderTransferItem = (item: any) => item.title

const scenarios: Record<string, Scenario> = {
  'alert': c => h(Alert, { title: 'text', showIcon: true, closable: true, type: c ? 'info' : 'error', onClose: () => noop() }),
  'avatar': c => h(Avatar, { shape: c ? 'square' : 'circle' }, text),
  'button': c => h(Button, { type: c ? 'primary' : 'default', onClick: () => noop() }, text),
  'checkbox': c => h(Checkbox, { checked: c, onChange: () => noop() }, text),
  'checkbox-group': c => h(CheckboxGroup, { options, value: c ? ['a'] : ['b'], onChange: () => noop() }),
  'date-picker': c => h(DatePicker, { value: c ? day : nextDay, onChange: () => noop() }),
  'date-range-picker': c => h(DateRangePicker, { value: c ? [day, day] : [day, nextDay], onChange: () => noop() }),
  'descriptions': c => h(Descriptions, { title: c ? 'x' : 'y', items: descriptionItems }),
  'drawer': c => h(Drawer, { open: false, title: c ? 'x' : 'y', onClose: () => noop() }, text),
  'input': c => h(Input, { value: c ? 'x' : 'y', onChange: () => noop() }),
  'modal': c => h(Modal, { open: false, title: c ? 'x' : 'y', onCancel: () => noop() }, text),
  'popover': c => h(Popover, { title: c ? 'x' : 'y', content: 'content' }, () => h('span', 'text')),
  'radio': c => h(Radio, { checked: c, onChange: () => noop() }, text),
  'rate': c => h(Rate, { value: c ? 1 : 2, onChange: () => noop() }),
  'select': c => h(Select, { value: c ? 'a' : 'b', options: [{ value: 'a' }, { value: 'b' }], onChange: () => noop() }),
  'space': c => h(Space, { size: c ? 'small' : 'large' }, () => [h('i'), h('b')]),
  'switch': c => h(Switch, { checked: c, onChange: () => noop() }),
  'tag': c => h(Tag, { color: c ? 'red' : 'blue' }, text),
  'tooltip': c => h(Tooltip, { title: c ? 'x' : 'y' }, () => h('span', 'text')),
  'transfer': c => h(Transfer, {
    dataSource: transferItems,
    targetKeys: ['4'],
    selectedKeys: c ? ['1'] : [],
    render: renderTransferItem,
    onChange: () => noop(),
  }),
}

async function measure(scenario: Scenario): Promise<Metrics> {
  const el = document.createElement('div')
  document.body.appendChild(el)
  const tick = shallowRef(0)
  const changed = shallowRef(false)
  let renders = 0

  const app = createApp(defineComponent({
    render: () => {
      void tick.value
      return h('div', [scenario(changed.value)])
    },
  }))
  app.mixin({
    beforeUpdate() {
      renders += 1
    },
  })
  app.mount(el)

  const settle = async () => {
    for (let i = 0; i < 5; i += 1) {
      await nextTick()
    }
  }
  // Without the render of the parent itself
  const count = async (update: () => void) => {
    await settle()
    renders = 0
    update()
    await settle()
    return renders - 1
  }

  const parent = await count(() => {
    tick.value += 1
  })
  const prop = await count(() => {
    changed.value = true
  })
  app.unmount()
  el.remove()
  return { parent, prop }
}

const baselinePath = path.resolve(path.dirname(fileURLToPath(import.meta.url)), 'render-baseline.json')
const baseline: Record<string, Metrics> = fs.existsSync(baselinePath)
  ? JSON.parse(fs.readFileSync(baselinePath, 'utf-8'))
  : {}
const shouldUpdate = !!process.env.UPDATE_PERF_BASELINE

describe('per-instance render budget', () => {
  const measured: Record<string, Metrics> = {}

  for (const [name, scenario] of Object.entries(scenarios)) {
    it(name, async () => {
      const metrics = await measure(scenario)
      measured[name] = metrics

      const expected = baseline[name]
      if (shouldUpdate || !expected) {
        return
      }

      for (const key of Object.keys(metrics) as (keyof Metrics)[]) {
        expect(
          metrics[key],
          `${name}.${key} grew from ${expected[key]} to ${metrics[key]} renders; update render-baseline.json if intended`,
        ).toBeLessThanOrEqual(expected[key])
      }
    })
  }

  it('report', () => {
    const rows = Object.entries(measured).map(([name, m]) => {
      const b = baseline[name]
      const fmt = (key: keyof Metrics) => b ? `${m[key]} (base ${b[key]})` : `${m[key]}`
      return `| ${name} | ${fmt('parent')} | ${fmt('prop')} |`
    })
    process.stdout.write([
      '',
      '| scenario | renders / parent render | renders / prop change |',
      '|---|---:|---:|',
      ...rows,
      '',
      '',
    ].join('\n'))

    if (shouldUpdate) {
      fs.writeFileSync(baselinePath, `${JSON.stringify(measured, null, 2)}\n`)
      process.stdout.write(`[perf] baseline written to ${baselinePath}\n`)
    }
  })
})
