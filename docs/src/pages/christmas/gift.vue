<script setup lang="ts">
/** 树下的礼物：从组件菜单里抽一个组件，新增的组件会自动进奖池 */
import { computed, ref } from 'vue'
import { covers } from '@/components/component-overview/covers'
import { seeded } from '@/components/festival/christmas'
import { localeStore } from '@/composables/local-store'
import { useComponentLocale } from '@/composables/use-locale'
import { componentLocales, components } from '@/config/menu/components'

const props = defineProps<{ year: number, index: number, dark: boolean, box: string, ribbon: string, w: number, h: number }>()

const { t } = useComponentLocale({
  cn: { got: '拆到一个组件', visit: '去看看', again: '再拆一个', open: '拆礼物' },
  en: { got: 'You unwrapped', visit: 'Open docs', again: 'Another one', open: 'Unwrap gift' },
})

const pool = components.flatMap(g => g.children ?? []).map(c => `${c.key}`).filter(k => componentLocales[k])
const draw = ref(0)
const key = computed(() => pool[Math.floor(seeded(props.year * 97 + props.index * 13 + draw.value * 7919) * pool.length)]!)
const name = computed(() => componentLocales[key.value]![localeStore.value])
const cover = computed(() => {
  const id = key.value.split('/').pop()!.replace(/-/g, '')
  const hit = Object.entries(covers).find(([k]) => k.toLowerCase() === id)?.[1]
  return props.dark ? hit?.coverDark : hit?.cover
})
</script>

<template>
  <a-popover trigger="click" placement="top">
    <template #content>
      <div class="gift-card">
        <img v-if="cover" :key="cover" :src="cover" alt="">
        <div class="gift-label">
          {{ t('got') }}
        </div>
        <div class="gift-name">
          {{ name }}
        </div>
        <a-flex gap="small">
          <router-link :to="key">
            <a-button type="primary" size="small">
              {{ t('visit') }}
            </a-button>
          </router-link>
          <a-button size="small" @click="draw++">
            {{ t('again') }}
          </a-button>
        </a-flex>
      </div>
    </template>
    <button type="button" class="gift" :aria-label="t('open')" :style="{ 'width': `${w}px`, 'height': `${h}px`, '--box': box, '--ribbon': ribbon }">
      <svg class="gift-bow" viewBox="0 0 28 14" width="28" height="14" aria-hidden="true">
        <path d="M14 12C8 12 3 9 4 5s7-3 10 7c3-10 9-11 10-7s-4 7-10 7z" />
      </svg>
      <span class="gift-lid" />
    </button>
  </a-popover>
</template>

<style scoped lang="less">
.gift {
  position: relative;
  padding: 0;
  cursor: pointer;
  background:
    linear-gradient(90deg, transparent calc(50% - 5px), var(--ribbon) 0 calc(50% + 5px), transparent 0), var(--box);
  border: 0;
  border-radius: 3px 3px 5px 5px;
  transition: transform 0.25s cubic-bezier(0.34, 1.56, 0.64, 1);

  &:hover {
    transform: translateY(-3px);

    .gift-lid {
      transform: translateY(-4px) rotate(-4deg);
    }

    .gift-bow {
      transform: translate(-50%, -5px) rotate(-4deg);
    }
  }

  &:focus-visible {
    outline: 2px solid #fff;
    outline-offset: 3px;
  }
}

.gift-lid {
  position: absolute;
  top: -2px;
  left: -4px;
  width: calc(100% + 8px);
  height: 13px;
  background:
    linear-gradient(90deg, transparent calc(50% - 5px), var(--ribbon) 0 calc(50% + 5px), transparent 0),
    color-mix(in srgb, var(--box), #fff 14%);
  border-radius: 3px;
  transform-origin: 0 100%;
  transition: transform 0.25s;
}

.gift-bow {
  position: absolute;
  top: -14px;
  left: 50%;
  fill: none;
  stroke: var(--ribbon);
  stroke-width: 3.4;
  stroke-linejoin: round;
  transform: translateX(-50%);
  transition: transform 0.25s;
}

.gift-card {
  width: 208px;

  img {
    display: block;
    width: 100%;
    height: 116px;
    margin-bottom: 10px;
    object-fit: contain;
  }
}

.gift-label {
  font-size: 12px;
  color: var(--ant-color-text-secondary);
}

.gift-name {
  margin: 2px 0 12px;
  font-size: 16px;
  font-weight: 600;
}
</style>
