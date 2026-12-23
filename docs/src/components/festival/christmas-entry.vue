<script setup lang="ts">
import { computed } from 'vue'
import { currentHour } from '@/composables/season'
import { useComponentLocale } from '@/composables/use-locale'
import { getChristmasState } from './christmas'
import MiniTree from './mini-tree.vue'

const { t } = useComponentLocale({
  cn: { eve: '圣诞树亮到第 {n} 盏灯了，进来看看', day: '圣诞快乐，进来看看', label: '圣诞彩蛋' },
  en: { eve: 'Light {n} of 25 is on. Come in', day: 'Merry Christmas. Come in', label: 'Christmas easter egg' },
})
const state = computed(() => getChristmasState(currentHour.value))
const tooltip = computed(() => state.value.daysLeft ? t('eve').replace('{n}', `${state.value.lit}`) : t('day'))
</script>

<template>
  <a-tooltip v-if="state.active" :title="tooltip" destroy-on-hidden>
    <router-link to="/christmas" class="xmas-entry" :aria-label="t('label')">
      <MiniTree :tree="state.tree" :star-lit="state.lit >= 25" />
      <span>12.25</span>
    </router-link>
  </a-tooltip>
</template>

<style scoped lang="less">
.xmas-entry {
  display: inline-flex;
  flex: none;
  align-items: center;
  gap: 6px;
  height: 28px;
  margin-inline-start: 10px;
  padding-inline: 7px 9px;
  font-size: 12px;
  font-weight: 600;
  font-variant-numeric: tabular-nums;
  line-height: 1;
  color: var(--ant-color-text-secondary);
  border: 1px solid var(--ant-color-border-secondary);
  border-radius: 14px;
  transition:
    color 0.2s,
    border-color 0.2s;

  // 标题栏窄的时候只留小树，别挤到站点标题
  @media (max-width: 1360px) {
    padding-inline: 4px;
    border-color: transparent;

    span {
      display: none;
    }
  }

  // 手机标题栏已经满了，首页灯串本身就是入口
  @media (max-width: 480px) {
    display: none;
  }

  &:hover,
  &:focus-visible {
    color: var(--ant-color-text);
    border-color: var(--ant-color-text-quaternary);
  }
}
</style>
