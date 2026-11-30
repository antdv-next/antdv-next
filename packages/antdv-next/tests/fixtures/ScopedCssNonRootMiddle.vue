<script setup lang="ts">
import type { Component } from 'vue'

defineProps<{
  component: Component
  componentProps?: Record<string, any>
}>()
</script>

<template>
  <div class="scoped-middle">
    <span />
    <component :is="component" v-bind="componentProps">
      <slot />
    </component>
  </div>
</template>
