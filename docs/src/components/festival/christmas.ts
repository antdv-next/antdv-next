/**
 * 圣诞彩蛋的全部「年份逻辑」：只依赖传入的日期，不需要每年维护。
 *
 *   12/24      入口、灯串和飘雪出现，24 盏灯已亮
 *   12/25      第 25 盏（树顶的星）点亮
 *   12/26      最后一天，之后自动消失
 */
import { isFestivalToday } from '@/composables/festival'
import { CHRISTMAS } from '@/composables/season'

export const FIRST_YEAR = 2025
/** 24 盏灯 + 树顶一颗星 */
export const TOTAL_LIGHTS = 25

/** [树, 饰品]：每年换一套，用完从头循环 */
const PALETTES: [tree: string, ornament: string][] = [
  ['#2f7d32', '#f5455c'],
  ['#1a7f52', '#f5455c'],
  ['#0b7285', '#f76707'],
  ['#2457a6', '#f5455c'],
  ['#5f3dc4', '#e8590c'],
  ['#a61e4d', '#2b8a3e'],
]

export interface ChristmasState {
  /** 这棵树属于哪一年的圣诞 */
  year: number
  /** 是否在活动期内（决定站点入口显不显示） */
  active: boolean
  /** 亮了几盏，0 ~ 25 */
  lit: number
  /** 距 12/25 的天数，当天及之后为 0 */
  daysLeft: number
  tree: string
  ornament: string
  /** 树干：从第一个圣诞到今年，每年一节 */
  rings: number[]
}

export function getChristmasState(now: Date): ChristmasState {
  const isDecember = now.getMonth() === 11
  const day = now.getDate()
  // 平时访问看到的是「上一个圣诞」那棵已经全亮的树
  const year = isDecember ? now.getFullYear() : Math.max(FIRST_YEAR, now.getFullYear() - 1)
  const lit = isDecember ? Math.min(day, TOTAL_LIGHTS) : TOTAL_LIGHTS
  const palette = PALETTES[(((year - FIRST_YEAR) % PALETTES.length) + PALETTES.length) % PALETTES.length]!
  return {
    year,
    active: isFestivalToday(CHRISTMAS, now),
    lit,
    daysLeft: isDecember ? Math.max(0, 25 - day) : 0,
    tree: palette[0],
    ornament: palette[1],
    rings: Array.from({ length: Math.max(1, year - FIRST_YEAR + 1) }, (_, i) => FIRST_YEAR + i),
  }
}

/** 灯的颜色按顺序循环，首页灯串和树上的灯共用 */
export const BULB_COLORS = ['#ff4d4f', '#ffc53d', '#4096ff', '#ff85c0', '#5cdbd3']

/** 可复现的随机数：同一年、同一个礼物，所有人抽到的都一样 */
export function seeded(seed: number) {
  let t = (seed * 2654435761) >>> 0
  t = Math.imul(t ^ (t >>> 15), t | 1)
  t ^= t + Math.imul(t ^ (t >>> 7), t | 61)
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296
}
