<script setup lang="ts">
/**
 * 节日期间全站飘落的东西，不接收鼠标事件：圣诞是雪，元旦是彩纸（首页的主角是烟花，彩纸只在文档页飘）。
 *
 *   文档页  画在页面底色之上、所有内容之下，不挡文字
 *   首页    各区块有不透明背景，只能画在内容之上、标题栏之下
 *
 * 雪在两种主题下不同：
 *   深色  白色雪点，靠亮度
 *   浅色  浅蓝的六角雪花为主，靠形状和颜色（白雪在白底上看不见）
 */
import { useMediaQuery, useResizeObserver } from '@vueuse/core'
import { storeToRefs } from 'pinia'
import { computed, onBeforeUnmount, onMounted, useTemplateRef, watch } from 'vue'
import { useRoute } from 'vue-router'
import { season } from '@/composables/season'
import { useAppStore } from '@/stores/app'

/** 每片雪占多少平方像素，越大越稀 */
const AREA = { home: 11000, docs: 21000 }
const MAX_FLAKES = 160
/** 文档页以阅读为主，再淡一些 */
const FADE = { home: 1, docs: 0.75 }

const THEMES = {
  light: { color: '#6fa3dc', alpha: [0.38, 0.8], crystal: 0.7 },
  dark: { color: '#ffffff', alpha: [0.22, 0.6], crystal: 0.2 },
} as const
const PAPER_ALPHA = [0.45, 0.95] as const

const PAPER = {
  light: ['#ff7875', '#ffa940', '#69b1ff', '#b37feb', '#ff85c0'],
  dark: ['#ff7875', '#ffc069', '#69b1ff', '#b37feb', '#ff85c0'],
}

const route = useRoute()
const { darkMode } = storeToRefs(useAppStore())
const reducedMotion = useMediaQuery('(prefers-reduced-motion: reduce)')
const canvas = useTemplateRef<HTMLCanvasElement>('canvas')

const scene = computed<'home' | 'docs' | null>(() => {
  // 彩蛋页有自己的雪；示例 iframe 和其它独立页面不飘
  if (reducedMotion.value || window.self !== window.top || !season.value || /^\/(?:christmas|new-year|1024|qixi|~demos)/.test(route.path))
    return null
  if (['/', '/index', '/index-cn'].includes(route.path))
    return season.value === 'christmas' ? 'home' : null
  return 'docs'
})

interface Flake { x: number, y: number, depth: number, phase: number, crystal: boolean, spin: number, angle: number, hue: number }
const flakes: Flake[] = []
let width = 0
let height = 0
let raf = 0
let last = 0

function spawn(anywhere: boolean): Flake {
  return {
    x: Math.random() * width,
    y: anywhere ? Math.random() * height : -14,
    // 0 远（小、慢、淡） ~ 1 近（大、快、清楚），远的多近的少
    depth: Math.random() ** 1.6,
    phase: Math.random() * Math.PI * 2,
    crystal: Math.random() < THEMES[darkMode.value ? 'dark' : 'light'].crystal,
    spin: (Math.random() - 0.5) * 0.7,
    angle: Math.random() * Math.PI,
    hue: Math.floor(Math.random() * PAPER.light.length),
  }
}

/** 六角雪花：三条直径，每个臂上一对小枝 */
function crystal(ctx: CanvasRenderingContext2D, r: number) {
  ctx.beginPath()
  for (let i = 0; i < 6; i++) {
    const a = (i * Math.PI) / 3
    const cos = Math.cos(a)
    const sin = Math.sin(a)
    ctx.moveTo(0, 0)
    ctx.lineTo(cos * r, sin * r)
    if (r > 4) {
      for (const side of [-1, 1]) {
        const b = a + side * Math.PI / 3
        ctx.moveTo(cos * r * 0.56, sin * r * 0.56)
        ctx.lineTo(cos * r * 0.56 + Math.cos(b) * r * 0.32, sin * r * 0.56 + Math.sin(b) * r * 0.32)
      }
    }
  }
  ctx.stroke()
}

function resize() {
  const el = canvas.value
  if (!el)
    return
  const dpr = Math.min(window.devicePixelRatio || 1, 2)
  // 宽度变了就按新尺寸重新撒；只变高度（手机地址栏收起）时保留原来的雪
  if (el.clientWidth !== width)
    flakes.length = 0
  width = el.clientWidth
  height = el.clientHeight
  el.width = width * dpr
  el.height = height * dpr
  el.getContext('2d')!.setTransform(dpr, 0, 0, dpr, 0, 0)
}

function frame(now: number) {
  const ctx = canvas.value?.getContext('2d')
  if (!ctx || !scene.value) {
    raf = 0
    return
  }
  const dt = Math.min(0.05, (now - last) / 1000)
  last = now
  const theme = THEMES[darkMode.value ? 'dark' : 'light']
  const want = Math.min(MAX_FLAKES, Math.round((width * height) / AREA[scene.value]))
  while (flakes.length < want)
    flakes.push(spawn(true))
  flakes.length = want

  ctx.clearRect(0, 0, width, height)
  ctx.fillStyle = ctx.strokeStyle = theme.color
  ctx.lineCap = 'round'
  for (const f of flakes) {
    f.y += (16 + f.depth * 30) * dt
    f.x += Math.sin(now / 1600 + f.phase) * (5 + f.depth * 9) * dt
    f.angle += f.spin * dt
    if (f.y > height + 14)
      Object.assign(f, spawn(false))
    const [from, to] = season.value === 'newYear' ? PAPER_ALPHA : theme.alpha
    ctx.globalAlpha = (from + (to - from) * f.depth) * FADE[scene.value]
    if (season.value === 'newYear') {
      // 纸片绕自己的长轴翻转，看起来时宽时窄
      ctx.save()
      ctx.translate(f.x, f.y)
      ctx.rotate(f.angle)
      ctx.scale(1, Math.cos(now / 520 + f.phase))
      ctx.fillStyle = PAPER[darkMode.value ? 'dark' : 'light'][f.hue]!
      ctx.fillRect(-2.5 - f.depth * 2, -1.5 - f.depth, 5 + f.depth * 4, 3 + f.depth * 2)
      ctx.restore()
    }
    else if (f.crystal) {
      ctx.save()
      ctx.translate(f.x, f.y)
      ctx.rotate(f.angle)
      ctx.lineWidth = 0.9 + f.depth * 0.5
      crystal(ctx, 3.6 + f.depth * 5)
      ctx.restore()
    }
    else {
      ctx.beginPath()
      ctx.arc(f.x, f.y, 1 + f.depth * 1.9, 0, Math.PI * 2)
      ctx.fill()
    }
  }
  raf = requestAnimationFrame(frame)
}

function start() {
  cancelAnimationFrame(raf)
  raf = 0
  // body 单独成层，画布才能夹在页面底色和内容之间；浮层仍按原来的顺序叠放
  document.body.style.isolation = scene.value === 'docs' ? 'isolate' : ''
  if (scene.value) {
    resize()
    last = performance.now()
    raf = requestAnimationFrame(frame)
  }
}

watch(scene, start, { flush: 'post' })
// 换主题时重新分配雪点和雪花的比例，位置不变
watch(darkMode, dark => flakes.forEach(f => f.crystal = Math.random() < THEMES[dark ? 'dark' : 'light'].crystal))
// 手机上布局宽度会在首屏之后才稳定，所以监听画布本身，而不是 window 的 resize
useResizeObserver(canvas, resize)
onMounted(start)
onBeforeUnmount(() => {
  cancelAnimationFrame(raf)
  document.body.style.isolation = ''
})
</script>

<template>
  <canvas v-if="scene" ref="canvas" class="festival-sky" :class="{ 'is-front': scene === 'home', 'is-dark': darkMode }" aria-hidden="true" />
</template>

<style scoped>
.festival-sky {
  position: fixed;
  inset: 0;
  z-index: -1;
  width: 100%;
  height: 100%;
  pointer-events: none;
  animation: festival-sky-in 1.2s ease-out;
}

/* 首页各区块是 1，标题栏是 1000 */
.festival-sky.is-front {
  z-index: 2;
  /* 雪经过文字时像从字后面飘过：浅色不会盖亮黑字，深色不会盖暗白字 */
  mix-blend-mode: multiply;
}

.festival-sky.is-front.is-dark {
  mix-blend-mode: screen;
}

@keyframes festival-sky-in {
  from {
    opacity: 0;
  }
}
</style>
