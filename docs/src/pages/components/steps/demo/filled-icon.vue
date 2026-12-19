<docs lang="zh-CN">
填充样式下，自定义图标在点状和内联步骤条中保持可见。
</docs>

<docs lang="en-US">
Custom icons stay visible in dot and inline steps with the filled variant.
</docs>

<script setup lang="ts">
import type { StepsProps } from 'antdv-next'
import { ClockCircleOutlined } from '@antdv-next/icons'
import { h, ref } from 'vue'

const current = ref(1)

const items: StepsProps['items'] = [
  { title: 'Start' },
  { title: 'Review', icon: h(ClockCircleOutlined) },
  { title: 'Done' },
]

const iconRender: StepsProps['iconRender'] = ({ oriNode }) => h('div', null, [oriNode])
</script>

<template>
  <a-flex vertical gap="medium">
    <a-steps v-model:current="current" variant="filled" type="dot" :items="items" :icon-render="iconRender" />
    <a-flex wrap gap="large">
      <a-steps v-model:current="current" variant="filled" type="inline" :items="items" :icon-render="iconRender" />
      <a-steps v-model:current="current" variant="outlined" type="inline" :items="items" :icon-render="iconRender" />
    </a-flex>
  </a-flex>
</template>
