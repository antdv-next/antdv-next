<script setup lang="ts">
import type { SnowScene } from './snow'
import type { Mark } from '@/components/festival/mark'
import { ArrowLeftOutlined, MoonOutlined, SunOutlined } from '@antdv-next/icons'
import { App, theme, version } from 'antdv-next'
import { storeToRefs } from 'pinia'
import { computed, h, nextTick, onBeforeUnmount, onMounted, reactive, ref, useTemplateRef, watch } from 'vue'
import { useRouter } from 'vue-router'
import { BULB_COLORS, getChristmasState } from '@/components/festival/christmas'
import { discussionUrl, fetchMarks, RateLimitError } from '@/components/festival/discussion'
import { displayWidth, MAX_WIDTH, ORNAMENTS, truncate } from '@/components/festival/mark'
import { currentHour, toRealTime } from '@/composables/season'
import { useComponentLocale } from '@/composables/use-locale'
import { FESTIVAL_DISCUSSIONS } from '@/config/festival'
import { useAppStore } from '@/stores/app'
import { getContributors, getPeople } from './community'
import Crowd from './crowd.vue'
import Danmaku from './danmaku.vue'
import Gift from './gift.vue'
import { createSnow } from './snow'

const { t: tr } = useComponentLocale({
  cn: {
    title: '圣诞快乐',
    intro: '树下的雪人，是 {year} 年给 antdv-next 提交过代码的 {n} 位开发者。点一个，看看是谁。',
    build: '树是用 antdv-next 的组件搭的，每一个都能用。',
    findPh: 'GitHub 用户名',
    find: '找找我',
    found: '找到了，在树下跳着呢。',
    notFound: '还没有 {name} 的雪人。在树上留句话就有了。',
    notFoundPlain: '{year} 年的提交记录里没有 {name}。',
    soon: '还没到日子，12 月 24 日正式亮灯。',
    past: '这是 {year} 年的树。下一棵 12 月 24 日亮灯。',
    back: '返回',
    lights: '开灯 / 关灯',
    version: '今年圣诞的版本',
    day: '白天',
    night: '夜晚',
    hoho: '放心，雪只下在这一页',
    treeColor: '给树换个颜色',
    rate: '给 {year} 年打个分',
    snow: '雪下多大',
    colorful: '彩灯',
    warm: '暖灯',
    today: '今天就是圣诞',
    fmt: 'D 天 HH:mm:ss',
    shake: '摇一摇',
    progress: '离全部点亮',
    markPh: '给大家留句话',
    hang: '挂上去',
    ornament: '选个挂饰',
    mine: '你的留言，还没发到 GitHub',
    danmaku: '弹幕',
    count: '{n} 条留言飘在天上',
    countNone: '还没有留言，来写第一条',
    countFail: '留言没加载出来',
    loadFail: '暂时连不上 GitHub，留言没加载出来',
    loadLimit: '读 GitHub 的次数用完了，一小时内会恢复，到时再来看留言',
    thanks: '谢谢一起写代码的 {n} 位开发者',
    postTitle: '最后一步，发到 GitHub',
    postDesc: '把这句话评论到圣诞讨论帖，几分钟后它就会从所有人的屏幕上飘过，树下也会多一个你的雪人。',
    postOk: '复制并打开讨论帖',
    postCancel: '先不发',
    postDone: '已复制，在讨论帖里粘贴就行',
    postFail: '没能自动复制，请手动把这句话评论过去',
    good: '勾几条，树下就有几个礼物',
    g1: '写了测试',
    g2: '升级了依赖',
    g3: '回了 issue',
    g4: '没在周五发版',
    starWait: '树顶的星要到 25 号才亮',
    bulb: '12 月 {n} 日',
  },
  en: {
    title: 'Merry Christmas',
    intro: 'The snowmen are the {n} developers who committed to antdv-next in {year}. Click one to see who it is.',
    build: 'The tree is built from antdv-next components. They all work.',
    findPh: 'GitHub username',
    find: 'Find me',
    found: 'Found. Look for the one jumping.',
    notFound: 'No snowman for {name} yet. Leave a message on the tree to get one.',
    notFoundPlain: 'No commits from {name} in {year}.',
    soon: 'Not quite yet. The tree officially lights up on December 24.',
    past: 'This is the {year} tree. The next one lights up on December 24.',
    back: 'Back',
    lights: 'Lights on / off',
    version: 'Version this Christmas',
    day: 'Day',
    night: 'Night',
    hoho: 'Relax, it only snows on this page',
    treeColor: 'Repaint the tree',
    rate: 'Rate {year}',
    snow: 'How much snow',
    colorful: 'Colorful',
    warm: 'Warm',
    today: 'It is Christmas today',
    fmt: 'D [d] HH:mm:ss',
    shake: 'Shake',
    progress: 'Until all lights are on',
    markPh: 'Say something',
    hang: 'Hang it',
    ornament: 'Pick an ornament',
    mine: 'Yours, not on GitHub yet',
    danmaku: 'Floating messages',
    count: '{n} messages in the sky',
    countNone: 'No messages yet. Write the first one',
    countFail: 'Messages did not load',
    loadFail: 'Cannot reach GitHub, so messages did not load',
    loadLimit: 'GitHub\'s hourly limit is used up. Messages will be back within an hour',
    thanks: 'Thank you to all {n} of you',
    postTitle: 'Last step: post it on GitHub',
    postDesc: 'Comment this on the Christmas discussion. Within minutes it floats across everyone\'s screen, and you get a snowman.',
    postOk: 'Copy and open discussion',
    postCancel: 'Not now',
    postDone: 'Copied. Paste it into the discussion',
    postFail: 'Could not copy. Please type it into the discussion yourself',
    good: 'One gift under the tree for each one you check',
    g1: 'Wrote tests',
    g2: 'Bumped deps',
    g3: 'Closed issues',
    g4: 'No Friday deploys',
    starWait: 'The star lights up on the 25th',
    bulb: 'Dec {n}',
  },
})
type Key = Parameters<typeof tr>[0]
function t(key: Key, vars: Record<string, string | number> = {}) {
  return Object.entries(vars).reduce((s, [k, v]) => s.replace(`{${k}}`, `${v}`), tr(key))
}

/** 0 表示还没有讨论帖，留言相关的控件都不出现 */
const discussion = FESTIVAL_DISCUSSIONS.christmas

const router = useRouter()
const { message } = App.useApp()
const { darkMode } = storeToRefs(useAppStore())
const reducedMotion = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches ?? false

const state = computed(() => getChristmasState(currentHour.value))

// ---------------- 树上的控件 ----------------

const hour = currentHour.value.getHours()
const ctl = reactive({
  lights: true,
  // 天色跟访客的当地时间走；站点是暗色主题时固定为夜晚
  sky: (darkMode.value || hour >= 17 || hour < 7 ? 'night' : 'day') as 'day' | 'night',
  color: state.value.tree,
  rate: 4,
  snow: 45,
  bulbs: 'colorful' as 'colorful' | 'warm',
  mark: '',
  danmaku: !reducedMotion,
  ornament: ORNAMENTS[0]!,
  good: [1, 2, 3] as number[],
})
const snowTip = () => t('snow')
const phone = ref(false)
const night = computed(() => ctl.sky === 'night')
watch(() => state.value.year, () => ctl.color = state.value.tree)

// ---------------- 留言和雪人 ----------------

const mine = ref<Mark | null>(null)
const postOpen = ref(false)
const remote = ref<Mark[]>([])
const marks = computed<Mark[]>(() => [...(mine.value ? [mine.value] : []), ...remote.value])
/** 读取失败的提示；空字符串表示没有失败 */
const failed = ref<'' | 'loadLimit' | 'loadFail'>('')
if (discussion) {
  fetchMarks(discussion).then(list => remote.value = list).catch((e) => {
    failed.value = e instanceof RateLimitError ? 'loadLimit' : 'loadFail'
    message.warning(t(failed.value))
  })
}
const people = computed(() => getPeople(state.value.year, marks.value))
const contributorCount = computed(() => getContributors(state.value.year).length)

/** 挂饰的位置：第 4、8 排两端比下一排宽，正好空出来 */
const HANG_SLOTS = [[7, 0, 12], [7, 1, 12], [3, 0, 12], [3, 1, 12], [7, 0, 33], [7, 1, 33], [3, 0, 31], [3, 1, 31], [7, 0, 53], [7, 1, 53]] as const
const hung = computed(() => {
  const slots = HANG_SLOTS.filter(([row, , off]) => !phone.value || off < (row === 7 ? 30 : 20))
  // 留言的挂饰在前，空位挂上普通饰品
  return slots.map(([row, side, off], i) => {
    const mark = marks.value[i]
    return { mark, emoji: mark?.emoji ?? ORNAMENTS[i % ORNAMENTS.length]!, row, side, off }
  })
})
function markTitle(m: Mark) {
  if (!m.text)
    return ''
  return `${m.pending ? t('mine') : m.login}${m.text ? '：' : ''}${m.text}`
}

const tick = ref(0)
const current = computed(() => marks.value[tick.value % marks.value.length])

function hangMark() {
  // 没有讨论帖时只挂饰品，不留言
  const text = discussion ? truncate(ctl.mark.trim()) : ''
  if (discussion && !text)
    return
  mine.value = { id: `mine-${Date.now()}`, login: '', emoji: ctl.ornament, text, pending: true }
  tick.value = 0
  ctl.mark = ''
  if (!discussion)
    return
  // 等这次回车处理完再开弹窗，否则焦点移到关闭按钮上，同一次回车会把它按掉
  later(() => postOpen.value = true, 60)
}
async function postMark() {
  const text = `${mine.value!.emoji} ${mine.value!.text}`
  // 先复制再开新标签页：两者都要在点击的当下发起，等复制完再开会被拦截
  const copied = navigator.clipboard?.writeText(text).then(() => true, () => false) ?? false
  window.open(discussionUrl(discussion), '_blank', 'noopener')
  postOpen.value = false
  if (await copied)
    message.success(t('postDone'))
  else
    message.warning(`${t('postFail')}：${text}`, 8)
}

const query = ref('')
const focus = ref('')
const findResult = ref<'' | 'found' | 'missing'>('')
const missingName = ref('')
function findMe() {
  const name = query.value.trim().replace(/^@/, '')
  if (!name)
    return
  const hit = people.value.find(p => p.login.toLowerCase() === name.toLowerCase())
  focus.value = ''
  findResult.value = hit ? 'found' : 'missing'
  missingName.value = name
  if (hit)
    nextTick(() => focus.value = hit.login)
}

const deadline = computed(() => toRealTime(new Date(state.value.year, 11, 25)))

// ---------------- 颜色 ----------------

function mix(hex: string, to: string, p: number) {
  const n = (h: string) => [1, 3, 5].map(i => Number.parseInt(h.slice(i, i + 2), 16))
  const a = n(hex)
  const b = n(to)
  return `#${a.map((v, i) => Math.round(v + (b[i]! - v) * p).toString(16).padStart(2, '0')).join('')}`
}
function luminance(hex: string) {
  const [r, g, b] = [1, 3, 5].map(i => Number.parseInt(hex.slice(i, i + 2), 16) / 255)
  return 0.299 * r! + 0.587 * g! + 0.114 * b!
}
/** 选了很浅的颜色时自动压暗，保证枝叶上的白字看得清 */
const foliage = computed(() => {
  let c = mix(ctl.color, '#000000', 0.12)
  while (luminance(c) > 0.42) c = mix(c, '#000000', 0.1)
  return c
})
const treeTheme = computed(() => ({
  algorithm: theme.darkAlgorithm,
  token: {
    colorPrimary: state.value.ornament,
    colorInfo: '#ffc53d',
    colorBgContainer: mix(foliage.value, '#000000', 0.42),
    colorBorder: mix(foliage.value, '#ffffff', 0.36),
    colorText: '#ffffff',
    borderRadius: 14,
    borderRadiusSM: 12,
    controlHeight: 28,
    fontSize: 13,
  },
  components: {
    Segmented: { trackBg: mix(foliage.value, '#000000', 0.42), itemSelectedBg: mix(foliage.value, '#ffffff', 0.22), itemColor: 'rgba(255,255,255,0.75)' },
    Slider: { railBg: mix(foliage.value, '#000000', 0.42), railHoverBg: mix(foliage.value, '#000000', 0.5), trackBg: '#ffffff', trackHoverBg: '#ffffff', handleColor: '#ffffff', handleActiveColor: '#ffffff' },
    Progress: { defaultColor: '#ffc53d', remainingColor: mix(foliage.value, '#000000', 0.42) },
  },
}))
const skyOptions = computed(() => [
  { value: 'day', icon: h(SunOutlined), label: phone.value ? undefined : t('day') },
  { value: 'night', icon: h(MoonOutlined), label: phone.value ? undefined : t('night') },
])
const pageTheme = computed(() => ({ algorithm: night.value ? theme.darkAlgorithm : theme.defaultAlgorithm }))

// ---------------- 枝叶和灯 ----------------

/** 三层树冠，每层四排，单位 px（移动端按 --k 收窄） */
const ROWS = [92, 148, 212, 288, 176, 262, 348, 432, 286, 390, 494, 604]
const shownLit = ref(0)
function bulb(row: number, side: 0 | 1) {
  const n = (ROWS.length - 1 - row) * 2 + side
  return { day: n + 1, on: ctl.lights && n < shownLit.value, color: ctl.bulbs === 'warm' ? '#ffd666' : BULB_COLORS[n % BULB_COLORS.length] }
}
const starOn = computed(() => ctl.lights && shownLit.value >= 25)
function onStar() {
  if (state.value.lit < 25)
    message.info(t('starWait'))
}

const GIFTS = [
  { x: -196, w: 66, h: 48, box: '#e8434f', ribbon: '#fff1d6' },
  { x: 128, w: 78, h: 42, box: '#f2b431', ribbon: '#b3262f' },
  { x: -112, w: 46, h: 60, box: '#2f6fe0', ribbon: '#ffd666' },
  { x: 222, w: 50, h: 54, box: '#fdf6ea', ribbon: '#e8434f' },
]
// 手机上放不下四条，少放一条
const goodOptions = computed(() => ([1, 2, 3, 4] as const).filter(n => !phone.value || n !== 3).map(n => ({ value: n, label: t(`g${n}`) })))
const gifts = computed(() => GIFTS.slice(0, goodOptions.value.filter(o => ctl.good.includes(o.value)).length))
const rings = computed(() => {
  const r = state.value.rings
  return (r.length > 4 ? [...r.slice(-3).reverse().map(String), `${r[0]}–${`${r[r.length - 4]}`.slice(2)}`] : [...r].reverse().map(String))
})

// ---------------- 布局缩放、开场、雪 ----------------

const stageRef = useTemplateRef<HTMLElement>('stage')
const copyRef = useTemplateRef<HTMLElement>('copy')
const treeRef = useTemplateRef<HTMLElement>('tree')
const canvasRef = useTemplateRef<HTMLCanvasElement>('canvas')
const scale = ref(1)
const narrow = ref(false)
/** 弹幕带：宽屏在标题上方的天空，窄屏在文案和树之间，最多 4 道 */
const band = reactive({ top: 0, lanes: 4 })
const size = reactive({ width: 0, height: 0 })
const ready = ref(false)
const shaking = ref(false)
let snow: SnowScene | null = null
let ro: ResizeObserver | null = null
const timers: number[] = []
let ticker = 0

function layout() {
  const stage = stageRef.value
  const tree = treeRef.value
  if (!stage || !tree)
    return
  narrow.value = stage.clientWidth < 1000
  phone.value = window.innerWidth <= 680
  size.width = stage.clientWidth
  size.height = stage.clientHeight
  const copy = copyRef.value!
  band.top = narrow.value ? copy.offsetTop + copy.offsetHeight : 8
  band.lanes = narrow.value ? 3 : Math.min(4, Math.max(2, Math.floor((copy.offsetTop - 12) / 32)))
  const room = narrow.value ? stage.clientHeight * 0.87 - copy.offsetTop - copy.offsetHeight - 14 : stage.clientHeight * 0.9 - 28
  scale.value = Math.min(narrow.value ? 1 : 1.2, room / tree.offsetHeight)
}

function later(fn: () => void, ms: number) {
  timers.push(window.setTimeout(fn, ms))
}

function playIntro() {
  if (reducedMotion) {
    ready.value = true
    shownLit.value = state.value.lit
    snow?.reveal()
    return
  }
  ready.value = true
  later(() => snow?.reveal(), 1000)
  for (let i = 1; i <= state.value.lit; i++)
    // 最后的星单独停一拍再亮
    later(() => shownLit.value = i, 1100 + i * 55 + (i === 25 ? 450 : 0))
}

function shake() {
  snow?.shake()
  shaking.value = false
  nextTick(() => shaking.value = true)
}
function hoho() {
  snow?.burst()
  message.info(t('hoho'))
}

watch(() => state.value.lit, (v) => {
  timers.splice(0).forEach(clearTimeout)
  shownLit.value = v
  snow?.reveal()
})
watch(() => ctl.snow, v => snow?.setAmount(v))
watch(rings, () => nextTick(layout))

onMounted(() => {
  layout()
  ro = new ResizeObserver(layout)
  ro.observe(stageRef.value!)
  snow = createSnow(canvasRef.value!, () => Array.from(treeRef.value?.querySelectorAll<HTMLElement>('.bough') ?? []), reducedMotion)
  snow.setAmount(ctl.snow)
  later(playIntro, 80)
  ticker = window.setInterval(() => tick.value++, 4200)
})
onBeforeUnmount(() => {
  timers.forEach(clearTimeout)
  clearInterval(ticker)
  ro?.disconnect()
  snow?.destroy()
})
</script>

<template>
  <a-config-provider :theme="pageTheme">
    <div ref="stage" class="xmas" :class="{ 'is-night': night, 'is-narrow': narrow }">
      <svg class="hills" viewBox="0 0 1440 320" preserveAspectRatio="xMidYMax slice" aria-hidden="true">
        <defs>
          <symbol id="xmas-pine" viewBox="0 0 44 64">
            <rect x="16" y="0" width="12" height="9" rx="4.5" /><rect x="11" y="11" width="22" height="9" rx="4.5" /><rect x="14" y="22" width="16" height="9" rx="4.5" />
            <rect x="7" y="33" width="30" height="9" rx="4.5" /><rect x="1" y="44" width="42" height="9" rx="4.5" /><rect x="19" y="54" width="6" height="10" rx="1" />
          </symbol>
        </defs>
        <path class="hill-far" d="M0 150C220 96 420 104 640 140S1120 190 1440 112V320H0z" />
        <g class="pines">
          <use href="#xmas-pine" x="70" y="74" width="44" height="64" /><use href="#xmas-pine" x="118" y="86" width="32" height="46" /><use href="#xmas-pine" x="286" y="54" width="40" height="58" />
          <use href="#xmas-pine" x="432" y="70" width="30" height="44" /><use href="#xmas-pine" x="1168" y="96" width="38" height="56" /><use href="#xmas-pine" x="1216" y="74" width="50" height="72" />
          <use href="#xmas-pine" x="1352" y="72" width="36" height="52" />
        </g>
        <path class="hill-near" d="M0 214C260 160 520 168 800 190S1240 214 1440 178V320H0z" />
      </svg>

      <a-button type="text" class="back" @click="router.push('/')">
        <template #icon>
          <ArrowLeftOutlined />
        </template>
        {{ t('back') }}
      </a-button>

      <section ref="copy" class="copy" :class="{ 'is-in': ready }">
        <h1>{{ t('title') }}</h1>
        <p class="copy-intro">
          {{ t('intro', { year: state.year, n: contributorCount }) }}
        </p>
        <form class="find" @submit.prevent="findMe">
          <a-space-compact block>
            <a-input v-model:value="query" :placeholder="t('findPh')" :aria-label="t('findPh')" allow-clear autocomplete="off" spellcheck="false" />
            <a-button html-type="submit">
              {{ t('find') }}
            </a-button>
          </a-space-compact>
          <p class="find-result" role="status">
            {{ findResult === 'found' ? t('found') : findResult === 'missing' ? t(discussion ? 'notFound' : 'notFoundPlain', { name: missingName, year: state.year }) : '' }}
          </p>
        </form>
        <p class="copy-status">
          {{ state.active ? t('build') : state.daysLeft ? t('soon') : t('past', { year: state.year }) }}
        </p>
      </section>

      <Danmaku v-if="discussion && ctl.danmaku && ready && marks.length" class="sky-band" :marks="marks" :lanes="band.lanes" :top="band.top" :width="size.width" />

      <Crowd
        class="people"
        :class="{ 'is-in': ready }"
        :people="people"
        :year="state.year"
        :width="size.width"
        :height="size.height"
        :tree-x="size.width * (narrow ? 0.5 : 0.59)"
        :tree-half="318 * scale"
        :phone="narrow"
        :focus="focus"
      />

      <div class="tree-anchor" :style="{ transform: `scale(${scale})` }">
        <a-config-provider :theme="treeTheme">
          <div ref="tree" class="tree" :class="{ 'is-in': ready, 'is-shaking': shaking }" :style="{ '--foliage': foliage }" @animationend.self="shaking = false">
            <div class="star" :class="{ 'is-on': starOn }">
              <a-rate :count="1" :value="starOn ? 1 : 0" :allow-clear="false" @change="onStar" />
            </div>

            <div
              v-for="(w, i) in ROWS"
              :key="i"
              class="bough"
              :class="[`bough-${i + 1}`, { 'tier-end': i === 3 || i === 7 }]"
              :style="{ '--w': `${w}px`, '--i': ROWS.length - 1 - i }"
            >
              <a-tooltip v-for="side in ([0, 1] as const)" :key="side" :title="t('bulb', { n: bulb(i, side).day })" destroy-on-hidden>
                <span class="bulb" :class="[side ? 'is-right' : 'is-left', { 'is-on': bulb(i, side).on }]" :style="{ '--c': bulb(i, side).color, '--d': `${((i * 2 + side) * 0.41) % 3}s` }" />
              </a-tooltip>

              <a-tooltip v-if="i === 0" :title="t('lights')">
                <a-switch v-model:checked="ctl.lights" size="small" :aria-label="t('lights')" />
              </a-tooltip>

              <a-tooltip v-else-if="i === 1" :title="t('version')">
                <a-tag :bordered="false" class="version">
                  v{{ version }}
                </a-tag>
              </a-tooltip>

              <a-segmented
                v-else-if="i === 2"
                v-model:value="ctl.sky"
                size="small"
                shape="round"
                :options="skyOptions"
              />

              <template v-else-if="i === 3">
                <a-tooltip :title="t('treeColor')">
                  <span class="inline"><a-color-picker :value="ctl.color" size="small" disabled-alpha @change="(c: any) => ctl.color = c.toHexString().slice(0, 7)" /></span>
                </a-tooltip>
                <a-button type="primary" size="small" shape="round" @click="hoho">
                  Ho Ho Ho!
                </a-button>
              </template>

              <a-tooltip v-else-if="i === 4" :title="t('rate', { year: state.year })">
                <span class="inline"><a-rate v-model:value="ctl.rate" class="rate" /></span>
              </a-tooltip>

              <template v-else-if="i === 5">
                <span class="flake" aria-hidden="true">❄</span>
                <a-slider v-model:value="ctl.snow" v-bind="{ ariaLabelForHandle: t('snow') }" class="grow" :tooltip="{ formatter: snowTip }" />
              </template>

              <a-radio-group v-else-if="i === 6" v-model:value="ctl.bulbs" class="spread">
                <a-radio value="colorful">
                  {{ t('colorful') }}
                </a-radio>
                <a-radio value="warm">
                  {{ t('warm') }}
                </a-radio>
              </a-radio-group>

              <template v-else-if="i === 7">
                <span v-if="state.lit >= 25" class="count">{{ state.active ? t('today') : `12.25 · ${state.year}` }}</span>
                <a-statistic-timer v-else type="countdown" class="count" :value="deadline" :format="t('fmt')" />
                <a-button size="small" shape="round" @click="shake">
                  {{ t('shake') }}
                </a-button>
              </template>

              <a-tooltip v-else-if="i === 8" :title="t('progress')">
                <a-progress class="grow" :percent="state.lit * 4" :format="() => `${state.lit}/25`" status="normal" />
              </a-tooltip>

              <a-space-compact v-else-if="i === 9" :class="{ grow: discussion }">
                <a-select v-model:value="ctl.ornament" class="pick" :options="ORNAMENTS.map(o => ({ value: o, label: o }))" :aria-label="t('ornament')" />
                <a-input v-if="discussion" v-model:value="ctl.mark" :count="{ max: MAX_WIDTH, strategy: displayWidth, exceedFormatter: (v: string, { max }: { max: number }) => truncate(v, max, '') }" :placeholder="t('markPh')" @press-enter="hangMark" />
                <a-button type="primary" @click="hangMark">
                  {{ t('hang') }}
                </a-button>
              </a-space-compact>

              <span v-else-if="i === 10 && !discussion" class="say">{{ t('thanks', { n: contributorCount }) }}</span>
              <template v-else-if="i === 10">
                <a-switch v-model:checked="ctl.danmaku" size="small" :aria-label="t('danmaku')" />
                <span class="say-label">{{ t('danmaku') }}</span>
                <Transition name="say" mode="out-in">
                  <span v-if="ctl.danmaku" key="count" class="say">{{ t(marks.length ? 'count' : failed ? 'countFail' : 'countNone', { n: marks.length }) }}</span>
                  <span v-else-if="current" :key="current.id" class="say"><b>{{ current.emoji }}</b>{{ current.text }}</span>
                </Transition>
              </template>

              <a-tooltip v-else-if="i === 11" :title="t('good')">
                <a-checkbox-group v-model:value="ctl.good" class="spread good" :options="goodOptions" />
              </a-tooltip>

              <a-tooltip v-for="(o, n) in hung.filter(o => o.row === i)" :key="`h${n}`" :title="o.mark && markTitle(o.mark)" placement="bottom">
                <span class="ornament" :class="{ 'is-mine': o.mark?.pending }" :style="{ [o.side ? 'right' : 'left']: `${o.off}px` }">{{ o.emoji }}</span>
              </a-tooltip>
            </div>

            <div class="trunk">
              <span v-for="r in rings" :key="r">{{ r }}</span>
            </div>
            <a-config-provider :theme="{ ...pageTheme, inherit: false }">
              <TransitionGroup name="gift">
                <div v-for="(g, i) in gifts" :key="i" class="gift-slot" :style="{ '--x': `${g.x}px` }">
                  <Gift :year="state.year" :index="i" :dark="night" :box="g.box" :ribbon="g.ribbon" :w="g.w" :h="g.h" />
                </div>
              </TransitionGroup>
            </a-config-provider>
          </div>
        </a-config-provider>
      </div>

      <a-modal v-model:open="postOpen" :title="t('postTitle')" :ok-text="t('postOk')" :cancel-text="t('postCancel')" :width="440" @ok="postMark">
        <p>{{ t('postDesc') }}</p>
        <div v-if="mine" class="post-text">
          {{ mine.emoji }} {{ mine.text }}
        </div>
      </a-modal>

      <canvas ref="canvas" class="snow" aria-hidden="true" />
    </div>
  </a-config-provider>
</template>

<style scoped lang="less">
.xmas {
  --sky: #a9cbe0;
  --hill-far: #dbe9f1;
  --hill-near: #e6eff5;
  --pine: #7fa7a4;
  --ink: #12303f;
  --ink-2: #2f5264;
  --unlit: #6f8a86;
  --dm: rgba(255, 255, 255, 0.62);
  --dm-hover: #fff;
  --snowman: #fff;
  --snowman-shade: #c3d7e4;
  --snowman-edge: #a9c2d2;

  position: fixed;
  inset: 0;
  z-index: 1;
  overflow: hidden;
  color: var(--ink);
  background: var(--sky);
  transition: background 0.8s;

  &.is-night {
    --sky: #10202f;
    --hill-far: #22394d;
    --hill-near: #35516a;
    --pine: #182c3c;
    --ink: #f3f7fa;
    --ink-2: #b4c6d4;
    --unlit: #48605c;
    --dm: rgba(255, 255, 255, 0.13);
    --dm-hover: rgba(255, 255, 255, 0.26);
    --snowman: #e9f1f6;
    --snowman-shade: #b9ccd9;
    --snowman-edge: transparent;
  }
}

.hills {
  position: absolute;
  inset-inline: 0;
  bottom: 0;
  width: 100%;
  height: 36%;

  path,
  .pines {
    transition: fill 0.8s;
  }

  .hill-far {
    fill: var(--hill-far);
  }

  .hill-near {
    fill: var(--hill-near);
  }

  .pines {
    fill: var(--pine);
  }
}

.back {
  position: absolute;
  top: 20px;
  inset-inline-start: 20px;
  z-index: 3;
  color: var(--ink);
}

.snow {
  position: absolute;
  inset: 0;
  z-index: 4;
  width: 100%;
  height: 100%;
  pointer-events: none;
}

// ---------------- 左侧文案 ----------------

.copy {
  position: absolute;
  top: 17%;
  inset-inline-start: clamp(40px, 6vw, 104px);
  z-index: 2;
  width: min(320px, 26vw);
  opacity: 0;
  transition: opacity 0.8s 0.5s;

  &.is-in {
    opacity: 1;
  }

  h1 {
    margin: 0 0 18px;
    font-size: clamp(40px, 4.6vw, 68px);
    font-weight: 700;
    line-height: 1.12;
    letter-spacing: -0.01em;
  }

  p {
    margin: 0 0 12px;
    font-size: 15px;
    line-height: 1.75;
    color: var(--ink-2);
    text-wrap: pretty;
  }

  .copy-status {
    color: var(--ink);
  }
}

.find {
  margin: 22px 0 18px;

  .find-result {
    min-height: 24px;
    margin: 6px 0 0;
    font-size: 13px;
  }
}

.people {
  opacity: 0;
  transition: opacity 0.8s 1.1s;

  &.is-in {
    opacity: 1;
  }
}

.post-text {
  padding: 10px 14px;
  font-size: 15px;
  background: var(--ant-color-fill-tertiary);
  border-radius: 8px;
}

// ---------------- 树 ----------------

.tree-anchor {
  position: absolute;
  bottom: 9%;
  left: 59%;
  z-index: 2;
  width: 0;
  transform-origin: 50% 100%;
}

.tree {
  --k: 1;

  position: absolute;
  bottom: 0;
  left: 0;
  display: flex;
  flex-direction: column;
  align-items: center;
  width: 640px;
  margin-inline-start: -320px;
  transform-origin: 50% 100%;

  &.is-shaking {
    animation: xmas-shake 0.7s ease-out;
  }
}

@keyframes xmas-shake {
  15% {
    transform: rotate(-1.8deg);
  }

  35% {
    transform: rotate(1.5deg);
  }

  55% {
    transform: rotate(-0.9deg);
  }

  75% {
    transform: rotate(0.5deg);
  }
}

.star {
  z-index: 1;
  height: 50px;
  margin-bottom: -2px;
  opacity: 0;
  transform: translateY(-16px) scale(0.6);
  transition:
    opacity 0.4s 0.95s,
    transform 0.5s 0.95s cubic-bezier(0.34, 1.56, 0.64, 1);

  :deep(.ant-rate) {
    font-size: 48px;
    line-height: 1;
    color: #ffc53d;
  }

  :deep(.ant-rate-star-second),
  :deep(.ant-rate-star-first) {
    color: var(--unlit);
    transition: color 0.5s;
  }

  &.is-on {
    filter: drop-shadow(0 0 14px rgba(255, 197, 61, 0.65));

    :deep(.ant-rate-star-second),
    :deep(.ant-rate-star-first) {
      color: #ffc53d;
    }
  }
}

.bough {
  position: relative;
  box-sizing: border-box;
  display: flex;
  gap: 12px;
  align-items: center;
  justify-content: center;
  width: calc(var(--w) * var(--k));
  height: 38px;
  padding-inline: calc(20px * var(--k));
  margin-bottom: 6px;
  color: #fff;
  background: var(--foliage);
  border-radius: 19px;
  opacity: 0;
  transform: translateY(-28px) scaleX(0.5);
  transition:
    opacity 0.3s,
    transform 0.55s cubic-bezier(0.34, 1.4, 0.64, 1),
    background 0.4s;
  transition-delay: calc(var(--i) * 65ms), calc(var(--i) * 65ms), 0s;

  &:nth-child(odd) {
    background: color-mix(in srgb, var(--foliage), #000 13%);
  }

  .grow {
    flex: 1;
    min-width: 0;
    margin: 0;
  }

  .inline {
    display: inline-flex;
  }

  .spread {
    display: flex;
    flex: 1;
    justify-content: space-evenly;
  }

  :deep(.ant-radio-wrapper),
  :deep(.ant-checkbox-wrapper) {
    margin-inline-end: 0;
    white-space: nowrap;
  }
}

.is-in {
  .star,
  .bough,
  .trunk {
    opacity: 1;
    transform: none;
  }
}

.version {
  margin: 0;
  font-variant-numeric: tabular-nums;
  color: #fff;
  background: rgba(0, 0, 0, 0.24);
}

.rate {
  font-size: 17px;

  :deep(.ant-rate-star:not(:last-child)) {
    margin-inline-end: 5px;
  }
}

.flake {
  font-size: 15px;
  line-height: 1;
}

.count {
  flex: 1;
  font-size: 15px;
  font-weight: 600;
  text-align: center;

  :deep(*) {
    font-size: 15px !important;
    font-variant-numeric: tabular-nums;
    line-height: 1.4 !important;
    color: #fff !important;
  }
}

// 左上角的返回按钮不被弹幕压住
.sky-band {
  --fade: 90px;
}

.say-label {
  margin-inline-start: -4px;
  font-size: 13px;
  white-space: nowrap;
}

.say {
  overflow: hidden;
  font-size: 13px;
  text-overflow: ellipsis;
  white-space: nowrap;

  b {
    margin-inline-end: 8px;
    font-weight: 600;
    color: #ffe9b8;
  }
}

.say-enter-active,
.say-leave-active {
  transition:
    opacity 0.25s,
    transform 0.25s;
}

.say-enter-from {
  opacity: 0;
  transform: translateY(8px);
}

.say-leave-to {
  opacity: 0;
  transform: translateY(-8px);
}

.pick {
  flex: none;
  width: 58px !important;
}

.ornament {
  position: absolute;
  top: 100%;
  width: 18px;
  padding-top: 7px;
  margin-inline: -2px;
  font-size: 16px;
  line-height: 1;
  text-align: center;
  cursor: default;
  transform-origin: 50% 0;

  // 挂绳
  &::before {
    position: absolute;
    top: 0;
    left: 50%;
    width: 1px;
    height: 8px;
    content: '';
    background: var(--ink-2);
  }

  &:hover {
    animation: xmas-swing 0.9s ease-out;
  }

  &.is-mine {
    animation: xmas-swing 1.6s ease-in-out infinite;
  }
}

@keyframes xmas-swing {
  25% {
    transform: rotate(16deg);
  }

  75% {
    transform: rotate(-16deg);
  }
}

.bulb {
  position: absolute;
  top: 50%;
  width: 14px;
  height: 14px;
  margin-top: -5px;
  background: var(--unlit);
  border-radius: 50%;
  transition: background 0.25s;

  &.is-left {
    left: -7px;
  }

  &.is-right {
    right: -7px;
  }

  &.is-on {
    background: var(--c);
    animation: xmas-twinkle 3.2s ease-in-out var(--d) infinite;
  }
}

.is-night .bulb.is-on {
  box-shadow: 0 0 14px 3px color-mix(in srgb, var(--c), transparent 45%);
}

@keyframes xmas-twinkle {
  50% {
    filter: brightness(0.72);
  }
}

.trunk {
  display: flex;
  flex-direction: column;
  gap: 3px;
  margin-top: -6px;
  opacity: 0;
  transition: opacity 0.3s;

  span {
    width: 76px;
    font-size: 12px;
    font-weight: 600;
    font-variant-numeric: tabular-nums;
    line-height: 22px;
    color: #ffe9d1;
    text-align: center;
    background: #7a4e35;
    border-radius: 5px;
  }
}

.gift-slot {
  position: absolute;
  bottom: -26px;
  left: 50%;
  z-index: 2;
  transform: translateX(calc(var(--x) * var(--gx, 1)));
}

.gift-enter-active {
  transition:
    opacity 0.25s,
    transform 0.45s cubic-bezier(0.34, 1.56, 0.64, 1);
}

.gift-leave-active {
  transition: opacity 0.2s;
}

.gift-enter-from {
  opacity: 0;
  transform: translateX(calc(var(--x) * var(--gx, 1))) translateY(-70px);
}

.gift-leave-to {
  opacity: 0;
}

// ---------------- 窄屏：文案在上，树在下 ----------------

.is-narrow {
  .sky-band {
    --fade: 0px;
  }

  .copy {
    top: 58px;
    inset-inline: 20px;
    width: auto;
    text-align: center;

    h1 {
      margin-bottom: 6px;
      font-size: 32px;
    }

    p {
      margin-bottom: 2px;
      font-size: 13px;
      line-height: 1.6;
    }
  }

  .find {
    max-width: 300px;
    margin: 8px auto 0;
  }

  .copy .copy-status {
    display: none;
  }

  .tree-anchor {
    bottom: 13%;
  }

  .tree-anchor {
    left: 50%;
  }
}

@media (max-width: 680px) {
  .tree {
    --k: 0.57;
  }

  .bough {
    gap: 8px;

    :deep(.ant-radio-wrapper),
    :deep(.ant-checkbox-wrapper) {
      font-size: 12px;
    }
  }

  .bough-12 {
    padding-inline: 8px;

    :deep(.ant-checkbox-label) {
      padding-inline: 5px 0;
    }
  }

  .gift-slot {
    --gx: 0.64;

    scale: 0.7;
    transform-origin: 0 100%;
  }

  .rate {
    font-size: 12px;

    :deep(.ant-rate-star:not(:last-child)) {
      margin-inline-end: 2px;
    }
  }

  .say {
    font-size: 12px;
  }

  .pick {
    width: 42px !important;

    :deep(.ant-select-suffix),
    :deep(.ant-select-arrow) {
      display: none;
    }
  }
}

@media (prefers-reduced-motion: reduce) {
  .bough,
  .star,
  .copy {
    transition: none;
  }

  .bulb.is-on,
  .tree.is-shaking {
    animation: none;
  }
}
</style>
