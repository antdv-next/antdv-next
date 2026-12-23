<script setup lang="ts">
/**
 * 弹幕：在固定高度的带子里分道飘过。
 * 限高 = 车道数 × 车道高，单条永远一行；限长在 mark.ts 里按显示宽度截断。
 */
import type { Mark } from '@/components/festival/mark'
import { nextTick, onBeforeUnmount, onMounted, reactive, watch } from 'vue'

const props = defineProps<{ marks: Mark[], lanes: number, top: number, width: number }>()

const LANE = 32
const GAP = [70, 240] as const

interface Flying { key: number, mark: Mark, lane: number, seedAt: number }
const flying = reactive<Flying[]>([])
const anims = new Map<number, Animation>()
const failed = reactive(new Set<string>())
/** 每条车道的下次可发车时间；同一车道速度固定，所以后车永远追不上前车 */
let laneFree: number[] = []
let cursor = 0
let uid = 0
let timer = 0
let pausedAt = 0

const speed = (lane: number) => [58, 72, 50, 64][lane % 4]! * (props.width < 700 ? 0.72 : 1)

function nextMark() {
  for (let i = 0; i < props.marks.length; i++) {
    const mark = props.marks[cursor++ % props.marks.length]!
    // 同一条不会同时出现两次
    if (!flying.some(f => f.mark.id === mark.id))
      return mark
  }
}

/** seedAt：开场时直接出现在途中的位置（0~1），避免刚打开时一片空 */
async function launch(lane: number, seedAt = 0) {
  const mark = nextMark()
  if (!mark)
    return
  const item = { key: ++uid, mark, lane, seedAt }
  laneFree[lane] = Number.POSITIVE_INFINITY
  flying.push(item)
  await nextTick()
  const el = document.getElementById(`xmas-dm-${item.key}`)
  if (!el)
    return
  const w = el.offsetWidth
  const v = speed(lane)
  const total = ((props.width + w) / v) * 1000
  const anim = el.animate([{ transform: `translateX(${props.width}px)` }, { transform: `translateX(${-w}px)` }], { duration: total, fill: 'both' })
  anim.currentTime = total * seedAt
  if (pausedAt)
    anim.pause()
  anims.set(item.key, anim)
  anim.onfinish = () => {
    anims.delete(item.key)
    const i = flying.findIndex(f => f.key === item.key)
    if (i >= 0)
      flying.splice(i, 1)
  }
  const gap = GAP[0] + Math.random() * (GAP[1] - GAP[0])
  laneFree[lane] = performance.now() + Math.max(0, ((w + gap) / v) * 1000 - total * seedAt)
}

function tick() {
  if (pausedAt || document.hidden)
    return
  const now = performance.now()
  for (let lane = 0; lane < props.lanes; lane++) {
    if (now >= (laneFree[lane] ?? 0))
      launch(lane)
  }
}

function clear() {
  anims.forEach(a => a.cancel())
  anims.clear()
  flying.splice(0)
  laneFree = []
}

function start() {
  clear()
  cursor = 0
  if (!props.width)
    return
  for (let lane = 0; lane < props.lanes; lane++)
    launch(lane, 0.18 + ((lane * 0.37) % 0.6))
}

// 鼠标停在任意一条上，全部暂停，方便看清和点击
function pause() {
  if (pausedAt)
    return
  pausedAt = performance.now()
  anims.forEach(a => a.pause())
}
function resume() {
  if (!pausedAt)
    return
  const d = performance.now() - pausedAt
  pausedAt = 0
  laneFree = laneFree.map(t => t + d)
  anims.forEach(a => a.play())
}

watch(() => [props.lanes, props.width], start)
watch(() => props.marks, (now, old) => {
  // 自己刚写的一条：马上从右边飞进来，不用等轮到
  if (now[0]?.pending && now[0].id !== old[0]?.id) {
    cursor = 0
    laneFree[0] = 0
  }
  else if (!now[0]?.pending) {
    start()
  }
})
onMounted(() => {
  start()
  timer = window.setInterval(tick, 250)
})
onBeforeUnmount(() => {
  clearInterval(timer)
  clear()
})
</script>

<template>
  <div class="danmaku" aria-hidden="true" :style="{ top: `${top}px`, height: `${lanes * LANE}px` }">
    <component
      :is="f.mark.url ? 'a' : 'span'"
      v-for="f in flying"
      :id="`xmas-dm-${f.key}`"
      :key="f.key"
      class="dm"
      :class="{ 'is-mine': f.mark.pending }"
      :style="{ top: `${f.lane * LANE + 3}px` }"
      :href="f.mark.url"
      target="_blank"
      rel="noreferrer"
      tabindex="-1"
      @mouseenter="pause"
      @mouseleave="resume"
    >
      <img v-if="f.mark.avatar && !failed.has(f.mark.login)" :src="`${f.mark.avatar}&s=40`" alt="" draggable="false" @error="failed.add(f.mark.login)">
      <b>{{ f.mark.emoji }}</b>
      <span>{{ f.mark.text }}</span>
    </component>
  </div>
</template>

<style scoped lang="less">
.danmaku {
  position: absolute;
  inset-inline: 0;
  z-index: 1;
  overflow: hidden;
  direction: ltr;
  pointer-events: none;
  mask-image: linear-gradient(
    90deg,
    transparent var(--fade, 24px),
    #000 calc(var(--fade, 24px) + 70px),
    #000 calc(100% - 50px),
    transparent
  );
}

.dm {
  position: absolute;
  left: 0;
  box-sizing: border-box;
  display: inline-flex;
  gap: 6px;
  align-items: center;
  height: 26px;
  padding-inline: 4px 11px;
  overflow: hidden;
  font-size: 13px;
  line-height: 26px;
  color: var(--ink);
  white-space: nowrap;
  text-decoration: none;
  pointer-events: auto;
  background: var(--dm);
  border-radius: 13px;
  will-change: transform;

  img {
    width: 20px;
    height: 20px;
    border-radius: 50%;
  }

  b {
    font-size: 14px;
    font-weight: 400;
  }

  &:not(:has(img)) {
    padding-inline-start: 9px;
  }

  &:hover {
    background: var(--dm-hover);
  }

  &.is-mine {
    color: #3b2a14;
    background: #ffe9b8;
  }
}
</style>
