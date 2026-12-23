/**
 * 树下的人：
 *   贡献者   从提交记录按年统计（scripts/generate-festival-stats.ts）
 *   留言的人 来自 GitHub 讨论帖的评论
 * 两者合并成一份名单，每人一个雪人。
 */
import type { Mark } from '@/components/festival/mark'
import docContributors from '@/assets/contributors.json'
import stats from '@/assets/festival-stats.json'

export interface Person {
  login: string
  /** 当年提交次数，0 表示只留了言 */
  commits: number
  components: string[]
  mark?: Mark
}

const byYear = stats.contributors as Record<string, Record<string, number>>
const LATEST = Math.max(...Object.keys(byYear).map(Number))
const docs = docContributors as { logins: string[], components: Record<string, number[]> }

/** 当年还没有数据时，先用最近一年的名单代替 */
export function getContributors(year: number): Person[] {
  return Object.entries(byYear[Math.min(year, LATEST)] ?? {}).map(([login, commits]) => {
    const idx = docs.logins.indexOf(login)
    return {
      login,
      commits,
      components: idx < 0 ? [] : Object.keys(docs.components).filter(k => docs.components[k]!.includes(idx)),
    }
  })
}

export function getPeople(year: number, marks: Mark[]): Person[] {
  const people = getContributors(year)
  const byLogin = new Map(people.map(p => [p.login.toLowerCase(), p]))
  for (const mark of marks) {
    const hit = byLogin.get(mark.login.toLowerCase())
    if (hit) {
      hit.mark ??= mark
    }
    else if (!mark.pending) {
      const person: Person = { login: mark.login, commits: 0, components: [], mark }
      people.push(person)
      byLogin.set(mark.login.toLowerCase(), person)
    }
  }
  return people
}

export function hash(s: string) {
  let h = 2166136261
  for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 16777619)
  return h >>> 0
}
