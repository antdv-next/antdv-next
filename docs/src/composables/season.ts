/**
 * 岁末两个节日（圣诞、元旦）的日期和时钟：到点自动出现、自动消失，每年不用改。
 *
 * 预览任意时刻：localStorage.setItem('antdv-festival-now', '2026-12-31T23:59:50') 后刷新，
 * 时钟会从那一刻开始走；删掉这个键恢复正常。
 */
import type { Festival } from './festival'
import { computed, ref } from 'vue'
import { isFestivalToday } from './festival'

export const CHRISTMAS: Festival = { dates: ['12-24', '12-25', '12-26'], forceKey: 'antdv-force-christmas' }
export const NEW_YEAR: Festival = { dates: ['12-31', '01-01', '01-02', '01-03'], forceKey: 'antdv-force-new-year', graceHours: 0 }

export type Season = 'christmas' | 'newYear' | null

export function getSeason(now: Date): Season {
  if (isFestivalToday(CHRISTMAS, now))
    return 'christmas'
  return isFestivalToday(NEW_YEAR, now) ? 'newYear' : null
}

/** 要迎接（或刚到）的那一年 */
export function getNewYear(now: Date) {
  return now.getMonth() === 11 ? now.getFullYear() + 1 : now.getFullYear()
}

function readOffset() {
  try {
    const time = new Date(localStorage.getItem('antdv-festival-now') ?? '').getTime()
    return Number.isNaN(time) ? 0 : time - Date.now()
  }
  catch {
    return 0
  }
}
const offset = readOffset()

/** 全站共用的「现在」：岁末每秒走一次（倒计时和跨年要用），平时每分钟一次 */
export const now = ref(new Date(Date.now() + offset))
function tick() {
  now.value = new Date(Date.now() + offset)
  const month = now.value.getMonth()
  window.setTimeout(tick, month === 11 || month === 0 ? 1000 - now.value.getMilliseconds() : 60_000)
}
tick()

/** 只在整点变化的「现在」，只关心日期的地方用它，免得每秒重算 */
const hourStamp = computed(() => new Date(now.value).setMinutes(0, 0, 0))
export const currentHour = computed(() => new Date(hourStamp.value))

export const season = computed(() => getSeason(currentHour.value))

/** 彩蛋时钟里的某个时刻，对应的真实时间戳 */
export function toRealTime(date: Date) {
  return date.getTime() - offset
}
