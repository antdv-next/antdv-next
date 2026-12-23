<script setup lang="ts">
/** 树下的雪人：每个参与的人一个，头就是 GitHub 头像 */
import type { Person } from './community'
import { computed, reactive } from 'vue'
import { useComponentLocale } from '@/composables/use-locale'
import { hash } from './community'

const props = defineProps<{
  people: Person[]
  year: number
  /** 舞台尺寸和树的占地，用来避开树 */
  width: number
  height: number
  treeX: number
  treeHalf: number
  phone: boolean
  focus: string
}>()

const { t } = useComponentLocale({
  cn: { commits: '{y} 年提交了 {n} 次代码', docs: '参与过 {c} 的文档', docsMore: '参与过 {c} 等 {n} 个组件的文档', profile: 'GitHub 主页', more: '还有 {n} 位在路上' },
  en: { commits: '{n} commits in {y}', docs: 'Worked on {c} docs', docsMore: 'Worked on {c} and more, {n} component docs in all', profile: 'GitHub profile', more: '{n} more on the way' },
})

const SCARVES = ['#e8434f', '#2f6fe0', '#1a7f52', '#e08a1e', '#8a4fc7', '#0f8f8c']
const failed = reactive(new Set<string>())

/** 每一排雪人的可站区间：左右两段，中间让给树和礼物 */
const segments = computed(() => {
  const pad = props.phone ? 4 : 18
  if (props.phone)
    return [{ row: 0, from: pad, to: props.width - pad }, { row: 1, from: pad, to: props.width - pad }]
  return [0, 1, 2].flatMap((row) => {
    const half = props.treeHalf * (row === 0 ? 0.84 : 1)
    return [
      { row, from: pad, to: props.treeX - half },
      { row, from: props.treeX + half, to: props.width - pad },
    ].filter(s => s.to - s.from > 44)
  })
})
function slotsFor(gap: number) {
  return segments.value.flatMap((s) => {
    const n = Math.max(1, Math.floor((s.to - s.from) / gap))
    const step = (s.to - s.from) / n
    return Array.from({ length: n }, (_, i) => {
      // 站位随机错开一点，不要排成方阵
      const j = hash(`${s.row}-${Math.round(s.from)}-${i}`)
      return { row: s.row, x: s.from + step * (i + 0.5) + ((j % 100) / 100 - 0.5) * step * 0.55, y: ((j >> 8) % 100) / 100 * (props.phone ? 6 : 15) }
    })
  })
}
/** 从宽松的间距开始收，直到所有人都站得下；再挤就不收了 */
const slots = computed(() => {
  let gap = props.phone ? 36 : 62
  const min = props.phone ? 30 : 28
  let list = slotsFor(gap)
  while (list.length < props.people.length && gap > min) list = slotsFor(--gap)
  return list
})

const placed = computed(() => {
  // 顺序只跟年份有关，不按提交数排名
  const order = [...props.people].sort((a, b) => hash(a.login + props.year) - hash(b.login + props.year))
  const shown = order.slice(0, slots.value.length)
  const target = order.find(p => p.login === props.focus)
  if (target && !shown.includes(target))
    shown[0] = target
  // 位置打散，避免人少时全挤在一侧
  const spread = slots.value.map((s, i) => ({ s, k: hash(`${props.year}-${i}`) })).sort((a, b) => a.k - b.k).map(v => v.s)
  return shown.map((p, i) => {
    const h = hash(p.login)
    const s = spread[i]!
    return { p, x: s.x, y: s.y, row: s.row, scarf: SCARVES[h % SCARVES.length]!, hat: h % 10 < 3, tilt: (h % 9) - 4, delay: (h % 40) * 12 }
  })
})
const rest = computed(() => props.people.length - placed.value.length)

function componentName(key: string) {
  return key.replace(/(^|-)([a-z])/g, (_, __, c) => c.toUpperCase())
}
function docsText(p: Person) {
  const three = p.components.slice(0, 3).map(componentName).join(', ')
  return p.components.length > 3 ? t('docsMore').replace('{c}', three).replace('{n}', `${p.components.length}`) : t('docs').replace('{c}', three)
}
</script>

<template>
  <div class="crowd" :class="{ 'is-phone': phone }">
    <a-popover v-for="item in placed" :key="item.p.login" trigger="click" placement="top">
      <template #content>
        <div class="who">
          <div class="who-name">
            {{ item.p.login }}
          </div>
          <p v-if="item.p.commits">
            {{ t('commits').replace('{y}', `${year}`).replace('{n}', `${item.p.commits}`) }}
          </p>
          <p v-if="item.p.components.length">
            {{ docsText(item.p) }}
          </p>
          <p v-if="item.p.mark" class="who-mark">
            {{ item.p.mark.emoji }} {{ item.p.mark.text }}
          </p>
          <a :href="`https://github.com/${item.p.login}`" target="_blank" rel="noreferrer">{{ t('profile') }}</a>
        </div>
      </template>
      <button
        type="button"
        class="person"
        :class="[`row-${item.row}`, { 'is-focus': item.p.login === focus }]"
        :style="{ 'left': `${item.x}px`, 'marginBottom': `${item.y}px`, '--scarf': item.scarf, '--tilt': `${item.tilt}deg`, '--delay': `${item.delay}ms` }"
        :aria-label="item.p.login"
      >
        <span v-if="item.p.login === focus" class="person-name">{{ item.p.login }}</span>
        <span class="person-in">
          <i class="body" />
          <i class="scarf" />
          <span class="head">
            <img v-if="!failed.has(item.p.login)" :src="`https://github.com/${item.p.login}.png?size=80`" alt="" loading="lazy" draggable="false" @error="failed.add(item.p.login)">
            <b v-else>{{ item.p.login[0]!.toUpperCase() }}</b>
          </span>
          <svg v-if="item.hat" class="hat" viewBox="0 0 30 20" width="30" height="20" aria-hidden="true"><path d="M4 16C6 6 14 1 25 6c-3 1-3 5-1 10z" fill="#d9363e" /><rect x="2" y="13.5" width="24" height="5.5" rx="2.75" fill="#fff" /><circle cx="26" cy="7" r="3.2" fill="#fff" /></svg>
        </span>
      </button>
    </a-popover>
    <span v-if="rest > 0" class="rest">{{ t('more').replace('{n}', `${rest}`) }}</span>
  </div>
</template>

<style scoped lang="less">
.crowd {
  position: absolute;
  inset: 0;
  z-index: 2;
  pointer-events: none;
}

.person {
  position: absolute;
  width: 40px;
  height: 58px;
  padding: 0;
  margin-inline-start: -20px;
  pointer-events: auto;
  cursor: pointer;
  background: none;
  border: 0;
  transform-origin: 50% 100%;

  // 越靠后越小，站成三排
  &.row-0 {
    bottom: 1.2%;
    z-index: 3;
  }

  &.row-1 {
    bottom: 6.4%;
    z-index: 2;
    transform: scale(0.92);
  }

  &.row-2 {
    bottom: 11%;
    z-index: 1;
    transform: scale(0.84);
  }

  &:hover,
  &:focus-visible {
    z-index: 5;

    .person-in {
      animation: person-jump 0.5s cubic-bezier(0.3, 0, 0.5, 1);
    }
  }

  &:focus-visible {
    outline: 2px solid var(--ink);
    outline-offset: 2px;
    border-radius: 14px;
  }

  &.is-focus {
    z-index: 6;

    .person-in {
      animation: person-jump 0.6s cubic-bezier(0.3, 0, 0.5, 1) 5;
    }
  }
}

.person-in {
  position: absolute;
  inset: 0;
  rotate: var(--tilt);
  transform-origin: 50% 100%;
}

.body {
  position: absolute;
  bottom: 0;
  left: 3px;
  width: 34px;
  height: 31px;
  background: var(--snowman);
  border-radius: 50% 50% 46% 46%;
  box-shadow:
    inset -4px -4px 0 var(--snowman-shade),
    0 0 0 1px var(--snowman-edge);
}

.scarf {
  position: absolute;
  bottom: 24px;
  left: 9px;
  z-index: 1;
  width: 22px;
  height: 6px;
  background: var(--scarf);
  border-radius: 3px;

  &::after {
    position: absolute;
    top: 3px;
    right: 3px;
    width: 6px;
    height: 12px;
    content: '';
    background: var(--scarf);
    border-radius: 0 0 2px 2px;
  }
}

.head {
  position: absolute;
  bottom: 27px;
  left: 6px;
  box-sizing: border-box;
  display: flex;
  align-items: center;
  justify-content: center;
  width: 28px;
  height: 28px;
  overflow: hidden;
  background: var(--snowman);
  border: 2px solid var(--snowman);
  border-radius: 50%;
  box-shadow: 0 0 0 1px var(--snowman-edge);

  img {
    width: 100%;
    height: 100%;
    border-radius: 50%;
  }

  b {
    font-size: 14px;
    line-height: 1;
    color: #45606f;
  }
}

.hat {
  position: absolute;
  top: -7px;
  left: 6px;
  z-index: 1;
}

.person-name {
  position: absolute;
  bottom: calc(100% + 10px);
  left: 50%;
  padding: 2px 9px;
  font-size: 13px;
  font-weight: 600;
  color: #3b2a14;
  white-space: nowrap;
  background: #ffe9b8;
  border-radius: 10px;
  transform: translateX(-50%);
}

.rest {
  position: absolute;
  inset-inline-end: 12px;
  bottom: 4px;
  z-index: 7;
  padding: 1px 8px;
  font-size: 12px;
  color: var(--ink);
  background: var(--hill-near);
  border-radius: 9px;
}

.is-phone {
  .person.row-0 {
    bottom: 0;
    transform: scale(0.78);
  }

  .person.row-1 {
    bottom: 4%;
    transform: scale(0.72);
  }
}

@keyframes person-jump {
  35% {
    transform: translateY(-14px) scale(0.97, 1.04);
  }

  75% {
    transform: translateY(0) scale(1.06, 0.94);
  }
}

.who {
  max-width: 230px;

  p {
    margin: 0 0 6px;
    font-size: 13px;
    color: var(--ant-color-text-secondary);
  }

  .who-mark {
    color: var(--ant-color-text);
  }
}

.who-name {
  margin-bottom: 4px;
  font-size: 15px;
  font-weight: 600;
}

@media (prefers-reduced-motion: reduce) {
  .person .person-in {
    animation: none !important;
  }
}
</style>
