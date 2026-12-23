<script setup lang="ts">
/** 标题栏小标签：12/31 倒计时，1/1 起显示新年份，点进元旦页。 */
import { computed } from 'vue'
import { localeStore } from '@/composables/local-store'
import { getNewYear, now, season } from '@/composables/season'
import { fill, TEXT } from '@/pages/new-year/lines'

const active = computed(() => season.value === 'newYear')
const year = computed(() => getNewYear(now.value))
const eve = computed(() => now.value.getMonth() === 11)
const left = computed(() => {
  const s = Math.max(0, Math.ceil((new Date(year.value, 0, 1).getTime() - now.value.getTime()) / 1000))
  return [s / 3600, (s / 60) % 60, s % 60].map(n => `${Math.floor(n)}`.padStart(2, '0')).join(':')
})
const tooltip = computed(() => {
  const t = TEXT[localeStore.value.startsWith('zh') ? 'cn' : 'en']
  return fill(eve.value ? t.entryEve : t.entryDay, { year: year.value, old: year.value - 1 })
})
</script>

<template>
  <a-tooltip v-if="active" :title="tooltip" destroy-on-hidden>
    <router-link to="/new-year" class="ny-entry" :aria-label="tooltip">
      <svg viewBox="0 0 16 16" width="15" height="15" aria-hidden="true">
        <path v-for="i in 8" :key="i" d="M8 5.2V1.6" :transform="`rotate(${i * 45} 8 8)`" :stroke="['#f5222d', '#fa8c16', '#1677ff', '#eb2f96'][i % 4]" stroke-width="1.7" stroke-linecap="round" />
      </svg>
      <span>{{ eve ? left : year }}</span>
    </router-link>
  </a-tooltip>
</template>

<style scoped lang="less">
.ny-entry {
  display: inline-flex;
  flex: none;
  gap: 6px;
  align-items: center;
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

  // 和圣诞入口一致：标题栏窄时只留图标，手机上不显示
  @media (max-width: 1360px) {
    padding-inline: 4px;
    border-color: transparent;

    span {
      display: none;
    }
  }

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
