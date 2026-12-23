/**
 * 直接读 GitHub 讨论帖的评论：公开仓库的 REST 接口可以匿名、跨域访问，不需要后端。
 * 限额是每个访客 IP 每小时 60 次，所以结果在本地缓存几分钟，刷新页面不重复请求。
 */
import type { Mark } from './mark'
import { MAX_MARKS, MAX_PER_USER, parseMark } from './mark'

const REPO = 'antdv-next/antdv-next'
const CACHE_MS = 5 * 60 * 1000
const TIMEOUT_MS = 6000

export function discussionUrl(number: number) {
  return `https://github.com/${REPO}/discussions/${number}`
}

export interface RawComment {
  id: number
  body: string
  html_url: string
  created_at: string
  parent_id: number | null
  user: { login: string, type: string, avatar_url: string } | null
}

/** 只要顶层评论；去掉机器人；每人限几条；最新的在前 */
export function toMarks(comments: RawComment[]): Mark[] {
  const perUser = new Map<string, number>()
  const seen = new Set<string>()
  const out: Mark[] = []
  for (const c of [...comments].sort((a, b) => b.created_at.localeCompare(a.created_at))) {
    if (c.parent_id || !c.user || c.user.type !== 'User')
      continue
    const mark = parseMark(c.user.login, c.body)
    const used = perUser.get(c.user.login) ?? 0
    if (!mark || seen.has(mark.id) || used >= MAX_PER_USER)
      continue
    seen.add(mark.id)
    perUser.set(c.user.login, used + 1)
    out.push({ ...mark, id: String(c.id), url: c.html_url, avatar: c.user.avatar_url })
    if (out.length >= MAX_MARKS)
      break
  }
  return out
}

async function getPage(number: number, page: number) {
  const res = await fetch(`https://api.github.com/repos/${REPO}/discussions/${number}/comments?per_page=100&page=${page}`, {
    headers: { Accept: 'application/vnd.github+json' },
    signal: AbortSignal.timeout(TIMEOUT_MS),
  })
  if (!res.ok)
    throw new Error(`GitHub ${res.status}`)
  const lastUrl = res.headers.get('link')?.split(',').find(l => l.includes('rel="last"'))?.match(/<([^>]+)>/)?.[1]
  const last = lastUrl ? Number(new URL(lastUrl).searchParams.get('page')) : page
  return { comments: await res.json() as RawComment[], last }
}

export async function fetchMarks(number: number): Promise<Mark[]> {
  const key = `antdv-festival-discussion-${number}`
  let stale: Mark[] | undefined
  try {
    const cached = JSON.parse(localStorage.getItem(key) || 'null')
    if (cached) {
      if (Date.now() - cached.time < CACHE_MS)
        return cached.marks
      stale = cached.marks
    }
  }
  catch {}
  try {
    const first = await getPage(number, 1)
    // 评论按时间正序返回，很多时只再取最后两页，即最新的 200 条左右
    const pages = [first.last - 1, first.last].filter(p => p > 1)
    const rest = await Promise.all(pages.map(p => getPage(number, p)))
    const marks = toMarks([...first.comments, ...rest.flatMap(r => r.comments)])
    try {
      localStorage.setItem(key, JSON.stringify({ time: Date.now(), marks }))
    }
    catch {}
    return marks
  }
  catch (e) {
    // 超限或连不上时用上次的结果
    if (stale)
      return stale
    throw e
  }
}
