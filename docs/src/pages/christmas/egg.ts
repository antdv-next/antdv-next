import type { ChristmasState } from '@/components/festival/christmas'
import { BULB_COLORS, getChristmasState } from '@/components/festival/christmas'
import { localeStore } from '@/composables/local-store'
import { currentHour } from '@/composables/season'
import { getContributors } from './community'

interface EggSegment {
  text: string
  color?: string
  bold?: boolean
}

const WIDTHS = [2, 5, 8, 11, 6, 10, 14, 18, 11, 16, 21, 26]

/** 控制台里的树，和页面上的是同一棵：同样 12 层、同样的灯 */
function build(state: ChristmasState, zh: boolean, url: string, people: number): EggSegment[] {
  const out: EggSegment[] = []
  const center = 18
  const starLit = state.lit >= 25
  out.push({ text: `${' '.repeat(center - 1)}${starLit ? '★' : '☆'}\n`, color: starLit ? '#faad14' : '#8c8c8c' })
  WIDTHS.forEach((w, i) => {
    // 从最下面一层往上亮，每层左右各一盏
    const fromBottom = WIDTHS.length - 1 - i
    const bulb = (n: number) => (n < state.lit ? { text: '●', color: BULB_COLORS[n % BULB_COLORS.length] } : { text: '○', color: '#8c8c8c' })
    out.push({ text: ' '.repeat(Math.round(center - w / 2) - 2) })
    out.push(bulb(fromBottom * 2))
    out.push({ text: '█'.repeat(w), color: state.tree })
    out.push(bulb(fromBottom * 2 + 1))
    out.push({ text: '\n' })
  })
  state.rings.slice(-3).reverse().forEach(y => out.push({ text: `${' '.repeat(center - 3)}▐${y}▌\n`, color: '#a0714f' }))
  out.push({ text: '\n' })
  out.push({ text: zh ? `圣诞快乐，${state.year}。\n` : `Merry Christmas, ${state.year}.\n`, bold: true })
  out.push({ text: zh ? `今年有 ${people} 位开发者一起写了 antdv-next。\n` : `${people} developers built antdv-next this year.\n` })
  out.push({ text: zh ? '来树下找找自己：' : 'Find yourself under the tree: ' })
  out.push({ text: url, color: '#1677ff' })
  return out
}

/** 圣诞期间打开 DevTools 的人，会先在这里看到一棵树 */
export function printChristmasConsoleEgg() {
  const state = getChristmasState(currentHour.value)
  const segments = build(state, localeStore.value.startsWith('zh'), `${window.location.origin}/christmas`, getContributors(state.year).length)
  console.log(
    `\n${segments.map(s => `%c${s.text}`).join('')}\n`,
    ...segments.map(s => `color:${s.color ?? 'inherit'};line-height:1.15;${s.bold ? 'font-weight:bold;' : ''}`),
  )
}
