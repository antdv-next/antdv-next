<docs lang="zh-CN">
设置 `:rows="1"` 时仍可输入多行文本。要让输入框随内容增高，可设置 `autoSize`。试着输入五行文本，本例中的输入框会增高到四行，之后可在框内滚动。
</docs>

<docs lang="en-US">
Even with `:rows="1"`, you can enter multiple lines of text. Use `autoSize` to let the input grow with its content. Try entering five lines in this example. The input grows to four rows, then scrolls.
</docs>

<script setup lang="ts">
import type { MentionsProps } from 'antdv-next'

const options: MentionsProps['options'] = [
  {
    value: 'afc163',
    label: 'afc163',
  },
  {
    value: 'zombieJ',
    label: 'zombieJ',
  },
  {
    value: 'yesmeck',
    label: 'yesmeck',
  },
]
</script>

<template>
  <a-mentions :auto-size="{ minRows: 1, maxRows: 4 }" style="width: 100%" :options="options" />
</template>
