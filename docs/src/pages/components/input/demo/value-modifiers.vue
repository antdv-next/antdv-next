<docs lang="zh-CN">
使用 `v-model:value.trim.lazy` 在输入过程中保留草稿值，并在失焦或触发原生 change 时去除首尾空格。
</docs>

<docs lang="en-US">
Use `v-model:value.trim.lazy` to preserve draft values while typing and trim them on blur or native change.
</docs>

<script setup lang="ts">
import { ref } from 'vue'

const inputValue = ref('')
const textAreaValue = ref('')
</script>

<template>
  <a-input
    v-model:value.trim.lazy="inputValue"
    allow-clear
    placeholder="Type spaces at either end"
  />
  <br>
  <br>
  <a-textarea
    v-model:value.trim.lazy="textAreaValue"
    :rows="3"
    placeholder="TextArea also supports lazy trimming"
  />
</template>
