<script setup lang="ts">
/**
 * 用提交记录盖的城市：一周一栋楼，一次提交一扇亮着的窗。
 * 手机上两周并成一栋。数据来自 scripts/generate-festival-stats.ts，每年自动换一座城。
 */
import { useResizeObserver } from '@vueuse/core'
import { computed, ref, useTemplateRef, watch } from 'vue'
import stats from '@/assets/festival-stats.json'

const props = defineProps<{ year: number, label: (week: string, n: number) => string }>()

const data = stats.weeklyCommits as Record<string, number[]>
const LATEST = Math.max(...Object.keys(data).map(Number))
const canvas = useTemplateRef<HTMLCanvasElement>('canvas')
const tip = ref<{ x: number, y: number, text: string } | null>(null)
interface Building { x: number, w: number, h: number, n: number, week: string }
let buildings: Building[] = []
const weeks = computed(() => data[Math.min(props.year, LATEST)] ?? [])

/** 固定的伪随机，刷新后城市长得一样 */
function noise(i: number) {
  const v = Math.sin(i * 127.1 + props.year * 311.7) * 43758.5453
  return v - Math.floor(v)
}

function draw() {
  const el = canvas.value
  if (!el || !el.clientWidth)
    return
  const dpr = Math.min(window.devicePixelRatio || 1, 2)
  const W = el.clientWidth
  const H = el.clientHeight
  el.width = W * dpr
  el.height = H * dpr
  const ctx = el.getContext('2d')!
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0)

  const span = W < 700 ? 2 : 1
  const groups: { n: number, week: string }[] = []
  for (let i = 0; i < weeks.value.length; i += span) {
    const slice = weeks.value.slice(i, i + span)
    groups.push({ n: slice.reduce((a, b) => a + b, 0), week: slice.length > 1 ? `${i + 1}–${i + slice.length}` : `${i + 1}` })
  }
  const slot = W / groups.length
  const cols = span === 2 ? 4 : 5
  const pitch = (slot * 0.8) / cols
  const max = Math.max(...groups.map(g => g.n), 1)
  // 最高的楼正好放得下，其它按同样的窗距来，所以楼高就是提交数
  const rowH = Math.min(pitch * 1.3, (H - 30) / Math.ceil(max / cols))
  let id = 0

  // 远处的剪影，只为了有纵深
  ctx.fillStyle = '#111d33'
  for (let i = 0; i < groups.length; i += 1) {
    const h = 34 + noise(i + 500) * H * 0.3
    ctx.fillRect(i * slot - slot * 0.4, H - h, slot * 1.1, h)
  }
  buildings = groups.map((g, i) => {
    const w = slot * 0.88
    const x = i * slot + (slot - w) / 2
    const rows = Math.ceil(g.n / cols)
    const h = Math.max(9 + noise(i) * 8, rows * rowH + 9)
    ctx.fillStyle = i % 2 ? '#1a2944' : '#1e2f4e'
    ctx.fillRect(x, H - h, w, h)
    if (g.n > max * 0.55) {
      ctx.fillRect(x + w / 2 - 0.75, H - h - 14, 1.5, 14)
      ctx.fillStyle = '#ff7875'
      ctx.fillRect(x + w / 2 - 1.25, H - h - 16, 2.5, 2.5)
    }
    const inner = (w - pitch * cols) / 2
    for (let k = 0; k < g.n; k++) {
      const row = Math.floor(k / cols)
      ctx.globalAlpha = 0.55 + noise(++id) * 0.45
      ctx.fillStyle = noise(id + 9000) < 0.12 ? '#bfe3ff' : '#ffd08a'
      ctx.fillRect(x + inner + (k % cols) * pitch + pitch * 0.18, H - (row + 1) * rowH, pitch * 0.64, rowH * 0.62)
    }
    ctx.globalAlpha = 1
    return { x: i * slot, w: slot, h, n: g.n, week: g.week }
  })
}
useResizeObserver(canvas, draw)
watch(weeks, draw)

function onMove(e: PointerEvent) {
  const box = canvas.value!.getBoundingClientRect()
  const x = e.clientX - box.left
  const b = buildings.find(v => x >= v.x && x < v.x + v.w)
  // 只有指着楼身才提示，指着楼顶上方的天空不算
  tip.value = b && box.bottom - e.clientY <= b.h + 10
    ? { x: Math.min(Math.max(b.x + b.w / 2, 80), box.width - 80), y: b.h + 12, text: props.label(b.week, b.n) }
    : null
}
</script>

<template>
  <div class="skyline">
    <canvas ref="canvas" aria-hidden="true" @pointermove="onMove" @pointerdown="onMove" @pointerleave="tip = null" />
    <span v-if="tip" class="skyline-tip" :style="{ left: `${tip.x}px`, bottom: `${tip.y}px` }">{{ tip.text }}</span>
  </div>
</template>

<style scoped>
.skyline {
  position: absolute;
  inset: auto 0 0;
  height: 32%;
}

.skyline canvas {
  display: block;
  width: 100%;
  height: 100%;
}

.skyline-tip {
  position: absolute;
  padding: 3px 9px;
  font-size: 12px;
  color: #0c1424;
  white-space: nowrap;
  pointer-events: none;
  background: #ffe2ad;
  border-radius: 4px;
  transform: translateX(-50%);
}
</style>
