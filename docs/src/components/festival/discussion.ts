/**
 * 读 GitHub 讨论帖的评论。GitHub 匿名接口限额是每个 IP 每小时 60 次，访客共用网络时很容易用完，
 * 所以先从站点服务器读（nginx 转发 GitHub 并缓存 5 分钟），都读不到再直接找 GitHub。
 * 服务器只转发 config/festival.ts 里的帖子，换帖子时 nginx 的 location 也要改。
 */
import type { Mark } from './mark'
import { MAX_MARKS, MAX_PER_USER, parseMark } from './mark'

const REPO = 'antdv-next/antdv-next'
const CACHE_MS = 2 * 60 * 1000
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

type Source = (number: number, page: number) => string

const SITE = 'https://www.antdv-next.com'
const fromSite = (origin: string): Source => (number, page) => `${origin}/festival/comments/${number}/${page}`
/** 当前站点、主站、GitHub，依次尝试；本地开发和预览环境没有转发，会落到主站 */
function getSources(): Source[] {
  return [
    ...new Set([location.origin, SITE]),
  ].map(fromSite).concat((number, page) => `https://api.github.com/repos/${REPO}/discussions/${number}/comments?per_page=100&page=${page}`)
}

/** GitHub 的匿名次数用完了，和连不上区分开 */
export class RateLimitError extends Error {}

async function getPage(source: Source, number: number, page: number) {
  const res = await fetch(source(number, page), { signal: AbortSignal.timeout(TIMEOUT_MS) })
  if (res.status === 403 || res.status === 429)
    throw new RateLimitError()
  // 没配置转发的站点会返回首页的 HTML
  if (!res.ok || !res.headers.get('content-type')?.includes('json'))
    throw new Error(`Unexpected response ${res.status}`)
  const lastUrl = res.headers.get('link')?.split(',').find(l => l.includes('rel="last"'))?.match(/<([^>]+)>/)?.[1]
  const last = lastUrl ? Number(new URL(lastUrl).searchParams.get('page')) : page
  return { comments: await res.json() as RawComment[], last }
}

async function getMarks(source: Source, number: number) {
  const first = await getPage(source, number, 1)
  // 评论按时间正序返回，很多时只再取最后两页，即最新的 200 条左右
  const pages = [first.last - 1, first.last].filter(p => p > 1)
  const rest = await Promise.all(pages.map(p => getPage(source, number, p)))
  return toMarks([...first.comments, ...rest.flatMap(r => r.comments)])
}

/** 都读不到时抛出最后一个来源（GitHub）的错误 */
async function getFromSources(number: number) {
  let error: unknown
  for (const source of getSources()) {
    try {
      return await getMarks(source, number)
    }
    catch (e) {
      error = e
    }
  }
  throw error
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
    const marks = await getFromSources(number)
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
