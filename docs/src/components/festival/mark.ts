/** 一条留言，以及把任意 GitHub 评论压成「一行短句」的规则 */
export interface Mark {
  id: string
  login: string
  emoji: string
  text: string
  avatar?: string
  /** 评论原文地址，弹幕点开看全文 */
  url?: string
  /** 自己刚写、还没发出去的 */
  pending?: boolean
}

/** 最长 40 个半角宽度：约 20 个汉字或 40 个英文字母 */
export const MAX_WIDTH = 40
/** 同一个人最多飘几条，取最新的 */
export const MAX_PER_USER = 3
/** 总共最多取多少条，取最新的 */
export const MAX_MARKS = 200

export const ORNAMENTS = ['🔔', '🍬', '🎀', '🧦', '🍪', '🦌', '🎁', '🧣']

const LEADING_EMOJI = /^(?:\p{Extended_Pictographic}|\p{Regional_Indicator}{2})(?:\uFE0F|\p{Emoji_Modifier}|\u200D\p{Extended_Pictographic})*/u
// 旧版 Firefox 没有 Intl.Segmenter，退回按码点拆
const segmenter = typeof Intl.Segmenter === 'function' ? new Intl.Segmenter() : null
const graphemes = (s: string) => segmenter ? Array.from(segmenter.segment(s), v => v.segment) : Array.from(s)
const graphemeWidth = (g: string) => (/[\u1100-\u115F\u2E80-\uA4CF\uAC00-\uD7A3\uF900-\uFAFF\uFE30-\uFE6F\uFF00-\uFF60\uFFE0-\uFFE6\p{Extended_Pictographic}\p{Regional_Indicator}]/u.test(g) ? 2 : 1)

export function displayWidth(s: string) {
  return graphemes(s).reduce((n, g) => n + graphemeWidth(g), 0)
}

/** 按显示宽度截断，不会把 emoji 或组合字切成两半 */
export function truncate(s: string, max = MAX_WIDTH, ellipsis = '…') {
  if (displayWidth(s) <= max)
    return s
  let width = ellipsis.length
  let out = ''
  for (const g of graphemes(s)) {
    width += graphemeWidth(g)
    if (width > max)
      break
    out += g
  }
  return out.trimEnd() + ellipsis
}

/** Markdown → 第一行有内容的纯文本 */
export function toPlainLine(body: string) {
  const text = body
    .replace(/\r/g, '')
    .replace(/```[\s\S]*?(?:```|$)/g, '\n')
    .replace(/<!--[\s\S]*?(?:-->|$)/g, '')
    .replace(/!\[[^\]]*\]\([^)]*\)/g, '')
    .replace(/\[([^\]]+)\]\([^)]*\)/g, '$1')
    .replace(/<\/?[a-z][^>]*>/gi, '')
    .replace(/https?:\/\/\S+/g, '')
    // 零宽、换向控制符，以及叠很高的组合符号（会撑出弹幕的高度）
    .replace(/[\u200B\u200C\u200E\u200F\u202A-\u202E\u2060-\u2069\uFEFF]/g, '')
    .replace(/(\p{M}{2})\p{M}+/gu, '$1')
  for (const raw of text.split('\n')) {
    if (/^\s*(?:>|[-*_=]{3,}\s*$|\|)/.test(raw))
      continue
    const line = raw
      .replace(/^\s*(?:#{1,6}\s+|[-*+]\s+(?:\[[ x]\]\s*)?|\d+\.\s+)/i, '')
      .replace(/(\*\*|__|~~|`)(.+?)\1/g, '$2')
      .replace(/\s+/g, ' ')
      .trim()
    if (/[\p{L}\p{N}\p{Extended_Pictographic}]/u.test(line))
      return line
  }
  return ''
}

/** 开头的 emoji 当挂饰，其余是正文；清洗后没有内容就返回 null */
export function parseMark(login: string, body: string): Mark | null {
  const line = toPlainLine(body)
  if (!line)
    return null
  const emoji = line.match(LEADING_EMOJI)?.[0]
  const text = truncate((emoji ? line.slice(emoji.length) : line).trim())
  return { id: `${login}:${text}`, login, emoji: emoji ?? ORNAMENTS[0]!, text }
}
