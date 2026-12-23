<script setup lang="ts">
/** 首页 header 下沿的灯串：25 盏，今天几号就亮几盏。只在首页顶部出现，滚动后收起。 */
import { useElementSize, useWindowScroll } from '@vueuse/core'
import { computed, useTemplateRef } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { currentHour } from '@/composables/season'
import { useComponentLocale } from '@/composables/use-locale'
import { BULB_COLORS, getChristmasState, TOTAL_LIGHTS } from './christmas'

const { t } = useComponentLocale({
  cn: { on: '12 月 {n} 日', off: '12 月 {n} 日点亮', label: '圣诞灯串，已亮 {n} 盏，共 25 盏' },
  en: { on: 'Dec {n}', off: 'Lights up on Dec {n}', label: 'Christmas lights, {n} of 25 on' },
})

const route = useRoute()
const router = useRouter()
const root = useTemplateRef<HTMLElement>('root')
const { width } = useElementSize(root)
const { y } = useWindowScroll()

const state = computed(() => getChristmasState(currentHour.value))
const visible = computed(() => state.value.active && (route.path === '/' || route.path === '/index-cn'))

const swags = computed(() => width.value < 768 ? 3 : 6)
const sag = computed(() => width.value < 768 ? 12 : 20)

/** 电线：若干段下垂的抛物线，挂点固定在 header 下沿 */
function wireY(x: number) {
  const span = width.value / swags.value
  const p = (x % span) / span
  return 4 * sag.value * p * (1 - p)
}
const wirePath = computed(() => {
  if (!width.value)
    return ''
  const span = width.value / swags.value
  let d = 'M0 0'
  for (let i = 0; i < swags.value; i++)
    d += ` Q${span * (i + 0.5)} ${sag.value * 2} ${span * (i + 1)} 0`
  return d
})
const bulbs = computed(() => Array.from({ length: TOTAL_LIGHTS }, (_, i) => {
  const x = 14 + ((width.value - 28) / (TOTAL_LIGHTS - 1)) * i
  return { day: i + 1, x, y: wireY(x), on: i < state.value.lit, color: BULB_COLORS[i % BULB_COLORS.length]! }
}))
</script>

<template>
  <div v-if="visible" ref="root" class="xmas-lights" :class="{ 'is-away': y > 60 }" role="img" :aria-label="t('label').replace('{n}', `${state.lit}`)">
    <svg class="xmas-wire" :width="width" height="40" aria-hidden="true">
      <path :d="wirePath" />
    </svg>
    <a-tooltip v-for="b in bulbs" :key="b.day" :title="t(b.on ? 'on' : 'off').replace('{n}', `${b.day}`)" placement="bottom" destroy-on-hidden>
      <span
        class="xmas-bulb"
        :class="{ 'is-on': b.on, 'is-star': b.day === 25 }"
        :style="{ 'left': `${b.x}px`, 'top': `${b.y}px`, '--c': b.day === 25 ? '#faad14' : b.color, '--d': `${(b.day * 0.37) % 3}s` }"
        @click="router.push('/christmas')"
      >
        <svg v-if="b.day === 25" viewBox="0 0 24 24" width="20" height="20"><path d="M12 1.8l3.1 6.6 7.1.9-5.2 5 1.3 7.1L12 17.9l-6.3 3.5L7 14.3 1.8 9.3l7.1-.9z" /></svg>
        <i v-else />
      </span>
    </a-tooltip>
  </div>
</template>

<style scoped lang="less">
.xmas-lights {
  position: absolute;
  top: 100%;
  inset-inline: 0;
  height: 0;
  direction: ltr;
  transition:
    opacity 0.25s,
    transform 0.25s;

  &.is-away {
    opacity: 0;
    transform: translateY(-16px);
    pointer-events: none;
  }
}

.xmas-wire {
  position: absolute;
  top: 0;
  left: 0;
  pointer-events: none;

  path {
    fill: none;
    stroke: var(--ant-color-text-quaternary);
    stroke-width: 1.2;
  }
}

.xmas-bulb {
  position: absolute;
  display: flex;
  justify-content: center;
  width: 24px;
  height: 26px;
  margin: -2px 0 0 -12px;
  cursor: pointer;

  i {
    position: relative;
    width: 9px;
    height: 13px;
    margin-top: 5px;
    background: var(--ant-color-fill);
    border-radius: 45% 45% 50% 50% / 35% 35% 65% 65%;
    transition: background 0.4s;

    &::before {
      position: absolute;
      top: -4px;
      left: 2px;
      width: 5px;
      height: 5px;
      content: '';
      background: var(--ant-color-text-tertiary);
      border-radius: 1px;
    }
  }

  svg {
    flex: none;
    fill: var(--ant-color-fill);
  }

  &.is-on i {
    background: var(--c);
    box-shadow: 0 3px 10px color-mix(in srgb, var(--c), transparent 45%);
    animation: xmas-twinkle 3s ease-in-out var(--d) infinite;
  }

  &.is-on svg {
    fill: var(--c);
  }
}

@keyframes xmas-twinkle {
  50% {
    opacity: 0.55;
  }
}

@media (prefers-reduced-motion: reduce) {
  .xmas-bulb.is-on i {
    animation: none;
  }
}
</style>
