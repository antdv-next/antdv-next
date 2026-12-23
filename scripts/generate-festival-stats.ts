/**
 * 节日彩蛋用的提交统计，写入 docs/src/assets/festival-stats.json：
 *   contributors   每年每人的提交次数（圣诞树下的雪人）
 *   weeklyCommits  每年每周的提交次数（元旦夜景里的楼）
 * 只重算今年和去年，更早的年份原样保留。随站点构建运行，失败时沿用仓库里的数据，不影响构建。
 */
import { readFile, writeFile } from 'node:fs/promises'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { Octokit } from '@octokit/rest'
import { isBotAuthor } from './generate-contributors'

interface FestivalStats {
  contributors: Record<string, Record<string, number>>
  weeklyCommits: Record<string, number[]>
}

interface CommitLike {
  parents: unknown[]
  author: { login?: string, type?: string } | null
  commit: { author: { date?: string, name?: string } | null }
}

const repoRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
const outputFile = path.join(repoRoot, 'docs', 'src', 'assets', 'festival-stats.json')
/** 普通用户类型的自动化账号，GitHub 不会标成 Bot */
const AUTOMATION_LOGINS = new Set(['yanyubot'])
const WEEKS = 53
const DAY_MS = 86400000

function countCommits(commits: CommitLike[], years: number[]): FestivalStats {
  const stats: FestivalStats = { contributors: {}, weeklyCommits: {} }
  for (const year of years) {
    stats.contributors[year] = {}
    stats.weeklyCommits[year] = Array.from({ length: WEEKS }, () => 0)
  }
  for (const { parents, author, commit } of commits) {
    const date = commit.author?.date ? new Date(commit.author.date) : null
    if (!date || parents.length > 1 || isBotAuthor(author) || AUTOMATION_LOGINS.has(author?.login ?? '') || commit.author?.name?.endsWith('[bot]'))
      continue
    const year = date.getUTCFullYear()
    const weeks = stats.weeklyCommits[year]
    if (!weeks)
      continue
    weeks[Math.floor((date.getTime() - Date.UTC(year, 0, 1)) / DAY_MS / 7)]!++
    if (author?.login) {
      const people = stats.contributors[year]!
      people[author.login] = (people[author.login] ?? 0) + 1
    }
  }
  for (const year of years)
    stats.contributors[year] = Object.fromEntries(Object.entries(stats.contributors[year]!).sort((a, b) => b[1] - a[1]))
  return stats
}

function serialize(stats: FestivalStats) {
  // 每周的数字写在一行里，方便看 diff
  return `${JSON.stringify(stats, null, 2).replace(/\[[^\]]*\]/g, m => `[${JSON.parse(m).join(', ')}]`)}\n`
}

async function execute() {
  const token = process.env.GITHUB_ACCESS_TOKEN || process.env.GITHUB_TOKEN
  if (!token) {
    console.warn('GITHUB_ACCESS_TOKEN or GITHUB_TOKEN is not set; skipping festival stats generation.')
    return
  }
  const thisYear = new Date().getUTCFullYear()
  const years = [thisYear - 1, thisYear]
  const octokit = new Octokit({ auth: token })
  const commits = await octokit.paginate(octokit.rest.repos.listCommits, {
    owner: 'antdv-next',
    repo: 'antdv-next',
    since: `${years[0]}-01-01T00:00:00Z`,
    per_page: 100,
  })
  const current = JSON.parse(await readFile(outputFile, 'utf8')) as FestivalStats
  const fresh = countCommits(commits as CommitLike[], years)
  for (const year of years) {
    // 新年头几天还没有提交，先不写空年份，页面会用最近一年的数据
    if (!Object.keys(fresh.contributors[year]!).length)
      continue
    current.contributors[year] = fresh.contributors[year]!
    current.weeklyCommits[year] = fresh.weeklyCommits[year]!
  }
  await writeFile(outputFile, serialize(current), 'utf8')
  console.log(`Generated festival stats: ${path.relative(repoRoot, outputFile)}`)
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  execute().catch((error: unknown) => {
    console.warn('Failed to generate festival stats, keeping the committed data:', error)
  })
}

export { countCommits, serialize }
