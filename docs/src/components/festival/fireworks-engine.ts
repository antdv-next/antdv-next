/**
 * 烟花引擎，首页和元旦页共用。
 *
 * 拖尾不是画出来的线段，而是每帧把画布淡掉一点、只画火花新走过的一小段，
 * 所以弧线、下坠、闪烁都会自然留下轨迹。
 */
export type Kind = 'peony' | 'willow' | 'ring' | 'crackle' | 'palm' | 'vue'

export const PALETTE = {
  // 浅色页面用正片叠底，颜色要够深；深色页面要够亮
  light: ['#f5222d', '#fa8c16', '#1677ff', '#722ed1', '#eb2f96', '#13a8a8'],
  dark: ['#ff6b6b', '#ffb84d', '#5aa9ff', '#b98cff', '#ff7ac6', '#4fe0c8'],
}
const GOLD = { light: '#d48806', dark: '#ffcf70' }

interface Spark {
  x: number
  y: number
  vx: number
  vy: number
  life: number
  max: number
  size: number
  color: string
  drag: number
  gravity: number
  flicker?: boolean
  /** 沿途掉落的火星，每秒多少粒 */
  embers?: number
  /** 熄灭时再炸一小下 */
  pop?: boolean
  /** 拼字：先飞到 tx/ty，停到 hold 秒后散落 */
  tx?: number
  ty?: number
  fx?: number
  fy?: number
  hold?: number
}
interface Rocket { x: number, y: number, vx: number, vy: number, top: number, color: string, kind: Kind, power: number, onBurst?: (x: number, y: number) => void }

export interface RocketOptions { x: number, top: number, kind?: Kind, color?: string, power?: number, onBurst?: (x: number, y: number) => void }
export interface SpellOptions { x?: number, y: number, size: number, hold?: number, colors?: string[], fontFamily?: string }

const MAX_SPARKS = 4200
const G = 420
/** 炸开瞬间的闪光时长，秒 */
const FLASH = 0.32
const rand = (a: number, b: number) => a + Math.random() * (b - a)
const pickOf = <T>(list: readonly T[]) => list[Math.floor(Math.random() * list.length)]!

export function createFireworks(canvas: HTMLCanvasElement, options: { dark: () => boolean }) {
  const screen = canvas.getContext('2d')!
  // 拖尾单独一层，反复淡出；光晕和拼字每帧直接画到屏幕上，不会留下残影
  const trail = document.createElement('canvas')
  const ctx = trail.getContext('2d')!
  const sparks: Spark[] = []
  const rockets: Rocket[] = []
  const flashes: { x: number, y: number, r: number, life: number, color: string }[] = []
  const sprites = new Map<string, HTMLCanvasElement>()
  let width = 0
  let height = 0
  let raf = 0
  let last = 0
  let fadeDebt = 0

  const palette = () => PALETTE[options.dark() ? 'dark' : 'light']
  const gold = () => GOLD[options.dark() ? 'dark' : 'light']
  /** 画面越小，火花越少、炸得越小 */
  const compact = () => Math.min(1, Math.max(0.55, Math.min(width, height * 1.3) / 1000))

  function resize() {
    const dpr = Math.min(window.devicePixelRatio || 1, 2)
    const w = canvas.clientWidth
    const h = canvas.clientHeight
    if (w === width && h === height)
      return
    width = w
    height = h
    canvas.width = trail.width = Math.round(w * dpr)
    canvas.height = trail.height = Math.round(h * dpr)
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
    screen.setTransform(dpr, 0, 0, dpr, 0, 0)
  }

  function glow(color: string) {
    let c = sprites.get(color)
    if (!c) {
      c = document.createElement('canvas')
      c.width = c.height = 64
      const g = c.getContext('2d')!
      const grad = g.createRadialGradient(32, 32, 0, 32, 32, 32)
      grad.addColorStop(0, color)
      grad.addColorStop(0.25, `${color}66`)
      grad.addColorStop(1, `${color}00`)
      g.fillStyle = grad
      g.fillRect(0, 0, 64, 64)
      sprites.set(color, c)
    }
    return c
  }

  function add(s: Spark) {
    if (sparks.length < MAX_SPARKS)
      sparks.push(s)
  }

  /** 球面上均匀取方向再投影，中间密边缘清楚，看起来是个球而不是一圈 */
  function shell(x: number, y: number, n: number, power: number, make: (i: number) => Partial<Spark> & { color: string }) {
    for (let i = 0; i < n; i++) {
      const u = rand(-1, 1)
      const a = rand(0, Math.PI * 2)
      const r = Math.sqrt(1 - u * u)
      const v = power * rand(0.9, 1.04)
      const max = rand(1.2, 1.9)
      add({ x, y, vx: r * Math.cos(a) * v, vy: r * Math.sin(a) * v, life: max, max, size: rand(1.5, 2.4), drag: 1.7, gravity: 60, ...make(i) })
    }
  }

  function burst(x: number, y: number, o: { kind?: Kind, color?: string, power?: number } = {}) {
    const k = compact()
    const kind = o.kind ?? pickOf(['peony', 'peony', 'willow', 'ring', 'crackle', 'palm'] as const)
    const color = o.color ?? pickOf(palette())
    const accent = pickOf(palette())
    const p = 330 * k * (o.power ?? 1)
    const n = (count: number) => Math.round(count * (0.45 + 0.55 * k) * Math.min(1, o.power ?? 1))
    flashes.push({ x, y, r: 190 * k * (o.power ?? 1), life: FLASH, color: kind === 'willow' ? gold() : color })

    if (kind === 'peony') {
      shell(x, y, n(130), p, () => ({ color }))
      shell(x, y, n(46), p * 0.45, () => ({ color: accent, flicker: true }))
    }
    else if (kind === 'willow') {
      shell(x, y, n(84), p * 0.86, () => {
        const max = rand(2.2, 3.2)
        return { color: gold(), life: max, max, drag: 1.35, gravity: 95, embers: 9, size: rand(1.3, 2), flicker: true }
      })
    }
    else if (kind === 'ring') {
      const tilt = rand(-0.6, 0.6)
      const flat = rand(0.28, 0.5)
      const count = n(74)
      for (let i = 0; i < count; i++) {
        const a = (i / count) * Math.PI * 2
        const px = Math.cos(a) * p * 1.12
        const py = Math.sin(a) * p * 1.12 * flat
        add({ x, y, vx: px * Math.cos(tilt) - py * Math.sin(tilt), vy: px * Math.sin(tilt) + py * Math.cos(tilt), life: 1.5, max: 1.5, size: 2.1, color: accent, drag: 1.7, gravity: 50 })
      }
      shell(x, y, n(74), p * 0.58, () => ({ color }))
    }
    else if (kind === 'crackle') {
      shell(x, y, n(88), p * 0.95, () => {
        const max = rand(0.9, 1.5)
        return { color, life: max, max, pop: true }
      })
    }
    else if (kind === 'palm') {
      const count = Math.max(9, n(15))
      for (let i = 0; i < count; i++) {
        const a = (i / count) * Math.PI * 2 + rand(-0.1, 0.1)
        const max = rand(1.8, 2.3)
        const v = p * rand(0.85, 1.1)
        add({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 40 * k, life: max, max, size: 3.2, color, drag: 1.3, gravity: 120, embers: 46 })
      }
    }
    else {
      // 两层 V，偶尔出现一次
      const legs: [number, number, string][] = [[1, 0, '#42b883'], [0.52, 0, options.dark() ? '#8fb3dd' : '#35495e']]
      for (const [scale, , c] of legs) {
        for (let i = 0; i <= 30; i++) {
          const t = i / 30
          for (const side of [-1, 1]) {
            const max = rand(1.5, 1.9)
            add({ x, y, vx: side * (1 - t) * p * scale, vy: (-0.86 + t * 1.72) * p * scale - (1 - scale) * p * 0.86, life: max, max, size: 2.2, color: c, drag: 1.8, gravity: 34 })
          }
        }
      }
    }
    run()
  }

  function rocket(o: RocketOptions) {
    resize()
    const dist = Math.max(60, height - o.top)
    const vy = -Math.sqrt(2 * G * dist)
    const start = o.x + rand(-0.06, 0.06) * width
    rockets.push({ x: start, y: height, vx: (o.x - start) / (-vy / G), vy, top: o.top, color: o.color ?? pickOf(palette()), kind: o.kind ?? (Math.random() < 0.1 ? 'vue' : pickOf(['peony', 'peony', 'willow', 'ring', 'crackle', 'palm'] as const)), power: o.power ?? rand(0.8, 1.1), onBurst: o.onBurst })
    run()
  }

  /** 用火花拼字，中英文都行 */
  function spell(text: string, o: SpellOptions) {
    resize()
    const off = document.createElement('canvas')
    const c = off.getContext('2d', { willReadFrequently: true })!
    const font = `800 ${o.size}px ${o.fontFamily ?? 'system-ui, sans-serif'}`
    c.font = font
    off.width = Math.ceil(c.measureText(text).width)
    off.height = Math.ceil(o.size * 1.15)
    // 改尺寸会重置画布状态
    c.font = font
    c.textBaseline = 'middle'
    c.fillText(text, 0, off.height / 2)
    const data = c.getImageData(0, 0, off.width, off.height).data
    const step = Math.max(3.4, o.size / 30)
    const cx = o.x ?? width / 2
    const list = o.colors ?? palette()
    const hold = o.hold ?? 2.4
    const chars = [...text].length
    for (let y = step / 2; y < off.height; y += step) {
      for (let x = step / 2; x < off.width; x += step) {
        if (data[(Math.floor(y) * off.width + Math.floor(x)) * 4 + 3]! < 128)
          continue
        const max = hold + rand(0.8, 1.5)
        add({ x: cx, y: o.y, fx: cx, fy: o.y, tx: cx + x - off.width / 2, ty: o.y + y - off.height / 2, hold, vx: rand(-34, 34), vy: rand(-46, 8), life: max, max, size: step * 0.68, color: list[Math.floor((x / off.width) * chars) % list.length]!, drag: 1.2, gravity: 130 })
      }
    }
    flashes.push({ x: cx, y: o.y, r: o.size * 1.4, life: FLASH, color: list[0]! })
    run()
  }

  function frame(now: number) {
    if (!rockets.length && !sparks.length && !flashes.length) {
      ctx.clearRect(0, 0, width, height)
      screen.clearRect(0, 0, width, height)
      raf = 0
      return
    }
    const dt = Math.min(0.04, (now - last) / 1000)
    last = now
    const dark = options.dark()

    // 淡出攒够一小段时间再做一次：单次太小会因为取整留下擦不掉的残影
    fadeDebt += dt
    if (fadeDebt > 0.06) {
      ctx.globalCompositeOperation = 'destination-out'
      ctx.globalAlpha = 1 - Math.exp(-(dark ? 6 : 7) * fadeDebt)
      ctx.fillStyle = '#000'
      ctx.fillRect(0, 0, width, height)
      fadeDebt = 0
    }
    ctx.lineCap = 'round'

    const lights: [string, number, number, number, number][] = []
    const dots: Spark[] = []
    ctx.globalCompositeOperation = 'source-over'

    for (let i = rockets.length - 1; i >= 0; i--) {
      const r = rockets[i]!
      const px = r.x
      const py = r.y
      r.vy += G * dt
      r.x += r.vx * dt
      r.y += r.vy * dt
      if (r.vy > -36 || r.y <= r.top) {
        rockets.splice(i, 1)
        burst(r.x, r.y, { kind: r.kind, color: r.color, power: r.power })
        r.onBurst?.(r.x, r.y)
        continue
      }
      ctx.globalAlpha = 0.9
      ctx.strokeStyle = gold()
      ctx.lineWidth = 2.2
      ctx.beginPath()
      ctx.moveTo(px, py)
      ctx.lineTo(r.x, r.y)
      ctx.stroke()
      lights.push([gold(), r.x, r.y, 20, 0.7])
      if (Math.random() < dt * 60)
        add({ x: r.x, y: r.y, vx: rand(-16, 16), vy: rand(10, 60), life: rand(0.25, 0.6), max: 0.6, size: 1.1, color: gold(), drag: 1, gravity: 60 })
    }

    for (let i = sparks.length - 1; i >= 0; i--) {
      const s = sparks[i]!
      s.life -= dt
      if (s.life <= 0) {
        sparks[i] = sparks[sparks.length - 1]!
        sparks.pop()
        if (s.pop) {
          for (let k = 0; k < 4; k++)
            add({ x: s.x, y: s.y, vx: rand(-90, 90), vy: rand(-90, 90), life: rand(0.15, 0.45), max: 0.45, size: 1.3, color: gold(), drag: 3, gravity: 40, flicker: true })
        }
        continue
      }
      const age = s.max - s.life
      if (s.tx !== undefined && age < s.hold!) {
        const p = 1 - (1 - Math.min(1, age / 0.7)) ** 3
        s.x = s.fx! + (s.tx - s.fx!) * p
        s.y = s.fy! + (s.ty! - s.fy!) * p
        dots.push(s)
        continue
      }
      const px = s.x
      const py = s.y
      const drag = Math.exp(-s.drag * dt)
      s.vx *= drag
      s.vy = s.vy * drag + s.gravity * dt
      s.x += s.vx * dt
      s.y += s.vy * dt
      const left = s.life / s.max
      let alpha = Math.min(1, left * 2.4)
      if (s.flicker && left < 0.7)
        alpha *= Math.random() < 0.5 ? 0.25 : 1
      ctx.globalAlpha = alpha
      // 刚炸开时是白热的，很快冷却成自己的颜色
      ctx.strokeStyle = dark && age < 0.09 ? '#fff' : s.color
      ctx.lineWidth = s.size * (0.55 + 0.45 * left)
      ctx.beginPath()
      ctx.moveTo(px, py)
      ctx.lineTo(s.x, s.y)
      ctx.stroke()
      if (s.size > 1.4)
        lights.push([s.color, s.x, s.y, s.size * 5, alpha * 0.42])
      if (s.embers && left > 0.2 && Math.random() < s.embers * dt)
        add({ x: s.x, y: s.y, vx: s.vx * 0.12 + rand(-8, 8), vy: s.vy * 0.12 + rand(-8, 8), life: rand(0.4, 1), max: 1, size: 1.2, color: s.color, drag: 1.4, gravity: 46, flicker: true })
    }

    ctx.globalAlpha = 1

    screen.globalCompositeOperation = 'source-over'
    screen.globalAlpha = 1
    screen.clearRect(0, 0, width, height)
    screen.drawImage(trail, 0, 0, width, height)
    dots.forEach((s, i) => {
      screen.globalAlpha = Math.min(1, (s.max - s.life) * 6) * (0.86 + 0.14 * Math.sin(now / 110 + i * 1.7))
      screen.fillStyle = s.color
      screen.beginPath()
      screen.arc(s.x, s.y, s.size / 2, 0, Math.PI * 2)
      screen.fill()
    })
    // 光晕只在深色下有意义
    if (dark) {
      screen.globalCompositeOperation = 'lighter'
      for (const [color, x, y, radius, alpha] of lights) {
        screen.globalAlpha = alpha
        screen.drawImage(glow(color), x - radius, y - radius, radius * 2, radius * 2)
      }
    }
    for (let i = flashes.length - 1; i >= 0; i--) {
      const f = flashes[i]!
      f.life -= dt
      if (f.life <= 0) {
        flashes.splice(i, 1)
        continue
      }
      if (dark) {
        screen.globalAlpha = 0.75 * (f.life / FLASH) ** 2
        screen.drawImage(glow(f.color), f.x - f.r, f.y - f.r, f.r * 2, f.r * 2)
      }
    }
    raf = requestAnimationFrame(frame)
  }

  function run() {
    if (raf)
      return
    last = performance.now()
    raf = requestAnimationFrame(frame)
  }

  function clear() {
    rockets.length = sparks.length = flashes.length = 0
  }

  resize()
  return {
    resize,
    rocket,
    burst,
    spell,
    clear,
    destroy() {
      clear()
      cancelAnimationFrame(raf)
    },
  }
}

export type Fireworks = ReturnType<typeof createFireworks>
