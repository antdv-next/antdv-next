<script setup lang="ts">
/**
 * 元旦期间首页的烟花和开场。
 *
 *   烟花  在标题两侧放，刚打开时密一些，之后放慢；滚过首屏就停
 *   开场  每人每年各看一次：拼出年份加一句话，几秒后自己退场，点一下或滚动立刻退场
 *   零点  停在站内任意页面跨年，都会放一次开场
 */
import type { Fireworks } from './fireworks-engine'
import { useMediaQuery } from '@vueuse/core'
import { storeToRefs } from 'pinia'
import { computed, onBeforeUnmount, onMounted, ref, useTemplateRef, watch } from 'vue'
import { useRoute } from 'vue-router'
import { localeStore } from '@/composables/local-store'
import { getNewYear, now, season } from '@/composables/season'
import { fill, TEXT } from '@/pages/new-year/lines'
import { useAppStore } from '@/stores/app'
import { createFireworks } from './fireworks-engine'

const SEEN_KEY = 'antdv-new-year-opening'
const OPENING_MS = 5200

const route = useRoute()
const { darkMode } = storeToRefs(useAppStore())
const reducedMotion = useMediaQuery('(prefers-reduced-motion: reduce)')
const canvas = useTemplateRef<HTMLCanvasElement>('canvas')
const onEgg = computed(() => /^\/(?:new-year|christmas|1024|qixi|~demos)/.test(route.path))
const active = computed(() => !onEgg.value && window.self === window.top && season.value === 'newYear')
const enabled = computed(() => active.value && !reducedMotion.value)
const home = computed(() => ['/', '/index', '/index-cn'].includes(route.path))
const eve = computed(() => now.value.getMonth() === 11)
const year = computed(() => getNewYear(now.value))
const text = computed(() => {
  const t = TEXT[localeStore.value.startsWith('zh') ? 'cn' : 'en']
  const vars = { year: year.value, old: year.value - 1 }
  return { line: fill(eve.value ? t.openEve : t.openDay, vars), link: fill(eve.value ? t.entryEve : t.entryDay, vars) }
})

let fw: Fireworks | undefined
let autoTimer = 0
let autoCount = 0
const opening = ref(false)
const timers = new Set<number>()
const rand = (a: number, b: number) => a + Math.random() * (b - a)

function later(fn: () => void, ms: number) {
  const id = window.setTimeout(() => {
    timers.delete(id)
    fn()
  }, ms)
  timers.add(id)
}

function sideRocket(power = rand(0.62, 0.85)) {
  const el = canvas.value
  if (!el)
    return
  const x = el.clientWidth < 900 ? rand(0.12, 0.88) : Math.random() < 0.5 ? rand(0.06, 0.2) : rand(0.8, 0.94)
  fw?.rocket({ x: el.clientWidth * x, top: el.clientHeight * rand(0.16, 0.4), power })
}

function scheduleAuto() {
  clearTimeout(autoTimer)
  if (!enabled.value || !home.value)
    return
  autoTimer = window.setTimeout(() => {
    if (!document.hidden && !opening.value && window.scrollY < window.innerHeight * 0.6) {
      sideRocket()
      autoCount++
    }
    scheduleAuto()
  }, autoCount < 6 ? rand(900, 1900) : rand(4000, 7000))
}

function close() {
  // 还没弹出来的开场也一起取消：访客已经开始滚动，或者已经离开首页
  timers.forEach(clearTimeout)
  timers.clear()
  if (!opening.value)
    return
  opening.value = false
  fw?.clear()
}

function open() {
  const el = canvas.value
  if (!fw || !el)
    return
  close()
  opening.value = true
  const W = el.clientWidth
  const H = el.clientHeight
  fw.resize()
  fw.spell(`${year.value}`, { y: H * 0.36, size: Math.min(280, W / 2.7), hold: 3.4, fontFamily: getComputedStyle(document.querySelector('.ant-app') ?? document.body).fontFamily })
  for (let i = 0; i < 9; i++)
    later(() => sideRocket(0.9), 300 + i * 330)
  later(() => opening.value = false, OPENING_MS)
}

function openOnce() {
  if (!enabled.value || !home.value)
    return
  const stamp = `${year.value}${eve.value ? '-eve' : ''}`
  try {
    if (localStorage.getItem(SEEN_KEY) === stamp)
      return
  }
  catch {}
  later(() => {
    // 真正放出来才算看过
    try {
      localStorage.setItem(SEEN_KEY, stamp)
    }
    catch {}
    open()
  }, 900)
}

watch(canvas, (el) => {
  fw?.destroy()
  fw = el ? createFireworks(el, { dark: () => darkMode.value }) : undefined
  if (el) {
    openOnce()
    scheduleAuto()
  }
}, { flush: 'post' })
watch(home, () => {
  autoCount = 0
  scheduleAuto()
}, { flush: 'post' })
watch(() => route.path, () => {
  close()
  fw?.clear()
  // 直接打开 /index-cn 时，路由会先从 / 变过来，取消后要重新安排
  openOnce()
})
watch(() => now.value.getFullYear(), (current, before) => {
  if (current === before + 1 && now.value.getHours() === 0 && enabled.value)
    open()
})

const onResize = () => fw?.resize()
onMounted(() => {
  window.addEventListener('resize', onResize)
  window.addEventListener('scroll', close, { passive: true })
})
onBeforeUnmount(() => {
  window.removeEventListener('resize', onResize)
  window.removeEventListener('scroll', close)
  clearTimeout(autoTimer)
  close()
  fw?.destroy()
})
</script>

<template>
  <Transition name="ny-scrim">
    <div v-if="opening" class="ny-scrim" @pointerdown.self="close">
      <div class="ny-words">
        <p>{{ text.line }}</p>
        <router-link to="/new-year">
          {{ text.link }}
        </router-link>
      </div>
    </div>
  </Transition>
  <canvas v-if="enabled" ref="canvas" class="ny-fireworks" :class="{ 'is-dark': darkMode, 'is-opening': opening }" aria-hidden="true" />
  <!-- 手机标题栏放不下入口，放在首页底部 -->
  <router-link v-if="active && home && !opening" to="/new-year" class="ny-pill">
    {{ text.link }}
  </router-link>
</template>

<style scoped lang="less">
/* 首页区块是 1，文档页目录是 10，标题栏是 1000 */
.ny-fireworks {
  position: fixed;
  inset: 0;
  z-index: 20;
  width: 100%;
  height: 100%;
  pointer-events: none;
  mix-blend-mode: multiply;

  &.is-dark {
    mix-blend-mode: screen;
  }

  &.is-opening {
    mix-blend-mode: normal;
  }
}

.ny-scrim {
  position: fixed;
  inset: 0;
  z-index: 19;
  background: color-mix(in srgb, var(--ant-color-bg-container), transparent 6%);
}

.ny-words {
  position: absolute;
  top: 58%;
  left: 50%;
  width: min(560px, calc(100% - 40px));
  text-align: center;
  transform: translateX(-50%);
  animation: ny-words 0.6s 0.9s ease-out both;

  p {
    margin: 0 0 14px;
    font-size: clamp(18px, 2.4vw, 24px);
    font-weight: 600;
    line-height: 1.5;
    color: var(--ant-color-text);
    text-wrap: balance;
  }

  a {
    font-size: 15px;
    color: var(--ant-color-primary);
    text-decoration: underline;
    text-underline-offset: 4px;
  }
}

.ny-pill {
  position: fixed;
  bottom: calc(20px + env(safe-area-inset-bottom));
  left: 16px;
  z-index: 30;
  display: none;
  padding: 0 16px;
  font-size: 14px;
  font-weight: 600;
  line-height: 40px;
  color: #2b1c00;
  background: #ffcf70;
  border-radius: 20px;

  @media (max-width: 480px) {
    display: block;
  }
}

.ny-scrim-enter-active,
.ny-scrim-leave-active {
  transition: opacity 0.45s;
}
.ny-scrim-enter-from,
.ny-scrim-leave-to {
  opacity: 0;
}

@keyframes ny-words {
  from {
    opacity: 0;
    transform: translate(-50%, 10px);
  }
}
</style>
