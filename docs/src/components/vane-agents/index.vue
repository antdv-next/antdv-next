<script setup lang="ts">
import type { CSSProperties } from 'vue'
import type { StreamStep } from './streams'
import { CaretRightOutlined, PauseOutlined } from '@antdv-next/icons'
import { useElementVisibility, usePreferredReducedMotion, useResizeObserver } from '@vueuse/core'
import { theme } from 'antdv-next'
import { storeToRefs } from 'pinia'
import { computed, onBeforeUnmount, onMounted, ref, shallowRef, watch } from 'vue'
import { useAppStore } from '@/stores/app'
import { AGENTS, VANE_MARK } from './agents'
import { createStreams } from './streams'

defineOptions({ name: 'VaneAgents' })

/** 单色品牌图标与光流使用的浅色 */
const MONO = '#dfe5f2'

/** 主控放在左侧正中，任务从左到右经过 Vane；右侧是最先接活的几位 */
const SIDES = {
  start: ['qoder', 'antigravity', 'claude', 'opencode', 'pi'],
  end: ['commandcode', 'codex', 'omp', 'grok', 'codebuddy'],
}
const NODES = [...SIDES.start, ...SIDES.end].map(key => AGENTS.find(agent => agent.key === key)!)
const indexOf = (key: string) => NODES.findIndex(agent => agent.key === key)

const LEAD = indexOf('claude')
/** 每一轮由主控拆出的任务，Vane 会同时派给这些成员 */
const ROUNDS = [
  [{ key: 'codex', zh: '写接口', en: 'builds the API' }, { key: 'grok', zh: '补测试', en: 'adds tests' }],
  [{ key: 'commandcode', zh: '改页面', en: 'updates the page' }, { key: 'omp', zh: '查日志', en: 'digs through logs' }, { key: 'codebuddy', zh: '写文档', en: 'writes docs' }],
  [{ key: 'antigravity', zh: '做方案', en: 'drafts the design' }, { key: 'opencode', zh: '审代码', en: 'reviews the code' }],
  [{ key: 'qoder', zh: '修类型', en: 'fixes types' }, { key: 'pi', zh: '跑检查', en: 'runs the checks' }],
].map(tasks => tasks.map(task => ({ ...task, index: indexOf(task.key) })))

const { locale } = storeToRefs(useAppStore())
const { token } = theme.useToken()

const text = computed(() => locale.value === 'zh-CN'
  ? {
      label: 'Vane 通过 ACP 连接的编程 Agent',
      custom: '自定义 Agent',
      lead: '主控',
      pause: '暂停动画',
      play: '播放动画',
    }
  : {
      label: 'Coding agents Vane connects to over ACP',
      custom: 'Custom agent',
      lead: 'Lead',
      pause: 'Pause animation',
      play: 'Play animation',
    })

const motion = usePreferredReducedMotion()
const still = computed(() => motion.value === 'reduce')
const round = ref(0)
const step = ref<StreamStep>('plan')

const caption = computed(() => {
  const zh = locale.value === 'zh-CN'
  const lead = NODES[LEAD]!.name
  const tasks = ROUNDS[round.value]!
  const names = tasks.map(task => NODES[task.index]!.name)
  const team = zh ? names.join('、') : `${names.slice(0, -1).join(', ')} and ${names.at(-1)}`
  if (still.value) {
    return zh
      ? `${lead} 拆解任务，Vane 同时派给 ${team}，再把结果一起交回`
      : `${lead} plans the work, Vane dispatches it to ${team}, then returns the results together`
  }
  switch (step.value) {
    case 'plan':
      return zh ? `${lead} 拆好任务，交给 Vane` : `${lead} breaks the work down and hands it to Vane`
    case 'dispatch':
      return zh
        ? `Vane 同时派出：${tasks.map((task, i) => `${names[i]} ${task.zh}`).join('，')}`
        : `Vane dispatches in parallel: ${tasks.map((task, i) => `${names[i]} ${task.en}`).join(', ')}`
    case 'work':
      return zh ? `${team} 各自执行，可以用不同的模型` : `${team} work in parallel, each on its own model`
    case 'collect':
      return zh ? '结果陆续回到 Vane' : 'Results come back to Vane'
    default:
      return zh ? `Vane 把结果一起交给 ${lead} 汇总` : `Vane returns everything to ${lead} to sum up`
  }
})

const sides = [
  { key: 'start', items: NODES.slice(0, SIDES.start.length).map((agent, i) => ({ agent, index: i })) },
  { key: 'end', items: NODES.slice(SIDES.start.length).map((agent, i) => ({ agent, index: SIDES.start.length + i })) },
]

const stageRef = shallowRef<HTMLElement>()
const canvasRef = shallowRef<HTMLCanvasElement>()
const hubRef = shallowRef<HTMLElement>()
const hubNameRef = shallowRef<HTMLElement>()
const customRef = shallowRef<HTMLElement>()
const tileRefs: HTMLElement[] = []
const litLevels: number[] = []

const paused = ref(false)
const visible = useElementVisibility(stageRef)
const running = computed(() => visible.value && !paused.value && !still.value)

let streams: ReturnType<typeof createStreams> | undefined

function setTileRef(el: unknown, index: number) {
  if (el)
    tileRefs[index] = el as HTMLElement
}

function setLit(index: number, level: number) {
  if (litLevels[index] === level)
    return
  litLevels[index] = level
  tileRefs[index]?.style.setProperty('--lit', String(level))
}

/** 光流端点取自真实 DOM 位置，缩放、换行、RTL 下都不需要另写坐标 */
function measure() {
  const stage = stageRef.value
  if (!stage || !streams)
    return
  const origin = stage.getBoundingClientRect()
  const local = (el: HTMLElement) => {
    const rect = el.getBoundingClientRect()
    return {
      x: rect.left - origin.left + rect.width / 2,
      y: rect.top - origin.top + rect.height / 2,
      top: rect.top - origin.top,
      bottom: rect.bottom - origin.top,
    }
  }
  const hub = local(hubRef.value!)
  streams.setScene({
    width: origin.width,
    height: origin.height,
    hub,
    nodes: NODES.map((_, index) => local(tileRefs[index]!)),
    // 窄屏下名称在图标下方，弯折点靠近 Vane，避免光流压到文字
    bend: origin.width > 560 ? 0.5 : 0.36,
    custom: { x: hub.x, from: local(hubNameRef.value!).bottom + 6, to: local(customRef.value!).top - 2 },
  })
  if (!running.value)
    streams.render(still.value)
}

function setHovered(index: number | null) {
  streams?.setHovered(index)
  if (!running.value)
    streams?.render(still.value)
}

onMounted(() => {
  streams = createStreams(
    canvasRef.value!,
    NODES.map(agent => agent.color ?? MONO),
    { lead: LEAD, rounds: ROUNDS.map(tasks => tasks.map(task => task.index)) },
    {
      lit: setLit,
      hub: level => hubRef.value?.style.setProperty('--lit', String(level)),
      step: (nextRound, nextStep) => {
        round.value = nextRound
        step.value = nextStep
      },
    },
  )
  measure()
  watch(running, (value) => {
    if (value) {
      streams?.start()
    }
    else {
      streams?.stop()
      streams?.render(still.value)
    }
  }, { immediate: true })
})
useResizeObserver(stageRef, measure)
onBeforeUnmount(() => streams?.stop())

const rootStyle = computed<CSSProperties>(() => ({
  '--va-caption': token.value.colorTextSecondary,
} as CSSProperties))

function agentStyle(index: number) {
  return { '--c': NODES[index]!.color ?? MONO } as CSSProperties
}
</script>

<template>
  <figure class="vane-agents vp-raw" :style="rootStyle">
    <div ref="stageRef" class="va-stage">
      <canvas ref="canvasRef" class="va-canvas" aria-hidden="true" />

      <ul
        v-for="side in sides"
        :key="side.key"
        class="va-side"
        :class="`va-side-${side.key}`"
        :aria-label="text.label"
      >
        <li v-for="{ agent, index } in side.items" :key="agent.key">
          <a
            class="va-agent"
            :style="agentStyle(index)"
            :href="agent.homepage"
            target="_blank"
            rel="noopener noreferrer"
            @mouseenter="setHovered(index)"
            @mouseleave="setHovered(null)"
            @focus="setHovered(index)"
            @blur="setHovered(null)"
          >
            <span :ref="el => setTileRef(el, index)" class="va-tile">
              <svg :viewBox="agent.viewBox" aria-hidden="true">
                <path
                  v-for="(path, i) in agent.paths"
                  :key="i"
                  :d="path.d"
                  :opacity="path.opacity"
                  :fill-rule="path.evenodd ? 'evenodd' : 'nonzero'"
                  fill="currentColor"
                />
              </svg>
              <span v-if="index === LEAD" class="va-lead">{{ text.lead }}</span>
            </span>
            <span class="va-name">{{ agent.name }}</span>
          </a>
        </li>
      </ul>

      <a
        class="va-hub"
        href="https://vane.antdv-next.com"
        target="_blank"
        rel="noopener noreferrer"
      >
        <span ref="hubRef" class="va-hub-tile">
          <svg viewBox="190 190 644 660" aria-hidden="true">
            <path :d="VANE_MARK" fill="currentColor" fill-rule="evenodd" />
          </svg>
        </span>
        <span ref="hubNameRef" class="va-hub-name">Vane</span>
      </a>
      <span ref="customRef" class="va-custom">{{ text.custom }}</span>

      <button
        v-if="!still"
        type="button"
        class="va-toggle"
        :aria-label="paused ? text.play : text.pause"
        @click="paused = !paused"
      >
        <CaretRightOutlined v-if="paused" />
        <PauseOutlined v-else />
      </button>
    </div>
    <figcaption class="va-caption">
      {{ caption }}
    </figcaption>
  </figure>
</template>

<style scoped>
.vane-agents {
  margin: 24px 0;
  container-type: inline-size;
}

/* 深浅主题下都使用 Vane 官网的深色底 */
.va-stage {
  position: relative;
  display: grid;
  grid-template-columns: max-content 1fr max-content;
  align-items: center;
  padding: 40px 36px;
  overflow: hidden;
  color: #f3f5f8;
  background: #0b0d12;
  border-radius: 16px;
}

.va-canvas {
  position: absolute;
  inset: 0;
  width: 100%;
  height: 100%;
  pointer-events: none;
}

.va-side {
  position: relative;
  display: flex;
  flex-direction: column;
  gap: 18px;
  margin: 0;
  padding: 0;
  list-style: none;
}

.va-side-start {
  grid-column: 1;
  grid-row: 1;
}

.va-side-end {
  grid-column: 3;
  grid-row: 1;
}

/* 上下两端向中间收，十个节点围成一圈弧线 */
.va-side li {
  --arc: 0;
}

.va-side li:nth-child(1),
.va-side li:nth-child(5) {
  --arc: 64px;
}

.va-side li:nth-child(2),
.va-side li:nth-child(4) {
  --arc: 20px;
}

.va-side-start li {
  margin-inline: var(--arc) calc(0px - var(--arc));
}

.va-side-end li {
  margin-inline: calc(0px - var(--arc)) var(--arc);
}

.va-agent {
  display: flex;
  align-items: center;
  gap: 12px;
  color: #f3f5f8;
  font-size: 14px;
  line-height: 20px;
  text-decoration: none;
  border-radius: 12px;
}

.va-side-start .va-agent {
  flex-direction: row-reverse;
}

.va-name {
  text-shadow:
    0 0 6px #0b0d12,
    0 0 12px #0b0d12;
}

.va-tile {
  --lit: 0;

  position: relative;
  display: grid;
  flex: none;
  place-items: center;
  width: 42px;
  height: 42px;
  color: var(--c);
  background: #10131b;
  border: 1px solid color-mix(in srgb, var(--c) calc(var(--lit) * 75%), #2a2f3d);
  border-radius: 12px;
}

.va-lead {
  position: absolute;
  top: -10px;
  left: 50%;
  padding: 0 7px;
  color: #14100e;
  font-weight: 600;
  font-size: 11px;
  line-height: 18px;
  white-space: nowrap;
  background: var(--c);
  border-radius: 999px;
  transform: translateX(-50%);
}

.va-tile svg {
  width: 21px;
  height: 21px;
}

.va-hub {
  position: relative;
  grid-column: 2;
  grid-row: 1;
  justify-self: center;
  color: #fff;
  text-decoration: none;
  border-radius: 18px;
}

.va-hub-tile {
  position: relative;
  display: grid;
  place-items: center;
  width: 56px;
  height: 56px;
  background: #151924;
  border: 1px solid color-mix(in srgb, #fff calc(var(--lit, 0) * 70%), #465069);
  border-radius: 17px;
}

.va-hub-tile svg {
  width: 30px;
  height: 30px;
}

.va-hub-name {
  position: absolute;
  top: calc(100% + 8px);
  left: 50%;
  font-weight: 600;
  font-size: 14px;
  line-height: 20px;
  text-shadow:
    0 0 6px #0b0d12,
    0 0 12px #0b0d12;
  transform: translateX(-50%);
}

.va-custom {
  position: absolute;
  bottom: 40px;
  left: 50%;
  padding: 4px 12px;
  color: #a3abc0;
  font-size: 13px;
  line-height: 20px;
  white-space: nowrap;
  background: #0c0e14;
  border: 1px dashed #3a4153;
  border-radius: 999px;
  transform: translateX(-50%);
}

.va-toggle {
  position: absolute;
  inset-block-start: 8px;
  inset-inline-end: 8px;
  display: grid;
  place-items: center;
  width: 32px;
  height: 32px;
  padding: 0;
  color: #8f98ae;
  font-size: 14px;
  background: none;
  border: 0;
  border-radius: 8px;
  cursor: pointer;
}

.va-toggle:hover {
  color: #fff;
}

.va-agent:focus-visible,
.va-hub:focus-visible,
.va-toggle:focus-visible {
  outline: 2px solid #60a5fa;
  outline-offset: 3px;
}

.va-caption {
  margin-top: 12px;
  color: var(--va-caption);
  font-size: 13px;
  line-height: 20px;
  text-align: center;
  text-wrap: balance;
}

@container (max-width: 720px) {
  .va-side li {
    --arc: 0px !important;
  }
}

@container (max-width: 560px) {
  /* 文案随步骤变化，预留两行，避免正文跳动 */
  .va-caption {
    min-height: 40px;
  }

  .va-stage {
    padding: 36px 10px 28px;
  }

  .va-side {
    gap: 14px;
  }

  .va-side-start .va-agent,
  .va-agent {
    flex-direction: column;
    gap: 4px;
    width: 92px;
    font-size: 12px;
    line-height: 18px;
  }

  .va-lead {
    top: -7px;
    line-height: 16px;
  }

  .va-hub-tile {
    width: 48px;
    height: 48px;
    border-radius: 15px;
  }

  .va-hub-tile svg {
    width: 26px;
    height: 26px;
  }

  .va-custom {
    bottom: 28px;
    padding: 4px 10px;
    font-size: 12px;
  }
}
</style>
