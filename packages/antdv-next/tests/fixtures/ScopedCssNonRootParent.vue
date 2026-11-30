<script setup lang="ts">
import type { Component } from 'vue'
import ScopedCssNonRootMiddle from './ScopedCssNonRootMiddle.vue'

defineProps<{
  component: Component
  componentProps?: Record<string, any>
}>()
</script>

<template>
  <ScopedCssNonRootMiddle
    :component="component"
    :component-props="componentProps"
    class="scoped-target"
  >
    <slot />
  </ScopedCssNonRootMiddle>
</template>

<style scoped>
.scoped-target {
  width: 137px;
}
</style>
