/**
 * Vane 与各 Agent 之间的光流，画在节点下方的一层 canvas 上。
 * 只负责绘制：节点坐标由组件从真实 DOM 量出后传入。
 */

export interface StreamPoint {
  x: number
  y: number
}

export interface StreamScene {
  width: number
  height: number
  hub: StreamPoint
  nodes: StreamPoint[]
  /** 弯折点在连线上的位置，0 为 Vane，1 为 Agent */
  bend: number
  custom: { x: number, from: number, to: number }
}

interface Bezier {
  x1: number
  y1: number
  cx1: number
  cy1: number
  cx2: number
  cy2: number
  x2: number
  y2: number
}

/** 一轮派活的时间点（秒）：主控交方案、Vane 同时派发、成员先后交回、Vane 一起交还主控 */
const TRIP = 1.4
const DISPATCH = 1.8
const RETURN = 5.4
const STAGGER = 1.1
const REST = 2

export type StreamStep = 'plan' | 'dispatch' | 'work' | 'collect' | 'report'

/** 单条连线的状态：连线与节点的亮度，以及正在路上的光点 */
interface LinkState {
  line: number
  tile: number
  progress?: number
  direction?: 1 | -1
}

const IDLE_LINK: LinkState = { line: 0, tile: 0 }

const STRANDS = 4
const CORE = 1
const TAIL = 30
/** 空闲时的连线颜色，只有正在工作的连线才带品牌色 */
const IDLE = '#8f98ae'

const clamp = (v: number) => Math.min(1, Math.max(0, v))
const ease = (v: number) => v < 0.5 ? 2 * v * v : 1 - (-2 * v + 2) ** 2 / 2

function rgba(hex: string, alpha: number) {
  const n = Number.parseInt(hex.slice(1), 16)
  return `rgba(${n >> 16}, ${(n >> 8) & 255}, ${n & 255}, ${alpha})`
}

/** 预渲染的柔光贴图，比逐帧 shadowBlur 便宜得多 */
function createGlow(color: string) {
  const size = 128
  const canvas = document.createElement('canvas')
  canvas.width = size
  canvas.height = size
  const ctx = canvas.getContext('2d')!
  const g = ctx.createRadialGradient(size / 2, size / 2, 0, size / 2, size / 2, size / 2)
  g.addColorStop(0, rgba(color, 1))
  g.addColorStop(0.2, rgba(color, 0.5))
  g.addColorStop(0.5, rgba(color, 0.13))
  g.addColorStop(1, rgba(color, 0))
  ctx.fillStyle = g
  ctx.fillRect(0, 0, size, size)
  return canvas
}

function pointAt(b: Bezier, t: number): StreamPoint {
  const u = 1 - t
  const a0 = u * u * u
  const a1 = 3 * u * u * t
  const a2 = 3 * u * t * t
  const a3 = t * t * t
  return {
    x: a0 * b.x1 + a1 * b.cx1 + a2 * b.cx2 + a3 * b.x2,
    y: a0 * b.y1 + a1 * b.cy1 + a2 * b.cy2 + a3 * b.y2,
  }
}

export function createStreams(
  canvas: HTMLCanvasElement,
  colors: string[],
  /** 主控的下标，以及每一轮接活的成员下标 */
  { lead, rounds }: { lead: number, rounds: number[][] },
  on: {
    lit: (index: number, level: number) => void
    hub: (level: number) => void
    step: (round: number, step: StreamStep) => void
  },
) {
  const ctx = canvas.getContext('2d')!
  const glows = colors.map(createGlow)
  const backlight = createGlow('#1677ff')
  /** 悬停强调的缓动值，每个 Agent 一个 */
  const focus = colors.map(() => 0)
  let scene: StreamScene | null = null
  let hovered: number | null = null
  let time = 0
  let round = 0
  let clock = 0
  let last = 0
  let frame = 0
  let dpr = 1

  function glow(sprite: HTMLCanvasElement, x: number, y: number, radius: number, alpha: number) {
    if (alpha <= 0.003)
      return
    ctx.globalAlpha = Math.min(1, alpha)
    ctx.drawImage(sprite, x - radius, y - radius, radius * 2, radius * 2)
    ctx.globalAlpha = 1
  }

  function curve(s: StreamScene, index: number, strand: number): Bezier {
    const node = s.nodes[index]!
    const spread = (strand - (STRANDS - 1) / 2) / ((STRANDS - 1) / 2)
    const sway = Math.sin(time * 0.45 + index * 1.7 + strand * 0.55)
    const width = s.width > 560 ? 1 : 0.5
    const mx = s.hub.x + (node.x - s.hub.x) * s.bend
    return {
      x1: s.hub.x,
      y1: s.hub.y,
      cx1: mx,
      cy1: s.hub.y + (spread * 14 + sway * 6) * width,
      cx2: mx,
      cy2: node.y + (spread * -10 + sway * 7) * width,
      x2: node.x,
      y2: node.y,
    }
  }

  function comet(b: Bezier, index: number, progress: number, direction: 1 | -1) {
    const color = colors[index]!
    const head = direction === 1 ? ease(progress) : 1 - ease(progress)
    // 起止处收拢拖尾，避免凭空出现或消失
    const strength = Math.min(1, progress * 6, (1 - progress) * 6 + 0.25)
    let prev = pointAt(b, clamp(head))
    ctx.lineCap = 'round'
    for (let i = 1; i <= TAIL; i++) {
      const next = pointAt(b, clamp(head - direction * i * 0.011))
      const fade = (1 - i / TAIL) ** 1.6
      ctx.strokeStyle = rgba(color, fade * strength)
      ctx.lineWidth = 0.5 + 1.7 * fade
      ctx.beginPath()
      ctx.moveTo(prev.x, prev.y)
      ctx.lineTo(next.x, next.y)
      ctx.stroke()
      prev = next
    }
    const p = pointAt(b, clamp(head))
    glow(glows[index]!, p.x, p.y, 15, 0.9 * strength)
  }

  const backAt = (k: number) => RETURN + k * STAGGER + TRIP
  const reportAt = () => backAt(rounds[round]!.length - 1) + 0.4
  const roundLength = () => reportAt() + TRIP + REST

  function leadLink(): LinkState {
    const report = reportAt()
    const tile = clamp(clock / 0.4) * clamp(roundLength() - clock)
    if (clock < TRIP)
      return { line: tile, tile, progress: clock / TRIP, direction: -1 }
    // 成员干活时主控的连线保持接通但变淡，直到结果交回
    const quiet = clamp((clock - TRIP) / 0.6) * clamp((report - clock) / 0.4)
    const line = tile * (1 - 0.55 * quiet)
    if (clock >= report && clock < report + TRIP)
      return { line, tile, progress: (clock - report) / TRIP, direction: 1 }
    return { line, tile }
  }

  function memberLink(order: number): LinkState {
    const back = RETURN + order * STAGGER
    if (clock < DISPATCH || clock > back + TRIP)
      return IDLE_LINK
    if (clock < DISPATCH + TRIP) {
      const progress = (clock - DISPATCH) / TRIP
      const lit = 0.4 * progress + 0.6 * clamp((progress - 0.85) / 0.15)
      return { line: lit, tile: clamp((progress - 0.85) / 0.15), progress, direction: 1 }
    }
    if (clock < back)
      return { line: 1, tile: 1 }
    const progress = (clock - back) / TRIP
    return { line: 1 - progress, tile: 1 - progress, progress, direction: -1 }
  }

  function linkState(index: number, still: boolean): LinkState {
    const order = rounds[round]!.indexOf(index)
    if (still)
      return index === lead || order >= 0 ? { line: 1, tile: 1 } : IDLE_LINK
    if (index === lead)
      return leadLink()
    return order >= 0 ? memberLink(order) : IDLE_LINK
  }

  /** 消息或结果抵达时，Vane 短暂亮一下 */
  function hubLevel() {
    const arrivals = [TRIP, ...rounds[round]!.map((_, k) => backAt(k))]
    return Math.max(...arrivals.map(at => clock < at ? 0 : clamp(1 - (clock - at) / 0.9)))
  }

  function currentStep(): StreamStep {
    if (clock < DISPATCH)
      return 'plan'
    if (clock < DISPATCH + TRIP + 1)
      return 'dispatch'
    if (clock < RETURN)
      return 'work'
    return clock < reportAt() ? 'collect' : 'report'
  }

  /** still：减少动态效果时的静止画面，点亮主控与第一轮成员 */
  function draw(still = false) {
    const s = scene
    if (!s)
      return
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
    ctx.clearRect(0, 0, s.width, s.height)

    ctx.strokeStyle = 'rgba(163, 171, 192, 0.4)'
    ctx.lineWidth = 1
    ctx.setLineDash([2, 5])
    ctx.beginPath()
    ctx.moveTo(s.custom.x, s.custom.from)
    ctx.lineTo(s.custom.x, s.custom.to)
    ctx.stroke()
    ctx.setLineDash([])

    glow(backlight, s.hub.x, s.hub.y, 180, 0.16)

    colors.forEach((color, index) => {
      const link = linkState(index, still)
      const node = s.nodes[index]!
      const f = focus[index]!
      const lit = Math.max(link.line, f)
      const tile = Math.max(link.tile, f)
      const others = hovered === null ? 0 : Math.max(...focus)
      const dim = 1 - 0.6 * others * (1 - f)

      const core = curve(s, index, CORE)
      glow(glows[index]!, node.x, node.y, 52, 0.28 * tile * dim)
      for (let strand = 0; strand < STRANDS; strand++) {
        const b = curve(s, index, strand)
        ctx.lineWidth = strand === CORE ? 1.2 : 0.7
        ctx.beginPath()
        ctx.moveTo(b.x1, b.y1)
        ctx.bezierCurveTo(b.cx1, b.cy1, b.cx2, b.cy2, b.x2, b.y2)
        ctx.globalAlpha = dim * (1 - lit)
        ctx.strokeStyle = rgba(IDLE, 0.26)
        ctx.stroke()
        if (lit > 0) {
          ctx.globalAlpha = dim * lit
          ctx.strokeStyle = rgba(color, strand === CORE ? 0.8 : 0.4)
          ctx.stroke()
        }
      }
      ctx.globalAlpha = 1

      if (link.direction && dim > 0.5)
        comet(core, index, link.progress!, link.direction)
      on.lit(index, Math.round(tile * dim * 20) / 20)
    })
    on.hub(still ? 0 : Math.round(hubLevel() * 20) / 20)
    on.step(round, currentStep())
  }

  function tick(now: number) {
    // 切回标签页时不补跑丢掉的时间
    const dt = Math.min(0.05, (now - last) / 1000)
    last = now
    time += dt
    clock += dt
    if (clock >= roundLength()) {
      round = (round + 1) % rounds.length
      clock = 0
    }
    focus.forEach((v, i) => {
      focus[i] = v + ((hovered === i ? 1 : 0) - v) * Math.min(1, dt * 9)
    })
    draw()
    frame = requestAnimationFrame(tick)
  }

  return {
    setScene(next: StreamScene) {
      scene = next
      dpr = Math.min(window.devicePixelRatio || 1, 2)
      canvas.width = Math.round(next.width * dpr)
      canvas.height = Math.round(next.height * dpr)
    },
    setHovered(index: number | null) {
      hovered = index
    },
    start() {
      if (frame)
        return
      last = performance.now()
      frame = requestAnimationFrame(tick)
    },
    stop() {
      cancelAnimationFrame(frame)
      frame = 0
    },
    /** 停着的时候重画一帧；focus 直接到位，暂停时悬停仍有反馈 */
    render(still = false) {
      focus.forEach((_, i) => {
        focus[i] = hovered === i ? 1 : 0
      })
      draw(still)
    },
  }
}
