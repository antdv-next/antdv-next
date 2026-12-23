/**
 * 雪：一层盖在树上的 canvas（不接收鼠标事件）。
 *
 * 每一层枝叶有一条高度场，雪花碰到就落住并堆高一点；摇树时积雪变成粒子掉下来。
 * 画出来的雪花只是一部分，单靠它们积得太慢，所以积雪还会自己慢慢长到「雪下多大」对应的厚度。
 * 每帧直接读取枝叶的位置，所以开场动画、摇晃、缩放都不需要额外同步。
 */
export interface SnowScene {
  /** 0 ~ 100 */
  setAmount: (amount: number) => void
  /** 积雪出现的进度，开场时枝叶落定后再出现 */
  reveal: () => void
  shake: () => void
  burst: () => void
  destroy: () => void
}

interface Flake { x: number, y: number, r: number, vy: number, phase: number, sway: number }
interface Rect { x: number, y: number, w: number, h: number }
interface Clump { x: number, y: number, vx: number, vy: number, r: number, life: number }

const SAMPLES = 48
const MAX_DEPTH = 9
/** 雪花每经过一层枝叶，落在上面的概率；其余的落到更下面的枝叶上 */
const LAND_CHANCE = 0.5
/** 积雪恢复的快慢，秒：摇掉后过这么久恢复约三分之二 */
const REGROW = 9

export function createSnow(canvas: HTMLCanvasElement, getRows: () => HTMLElement[], reducedMotion: boolean): SnowScene {
  const ctx = canvas.getContext('2d')!
  let width = 0
  let height = 0
  let amount = 50
  let revealAt = 0
  let raf = 0
  let last = performance.now()
  const flakes: Flake[] = []
  const clumps: Clump[] = []
  const caps: Float32Array[] = []

  const rand = (a: number, b: number) => a + Math.random() * (b - a)

  function resize() {
    const dpr = Math.min(window.devicePixelRatio || 1, 2)
    width = canvas.clientWidth
    height = canvas.clientHeight
    canvas.width = width * dpr
    canvas.height = height * dpr
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
  }

  function spawn(anywhere = false): Flake {
    return {
      x: rand(-20, width + 20),
      y: anywhere ? rand(0, height) : rand(-40, -4),
      r: rand(1, 3.2),
      vy: rand(26, 64),
      phase: rand(0, Math.PI * 2),
      sway: rand(6, 20),
    }
  }

  function targetCount() {
    return Math.round((amount / 100) * Math.min(420, (width * height) / 2600))
  }

  /** 第 row 层第 i 个采样点最终会积多厚 */
  function fullDepth(row: number, i: number) {
    if (amount <= 0)
      return 0
    const seed = row * 1.9
    return (2.6 + amount * 0.05) * (1 + Math.sin(i * 0.33 + seed) * 0.3 + Math.sin(i * 0.9 + seed * 2) * 0.17)
  }

  function growCaps(n: number, dt: number) {
    while (caps.length < n) {
      const row = caps.length
      caps.push(Float32Array.from({ length: SAMPLES }, (_, i) => fullDepth(row, i)))
    }
    const k = reducedMotion ? 1 : 1 - Math.exp(-dt / REGROW)
    caps.forEach((cap, row) => {
      for (let i = 0; i < SAMPLES; i++)
        cap[i] = cap[i]! + (fullDepth(row, i) - cap[i]!) * k
    })
  }

  /** 胶囊形枝叶在 x 处的上表面，相对顶边的下沉量 */
  function surface(x: number, w: number, r: number) {
    const dx = x < r ? r - x : x > w - r ? x - (w - r) : 0
    return r - Math.sqrt(Math.max(0, r * r - dx * dx))
  }

  /** 这一帧雪花落在了哪一层，没落住返回 -1 */
  function landing(f: Flake, prevY: number, rects: Rect[]) {
    return rects.findIndex((rect, row) => {
      const x = f.x - rect.x
      if (x < rect.h * 0.16 || x > rect.w - rect.h * 0.16)
        return false
      const depth = caps[row]![Math.round((x / rect.w) * (SAMPLES - 1))]! * rect.h / 38
      const top = rect.y + surface(x, rect.w, rect.h / 2) - depth * 0.6
      return prevY < top && f.y >= top && Math.random() < LAND_CHANCE
    })
  }

  function frame(now: number) {
    const dt = Math.min(0.05, (now - last) / 1000)
    last = now
    ctx.clearRect(0, 0, width, height)
    ctx.fillStyle = '#fff'

    const box = canvas.getBoundingClientRect()
    const rects = getRows().map((el) => {
      const b = el.getBoundingClientRect()
      return { x: b.left - box.left, y: b.top - box.top, w: b.width, h: b.height }
    })
    growCaps(rects.length, dt)

    const want = targetCount()
    while (flakes.length < want) flakes.push(spawn(true))
    if (flakes.length > want)
      flakes.length = want

    ctx.globalAlpha = 0.92
    ctx.beginPath()
    for (const f of flakes) {
      const prevY = f.y
      f.y += f.vy * dt
      f.x += Math.sin(now / 1000 + f.phase) * f.sway * dt
      const row = revealAt ? landing(f, prevY, rects) : -1
      if (row >= 0) {
        const rect = rects[row]!
        const cap = caps[row]!
        const i = Math.round(((f.x - rect.x) / rect.w) * (SAMPLES - 1))
        for (let k = -2; k <= 2; k++) {
          if (cap[i + k] !== undefined)
            cap[i + k] = Math.min(MAX_DEPTH, cap[i + k]! + (1 - Math.abs(k) * 0.3) * f.r * 0.45)
        }
        Object.assign(f, spawn())
      }
      else if (f.y > height + 6) {
        Object.assign(f, spawn())
      }
      ctx.moveTo(f.x + f.r, f.y)
      ctx.arc(f.x, f.y, f.r, 0, Math.PI * 2)
    }
    ctx.fill()

    // 积雪
    const grow = revealAt ? Math.min(1, (now - revealAt) / 900) : 0
    if (grow > 0) {
      ctx.globalAlpha = 1
      rects.forEach((rect, r) => {
        const cap = caps[r]!
        const radius = rect.h / 2
        const unit = rect.h / 38
        const from = radius * 0.32
        const to = rect.w - from
        const steps = Math.max(12, Math.round((to - from) / 5))
        const depth = (p: number) => {
          const s = p * (SAMPLES - 1)
          const i = Math.floor(s)
          const v = cap[i]! + ((cap[i + 1] ?? cap[i]!) - cap[i]!) * (s - i)
          // 两端收薄，像真的雪一样搭在边上
          return v * unit * grow * Math.min(1, Math.sin(Math.PI * p) * 3.2)
        }
        ctx.beginPath()
        for (let s = 0; s <= steps; s++) {
          const p = s / steps
          const x = from + (to - from) * p
          const y = rect.y + surface(x, rect.w, radius) - depth(p)
          if (s === 0)
            ctx.moveTo(rect.x + x, y)
          else ctx.lineTo(rect.x + x, y)
        }
        for (let s = steps; s >= 0; s--) {
          const p = s / steps
          const x = from + (to - from) * p
          const d = depth(p)
          const drip = Math.min(4 * unit, d * (0.35 + 0.35 * Math.sin(x / (9 * unit) + r * 1.7)))
          ctx.lineTo(rect.x + x, rect.y + surface(x, rect.w, radius) + Math.max(0, drip))
        }
        ctx.closePath()
        ctx.fill()
      })
    }

    // 掉落的雪块
    for (let i = clumps.length - 1; i >= 0; i--) {
      const c = clumps[i]!
      c.vy += 520 * dt
      c.x += c.vx * dt
      c.y += c.vy * dt
      c.life -= dt
      if (c.life <= 0 || c.y > height) {
        clumps.splice(i, 1)
        continue
      }
      ctx.globalAlpha = Math.min(1, c.life * 2)
      ctx.beginPath()
      ctx.arc(c.x, c.y, c.r, 0, Math.PI * 2)
      ctx.fill()
    }
    ctx.globalAlpha = 1

    if (!reducedMotion)
      raf = requestAnimationFrame(frame)
  }

  function drawOnce() {
    if (reducedMotion)
      requestAnimationFrame(frame)
  }

  const ro = new ResizeObserver(() => {
    resize()
    drawOnce()
  })
  ro.observe(canvas)
  resize()
  raf = requestAnimationFrame(frame)

  return {
    setAmount(v) {
      amount = v
      drawOnce()
    },
    reveal() {
      revealAt = reducedMotion ? performance.now() - 5000 : performance.now()
      drawOnce()
    },
    shake() {
      // 没有动画就没有掉落和重新积雪的过程，保持原样
      if (reducedMotion)
        return
      const box = canvas.getBoundingClientRect()
      getRows().forEach((el, r) => {
        const b = el.getBoundingClientRect()
        const cap = caps[r]
        if (!cap)
          return
        for (let i = 0; i < SAMPLES; i++) {
          if (Math.random() < cap[i]! / 7) {
            clumps.push({
              x: b.left - box.left + (b.width * i) / SAMPLES,
              y: b.top - box.top,
              vx: rand(-70, 70),
              vy: rand(-90, 10),
              r: rand(1.4, 1.4 + cap[i]! * 0.5),
              life: rand(0.7, 1.5),
            })
          }
          cap[i] = cap[i]! * rand(0.05, 0.25)
        }
      })
    },
    burst() {
      if (reducedMotion)
        return
      for (let i = 0; i < 160; i++)
        clumps.push({ x: rand(0, width), y: rand(-160, 0), vx: rand(-40, 40), vy: rand(20, 160), r: rand(1.5, 4.5), life: rand(1.2, 2.2) })
    },
    destroy() {
      cancelAnimationFrame(raf)
      ro.disconnect()
    },
  }
}
