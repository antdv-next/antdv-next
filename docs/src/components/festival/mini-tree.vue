<script setup lang="ts">
/** 彩蛋的小标志：和彩蛋页同一棵树的缩略版 */
defineProps<{ tree: string, starLit: boolean }>()
</script>

<template>
  <svg viewBox="0 0 18 20" width="18" height="20" aria-hidden="true">
    <circle cx="9" cy="2" r="1.9" :fill="starLit ? '#faad14' : 'none'" :stroke="starLit ? '#faad14' : 'currentColor'" stroke-width="0.9" />
    <g :fill="tree">
      <rect x="6" y="5" width="6" height="3.2" rx="1.6" />
      <rect x="3.5" y="9" width="11" height="3.2" rx="1.6" />
      <rect x="1" y="13" width="16" height="3.2" rx="1.6" />
    </g>
    <rect x="7.5" y="17" width="3" height="3" rx="0.8" fill="#a0714f" />
  </svg>
</template>
