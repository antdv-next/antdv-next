<script setup lang="ts">
/**
 * 元旦彩蛋：把旧一年的破事放成烟花。
 *
 *   idle  夜空里偶尔升起别人的愿望；点天空可以自己放
 *   play  30 秒，烦心事从城里抛上来，点中就炸，会引爆旁边的；金色的里面是愿望
 *   end   拼出新年份，然后是一段话和接到的愿望
 *
 * 只有「点」这一种操作，手机和电脑一样；键盘用空格。
 */
import type { Fireworks } from '@/components/festival/fireworks-engine'
import type { Mark } from '@/components/festival/mark'
import { ArrowLeftOutlined } from '@antdv-next/icons'
import { App, theme } from 'antdv-next'
import { computed, onBeforeUnmount, onMounted, reactive, ref, shallowRef, useTemplateRef } from 'vue'
import { useRouter } from 'vue-router'
import stats from '@/assets/festival-stats.json'
import { discussionUrl, fetchMarks, RateLimitError } from '@/components/festival/discussion'
import { createFireworks } from '@/components/festival/fireworks-engine'
import { displayWidth, MAX_WIDTH, truncate } from '@/components/festival/mark'
import { localeStore } from '@/composables/local-store'
import { currentHour, getNewYear } from '@/composables/season'
import { FESTIVAL_DISCUSSIONS } from '@/config/festival'
import { BLESSINGS, fill, TEXT, TROUBLES } from './lines'
import Skyline from './skyline.vue'

/** 0 表示还没有讨论帖：不出现写愿望的入口，金色烟花里装祝福语 */
const discussion = FESTIVAL_DISCUSSIONS.newYear
const ROUND = 30
const router = useRouter()
const { message } = App.useApp()
const lang = computed(() => localeStore.value.startsWith('zh') ? 'cn' as const : 'en' as const)
const year = computed(() => getNewYear(currentHour.value))
const old = computed(() => year.value - 1)
const commits = computed(() => {
  const all = stats.weeklyCommits as Record<string, number[]>
  const key = Math.min(old.value, Math.max(...Object.keys(all).map(Number)))
  return (all[key] ?? []).reduce((a, b) => a + b, 0)
})
function t(key: keyof typeof TEXT.cn, vars: Record<string, string | number> = {}) {
  return fill(TEXT[lang.value][key], { year: year.value, old: old.value, ...vars })
}
const reducedMotion = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches ?? false
const pageTheme = { algorithm: theme.darkAlgorithm, token: { colorPrimary: '#ffc861', colorBgElevated: '#1a2740' }, components: { Button: { primaryColor: '#241700', primaryShadow: 'none' } } }

const stage = useTemplateRef<HTMLElement>('stage')
const canvas = useTemplateRef<HTMLCanvasElement>('canvas')
const layer = useTemplateRef<HTMLElement>('layer')
let fw: Fireworks | undefined
const timers = new Set<number>()
function later(fn: () => void, ms: number) {
  const id = window.setTimeout(() => {
    timers.delete(id)
    fn()
  }, ms)
  timers.add(id)
}

// ---------------- 愿望 ----------------

const mine = shallowRef<Mark | null>(null)
const remote = shallowRef<Mark[]>([])
/** 大家写的，在「大家的愿望」里列出来 */
const wishes = computed(() => [...(mine.value ? [mine.value] : []), ...remote.value])
/** 金色烟花里装的：愿望太少时用祝福语补上，不会总是那几条 */
const golden = computed<Mark[]>(() => wishes.value.length >= 12
  ? wishes.value
  : [...wishes.value, ...BLESSINGS[lang.value].map((text, i) => ({ id: `blessing-${i}`, login: '', emoji: '', text }))])
let wishCursor = Math.floor(Math.random() * 12)
const nextWish = () => golden.value[wishCursor++ % golden.value.length]!
const author = (w: Mark) => w.pending ? t('mine') : w.login
/** 读取失败的提示；空字符串表示没有失败 */
const failed = ref<'' | 'loadLimit' | 'loadFail'>('')
if (discussion) {
  fetchMarks(discussion).then(list => remote.value = shuffle(list)).catch((e) => {
    failed.value = e instanceof RateLimitError ? 'loadLimit' : 'loadFail'
    message.warning(t(failed.value))
  })
}

const formOpen = ref(false)
const listOpen = ref(false)
const draft = ref('')
async function submitWish() {
  const text = truncate(draft.value.trim())
  if (!text)
    return
  mine.value = { id: `mine-${Date.now()}`, login: '', emoji: '', text, pending: true }
  // 先复制再开新标签页：两者都要在点击的当下发起，等复制完再开会被拦截
  const copied = navigator.clipboard?.writeText(text).then(() => true, () => false) ?? false
  window.open(discussionUrl(discussion), '_blank', 'noopener')
  draft.value = ''
  formOpen.value = false
  // 自己的愿望马上升空
  later(() => launchWish(mine.value!, stage.value!.clientWidth / 2, stage.value!.clientHeight * 0.2), 400)
  if (await copied)
    message.success(t('formDone'))
  else
    message.warning(`${t('formFail')}：${text}`, 8)
}

// ---------------- 天上的字 ----------------

interface Floating { id: number, x: number, y: number, text: string, by?: string, chain?: number, gold: boolean }
const floats = ref<Floating[]>([])
let uid = 0
function float(f: Omit<Floating, 'id'>, ms: number) {
  const id = ++uid
  const w = stage.value!.clientWidth
  // 文字居中于爆点，靠边时往里收
  const half = Math.min(w / 2 - 12, (displayWidth(f.text) * (f.gold ? 8.6 : 7.4)) / 2 + 10)
  floats.value.push({ ...f, id, x: Math.min(Math.max(f.x, half + 8), w - half - 8) })
  later(() => floats.value = floats.value.filter(v => v.id !== id), ms)
}
function launchWish(w: Mark, x: number, top: number) {
  fw?.rocket({ x, top, power: 0.85, onBurst: (bx, by) => float({ x: bx, y: by, text: w.text, by: author(w), gold: true }, 3800) })
}

// ---------------- 游戏 ----------------

const phase = ref<'idle' | 'play' | 'end'>('idle')
const showEnd = ref(false)
const left = ref(ROUND)
const score = reactive({ n: 0, chain: 0 })
const caught = shallowRef<Mark[]>([])

interface Item { id: number, x: number, y: number, vx: number, vy: number, g: number, tilt: number, text: string, reply: string, wish?: Mark, w: number, h: number, gone?: boolean }
const items = shallowRef<Item[]>([])
let raf = 0
let last = 0
let spawnIn = 0
let spawned = 0
let deck: [string, string][] = []

const rand = (a: number, b: number) => a + Math.random() * (b - a)
function shuffle<T>(list: T[]) {
  const a = [...list]
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j]!, a[i]!]
  }
  return a
}

function spawn(near?: Item) {
  const W = stage.value!.clientWidth
  const H = stage.value!.clientHeight
  if (!deck.length)
    deck = shuffle(TROUBLES[lang.value])
  const wish = ++spawned % 8 === 0 ? nextWish() : undefined
  const [text, reply] = wish ? [t(discussion ? 'wish' : 'wishPlain'), ''] : deck.pop()!
  const progress = 1 - left.value / ROUND
  // 抛物线：先定飞多高、飞多久，再反推初速度
  const peak = near ? near.vy ** 2 / (2 * near.g) * rand(0.88, 1.04) : H * rand(0.5, 0.84)
  const time = near ? -2 * near.vy / near.g : rand(3, 3.7) - progress * 0.7
  const g = (8 * peak) / time ** 2
  const w = displayWidth(text) * 7.6 + 34
  const margin = w / 2 + 10
  let x = rand(margin, W - margin)
  if (near) {
    // 同伴升在旁边：引爆一个，另一个跟着炸
    const gap = (near.w + w) / 2 + rand(4, 40)
    const side = near.x + gap < W - margin ? 1 : -1
    x = Math.min(Math.max(near.x + gap * side, margin), W - margin)
  }
  const drift = (W / 2 - x) * rand(-0.02, 0.1)
  const item: Item = { id: ++uid, x, y: H + 20, vx: drift, vy: -(4 * peak) / time, g, tilt: rand(-7, 7), text, reply, wish, w, h: 38 }
  if (near)
    item.vx = near.vx
  items.value = [...items.value, item]
  return item
}

function pop(item: Item, chain: number) {
  if (item.gone)
    return
  item.gone = true
  items.value = items.value.filter(i => i !== item)
  score.chain = Math.max(score.chain, chain)
  navigator.vibrate?.(8)
  if (item.wish) {
    if (!caught.value.includes(item.wish))
      caught.value = [...caught.value, item.wish]
    fw?.burst(item.x, item.y, { kind: 'willow', power: 0.95 })
    float({ x: item.x, y: item.y, text: item.wish.text, by: author(item.wish), gold: true }, 3000)
  }
  else {
    score.n++
    // 连得越多炸得越大
    fw?.burst(item.x, item.y, { power: Math.min(1.25, 0.72 + chain * 0.14) })
    float({ x: item.x, y: item.y, text: item.reply, chain: chain > 1 ? chain : undefined, gold: false }, 1300)
  }
  // 引爆附近的
  const reach = Math.min(190, Math.max(120, stage.value!.clientWidth * 0.14))
  items.value
    .filter(o => !o.gone && Math.hypot(Math.max(0, Math.abs(o.x - item.x) - o.w / 2), o.y - item.y) < reach && o.y < stage.value!.clientHeight * 0.9)
    .forEach((o, i) => later(() => pop(o, chain + 1), 130 + i * 70))
}

function loop(now: number) {
  const dt = Math.min(0.05, (now - last) / 1000)
  last = now
  const H = stage.value!.clientHeight
  left.value = Math.max(0, left.value - dt)
  spawnIn -= dt
  // 最后 2 秒不再上新，免得刚升起就结束
  if (spawnIn <= 0 && left.value > 2) {
    const lead = spawn()
    // 越往后越容易成群
    const more = 1 - left.value / ROUND
    if (Math.random() < 0.4 + more * 0.3) {
      const second = spawn(lead)
      if (Math.random() < more * 0.6)
        spawn(second)
    }
    spawnIn = 1.15 - more * 0.45
  }
  let fell = false
  for (const i of items.value) {
    i.vy += i.g * dt
    i.x += i.vx * dt
    i.y += i.vy * dt
    if (i.y > H + 50 && i.vy > 0)
      fell = i.gone = true
    const el = layer.value?.querySelector<HTMLElement>(`[data-id="${i.id}"]`)
    if (el)
      el.style.transform = `translate(${i.x}px, ${i.y}px) translate(-50%, -50%) rotate(${i.tilt * (i.vy / 600)}deg)`
  }
  if (fell)
    items.value = items.value.filter(i => !i.gone)
  if (left.value <= 0) {
    finish()
    return
  }
  raf = requestAnimationFrame(loop)
}

function start() {
  timers.forEach(clearTimeout)
  timers.clear()
  floats.value = []
  items.value = []
  caught.value = []
  fw?.clear()
  Object.assign(score, { n: 0, chain: 0 })
  spawned = 0
  spawnIn = 0.2
  deck = []
  left.value = ROUND
  showEnd.value = false
  phase.value = 'play'
  last = performance.now()
  cancelAnimationFrame(raf)
  raf = requestAnimationFrame(loop)
}

function finish() {
  cancelAnimationFrame(raf)
  phase.value = 'end'
  // 还在天上的一起放掉
  items.value.forEach((i, k) => later(() => pop(i, 1), k * 120))
  later(finale, 900)
}

function finale() {
  const W = stage.value!.clientWidth
  const H = stage.value!.clientHeight
  if (reducedMotion) {
    showEnd.value = true
    return
  }
  fw?.spell(`${year.value}`, { y: H * 0.34, size: Math.min(280, W / 2.7), hold: 2.2, fontFamily: getComputedStyle(stage.value!).fontFamily })
  for (let i = 0; i < 8; i++)
    later(() => fw?.rocket({ x: W * (i % 2 ? rand(0.84, 0.96) : rand(0.04, 0.16)), top: H * rand(0.1, 0.4) }), 200 + i * 240)
  later(() => {
    showEnd.value = true
    scheduleIdle(3500)
  }, 3300)
}

function onDown(e: PointerEvent) {
  // 按钮、弹窗、城市各管各的
  if ((e.target as HTMLElement).closest('button, a, input, .panel, .skyline'))
    return
  const box = stage.value!.getBoundingClientRect()
  const x = e.clientX - box.left
  const y = e.clientY - box.top
  if (phase.value !== 'play') {
    fw?.rocket({ x, top: Math.min(y, box.height * 0.6) })
    return
  }
  // 手指比鼠标粗，命中范围给宽一点，取最近的一个
  const pad = e.pointerType === 'mouse' ? 8 : 22
  let best: Item | undefined
  let bestD = Infinity
  for (const i of items.value) {
    const d = Math.hypot(Math.max(0, Math.abs(i.x - x) - i.w / 2), Math.max(0, Math.abs(i.y - y) - i.h / 2))
    if (d <= pad && d < bestD) {
      best = i
      bestD = d
    }
  }
  if (best)
    pop(best, 1)
}

function onKey(e: KeyboardEvent) {
  if (e.code !== 'Space' || phase.value !== 'play')
    return
  e.preventDefault()
  // 键盘：引爆最高的那个
  const top = [...items.value].sort((a, b) => a.y - b.y)[0]
  if (top && !e.repeat)
    pop(top, 1)
}

// ---------------- 闲时 ----------------

let idleTimer = 0
function scheduleIdle(ms: number) {
  clearTimeout(idleTimer)
  if (reducedMotion)
    return
  idleTimer = window.setTimeout(() => {
    if (phase.value !== 'play' && !document.hidden && !formOpen.value && !listOpen.value) {
      const W = stage.value!.clientWidth
      const H = stage.value!.clientHeight
      const side = Math.random() < 0.5
      // 宽屏放在文字两侧，手机放在文字上方
      if (W >= 1000)
        launchWish(nextWish(), W * (side ? rand(0.1, 0.24) : rand(0.76, 0.9)), H * rand(0.14, 0.46))
      else if (!showEnd.value)
        launchWish(nextWish(), W * rand(0.3, 0.7), H * rand(0.12, 0.2))
      else
        fw?.rocket({ x: W * rand(0.15, 0.85), top: H * rand(0.08, 0.16), power: 0.7 })
    }
    scheduleIdle(rand(3200, 5200))
  }, ms)
}

const ro = new ResizeObserver(() => fw?.resize())
onMounted(() => {
  fw = createFireworks(canvas.value!, { dark: () => true })
  ro.observe(stage.value!)
  window.addEventListener('keydown', onKey)
  scheduleIdle(700)
})
onBeforeUnmount(() => {
  cancelAnimationFrame(raf)
  clearTimeout(idleTimer)
  timers.forEach(clearTimeout)
  ro.disconnect()
  window.removeEventListener('keydown', onKey)
  fw?.destroy()
})

const titleLines = computed(() => t('title').split('，'))
const goBack = () => router.push('/')
</script>

<template>
  <a-config-provider :theme="pageTheme">
    <div ref="stage" class="ny" :class="`is-${phase}`" @pointerdown="onDown">
      <canvas ref="canvas" class="sky" aria-hidden="true" />

      <div ref="layer" class="items" aria-hidden="true">
        <span v-for="i in items" :key="i.id" :data-id="i.id" class="item" :class="{ 'is-wish': i.wish }">{{ i.text }}</span>
      </div>
      <Skyline :year="old" :label="(w, n) => t('week', { w, n })" />

      <div class="floats" aria-hidden="true">
        <span v-for="f in floats" :key="f.id" class="float" :class="{ 'is-gold': f.gold }" :style="{ left: `${f.x}px`, top: `${f.y}px` }">
          {{ f.text }}<b v-if="f.chain">×{{ f.chain }}</b><small v-if="f.by">{{ f.by }}</small>
        </span>
      </div>

      <header class="bar">
        <a-button type="text" @click="goBack">
          <template #icon>
            <ArrowLeftOutlined />
          </template>
          {{ t('back') }}
        </a-button>
        <div v-if="phase === 'play'" class="hud" role="timer">
          <b>{{ Math.ceil(left) }}</b>
          <i><i :style="{ transform: `scaleX(${left / ROUND})` }" /></i>
          <b>{{ score.n }}</b>
        </div>
        <a-button v-else-if="discussion" type="text" @click="listOpen = true">
          {{ t('all') }}
        </a-button>
      </header>

      <Transition name="fade">
        <section v-if="phase === 'idle'" class="intro">
          <h1>
            <template v-if="titleLines.length === 2">
              <span v-for="line in titleLines" :key="line">{{ line }}</span>
            </template>
            <template v-else>
              {{ t('title') }}
            </template>
          </h1>
          <p>{{ t(discussion ? 'desc' : 'descPlain') }}</p>
          <div class="actions">
            <a-button type="primary" size="large" @click="start">
              {{ t('start') }}
            </a-button>
            <a-button v-if="discussion" size="large" @click="formOpen = true">
              {{ t('write') }}
            </a-button>
          </div>
        </section>
      </Transition>

      <p v-if="phase === 'play' && score.n === 0 && left < ROUND - 0.6" class="hint">
        {{ t('hint') }}
      </p>

      <Transition name="fade">
        <section v-if="phase === 'end' && showEnd" class="panel" aria-live="polite">
          <h2>{{ score.n ? t('done', { n: score.n }) : t('done0') }}</h2>
          <p v-if="score.chain > 1" class="chain">
            {{ t('chain', { n: score.chain }) }}
          </p>
          <p>{{ t('thanks') }}</p>
          <p>{{ t('bless') }}</p>
          <template v-if="caught.length">
            <h3>{{ t(discussion ? 'caught' : 'caughtPlain') }}</h3>
            <ul>
              <li v-for="w in caught.slice(0, 6)" :key="w.id">
                {{ w.text }}<small>{{ author(w) }}</small>
              </li>
            </ul>
          </template>
          <div class="actions">
            <a-button v-if="discussion" type="primary" size="large" @click="formOpen = true">
              {{ t('write') }}
            </a-button>
            <a-button :type="discussion ? 'default' : 'primary'" size="large" @click="start">
              {{ t('again') }}
            </a-button>
          </div>
        </section>
      </Transition>

      <p v-if="phase === 'idle'" class="city">
        {{ t('city', { n: commits }) }}
      </p>

      <a-modal v-model:open="formOpen" :title="t('formTitle')" :ok-text="t('formOk')" :ok-button-props="{ disabled: !draft.trim() }" :width="440" destroy-on-hidden @ok="submitWish">
        <p>{{ t('formDesc') }}</p>
        <a-input v-model:value="draft" size="large" :placeholder="t('formPh')" :count="{ show: true, max: MAX_WIDTH, strategy: displayWidth, exceedFormatter: (v: string, { max }: { max: number }) => truncate(v, max, '') }" @press-enter="submitWish" />
      </a-modal>
      <a-drawer v-model:open="listOpen" :title="t('all')" :size="380">
        <p v-if="!wishes.length">
          {{ t(failed || 'none') }}
        </p>
        <ul v-else class="wish-list">
          <li v-for="w in wishes" :key="w.id">
            <a-avatar :size="28" :src="w.avatar">
              {{ author(w).slice(0, 1) }}
            </a-avatar>
            <component :is="w.url ? 'a' : 'span'" :href="w.url" target="_blank" rel="noreferrer">
              {{ w.text }}
            </component>
            <small>{{ author(w) }}</small>
          </li>
        </ul>
        <template #footer>
          <a-button type="primary" block @click="listOpen = false; formOpen = true">
            {{ t('write') }}
          </a-button>
        </template>
      </a-drawer>
    </div>
  </a-config-provider>
</template>

<style scoped lang="less">
.ny {
  position: fixed;
  inset: 0;
  z-index: 1;
  overflow: hidden;
  color: #eef3fb;
  user-select: none;
  background: linear-gradient(#0a1222 0%, #0f1c33 58%, #27395a 100%);
  -webkit-tap-highlight-color: transparent;

  &.is-play {
    touch-action: none;
    cursor: crosshair;

    :deep(.skyline) {
      pointer-events: none;
    }
  }
}

.sky,
.items,
.floats {
  position: absolute;
  inset: 0;
  width: 100%;
  height: 100%;
  pointer-events: none;
}

.item {
  position: absolute;
  top: 0;
  left: 0;
  padding: 0 16px;
  font-size: 15px;
  line-height: 38px;
  color: #e4ecf9;
  white-space: nowrap;
  background: #2a3c5e;
  border: 1px solid #4c648f;
  border-radius: 6px;
  transform: translateY(200vh);
  will-change: transform;

  // 引线
  &::after {
    position: absolute;
    top: 100%;
    left: 50%;
    width: 2px;
    height: 22px;
    content: '';
    background: linear-gradient(#ffcf70, transparent);
  }

  &.is-wish {
    font-weight: 600;
    color: #2b1c00;
    background: #ffcf70;
    border-color: #ffe7b3;
  }
}

.float {
  position: absolute;
  font-size: 15px;
  white-space: nowrap;
  text-shadow:
    0 0 6px #0a1222,
    0 0 12px #0a1222;
  transform: translate(-50%, -50%);
  animation: rise 1.3s ease-out both;

  b {
    margin-inline-start: 6px;
    font-size: 20px;
    color: #ffcf70;
  }

  small {
    display: block;
    margin-top: 2px;
    font-size: 12px;
    font-weight: 400;
    color: #a9bad6;
    text-align: center;
  }

  &.is-gold {
    font-size: 17px;
    font-weight: 600;
    color: #ffe2a6;
    animation: linger 3.6s 0.2s ease-out both;
  }
}
.is-play .float.is-gold {
  animation-duration: 2.8s;
}

.bar {
  position: absolute;
  inset: 0 0 auto;
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: calc(12px + env(safe-area-inset-top)) 16px 0;
}

.hud {
  display: flex;
  gap: 12px;
  align-items: center;
  font-variant-numeric: tabular-nums;

  b {
    min-width: 28px;
    font-size: 22px;
    line-height: 1;
    text-align: center;
  }

  b:last-child {
    color: #ffcf70;
  }

  > i {
    width: min(220px, 34vw);
    height: 4px;
    overflow: hidden;
    background: #ffffff2b;
    border-radius: 2px;

    > i {
      display: block;
      height: 100%;
      background: #ffcf70;
      transform-origin: left;
    }
  }
}

.intro {
  position: absolute;
  top: 26%;
  left: 50%;
  width: min(640px, calc(100% - 40px));
  text-align: center;
  transform: translateX(-50%);

  h1 {
    margin: 0 0 16px;
    font-size: clamp(30px, 5.2vw, 56px);
    font-weight: 800;
    line-height: 1.2;
    letter-spacing: -0.01em;
    text-wrap: balance;

    span {
      display: block;
    }
  }

  p {
    max-width: 30em;
    margin: 0 auto 24px;
    font-size: 16px;
    line-height: 1.7;
    color: #b9c8e0;
    text-wrap: balance;
  }
}

.actions {
  display: flex;
  flex-wrap: wrap;
  gap: 12px;
  justify-content: center;
}

.hint {
  position: absolute;
  top: 40%;
  left: 0;
  width: 100%;
  margin: 0;
  font-size: 16px;
  color: #b9c8e0;
  text-align: center;
  pointer-events: none;
}

.panel {
  position: absolute;
  top: 50%;
  left: 50%;
  box-sizing: border-box;
  width: min(520px, calc(100% - 32px));
  max-height: calc(100% - 120px);
  padding: 28px;
  overflow: auto;
  user-select: text;
  background: #131f38f2;
  border: 1px solid #344a72;
  border-radius: 10px;
  transform: translate(-50%, -50%);

  h2 {
    margin: 0 0 4px;
    font-size: 26px;
    line-height: 1.3;
    text-wrap: balance;
  }

  h3 {
    margin: 20px 0 6px;
    font-size: 14px;
    font-weight: 600;
    color: #ffcf70;
  }

  p {
    margin: 12px 0 0;
    font-size: 15px;
    line-height: 1.75;
    color: #cdd9ec;
    text-wrap: pretty;

    &.chain {
      margin-top: 0;
      color: #a9bad6;
    }
  }

  ul {
    padding: 0;
    margin: 0;
    list-style: none;
  }

  li {
    display: flex;
    gap: 12px;
    justify-content: space-between;
    padding: 7px 0;
    border-bottom: 1px solid #ffffff14;
  }

  small {
    flex: none;
    color: #8fa3c4;
  }

  .actions {
    justify-content: flex-start;
    margin-top: 24px;
  }
}

.city {
  position: absolute;
  bottom: calc(33% + 8px);
  left: 50%;
  width: calc(100% - 40px);
  margin: 0;
  font-size: 13px;
  color: #93a6c6;
  text-align: center;
  pointer-events: none;
  transform: translateX(-50%);
  text-wrap: balance;
}

.wish-list {
  padding: 0;
  margin: 0;
  list-style: none;

  li {
    display: grid;
    grid-template-columns: 28px 1fr auto;
    gap: 10px;
    align-items: center;
    padding: 10px 0;
    border-bottom: 1px solid #ffffff14;
  }

  a,
  span {
    color: inherit;
  }

  small {
    color: #8fa3c4;
  }
}

.fade-enter-active,
.fade-leave-active {
  transition: opacity 0.35s;
}
.fade-enter-from,
.fade-leave-to {
  opacity: 0;
}

@keyframes rise {
  0% {
    opacity: 0;
    transform: translate(-50%, -20%);
  }
  15%,
  60% {
    opacity: 1;
  }
  100% {
    opacity: 0;
    transform: translate(-50%, -130%);
  }
}
@keyframes linger {
  0% {
    opacity: 0;
  }
  12%,
  80% {
    opacity: 1;
  }
  100% {
    opacity: 0;
    transform: translate(-50%, -20%);
  }
}

@media (max-width: 640px) {
  .intro {
    top: 29%;

    p {
      margin-bottom: 18px;
      font-size: 15px;
    }
  }

  .panel {
    padding: 20px;

    h2 {
      font-size: 22px;
    }
  }

  .item {
    padding: 0 13px;
    font-size: 14px;
  }
}
</style>
