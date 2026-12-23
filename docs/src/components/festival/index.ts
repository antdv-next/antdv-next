/** 节日彩蛋挂在全站的部分：都按需加载，不在节日里的访客不会下载 */
import { defineAsyncComponent } from 'vue'

export const ChristmasEntry = defineAsyncComponent(() => import('./christmas-entry.vue'))
export const ChristmasLights = defineAsyncComponent(() => import('./christmas-lights.vue'))
export const FestivalSky = defineAsyncComponent(() => import('./sky.vue'))
export const NewYearEntry = defineAsyncComponent(() => import('./new-year-entry.vue'))
export const NewYearFireworks = defineAsyncComponent(() => import('./fireworks.vue'))
