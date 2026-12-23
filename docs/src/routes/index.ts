import { createRouter, createWebHistory } from 'vue-router'
import componentRoutes from '@/routes/components'
import demoRoutes from '@/routes/demos'
import { pagesRoutes } from '@/routes/pages'

function waitForHashTarget(targetId: string, timeout = 5000) {
  return new Promise<HTMLElement | null>((resolve) => {
    const root = document.body ?? document.documentElement
    const getTarget = () => document.getElementById(targetId)
    let observer: MutationObserver | null = null
    let timer: number | null = null

    const resolveWithCleanup = (element: HTMLElement | null) => {
      observer?.disconnect()

      if (timer !== null) {
        window.clearTimeout(timer)
        timer = null
      }

      resolve(element)
    }

    const initialTarget = getTarget()
    if (initialTarget) {
      return resolve(initialTarget)
    }

    if (root) {
      observer = new MutationObserver(() => {
        const element = getTarget()

        if (element) {
          resolveWithCleanup(element)
        }
      })

      observer.observe(root, {
        childList: true,
        subtree: true,
        attributes: true,
        attributeFilter: ['id'],
      })
    }

    timer = window.setTimeout(() => {
      const element = getTarget()

      if (element) {
        return resolveWithCleanup(element)
      }

      resolveWithCleanup(null)
    }, timeout)
  })
}

/** 连续若干帧位置不变，认为布局已稳定 */
async function waitForStablePosition(el: HTMLElement, frames = 3, timeout = 3000) {
  return new Promise<void>((resolve) => {
    let lastTop = el.getBoundingClientRect().top
    let stable = 0
    const start = performance.now()

    const tick = () => {
      const top = el.getBoundingClientRect().top
      if (Math.abs(top - lastTop) < 1) {
        stable += 1
        if (stable >= frames) {
          resolve()
          return
        }
      }
      else {
        stable = 0
        lastTop = top
      }
      if (performance.now() - start > timeout) {
        resolve()
        return
      }
      requestAnimationFrame(tick)
    }
    requestAnimationFrame(tick)
  })
}

export const router = createRouter({
  routes: [
    {
      path: '/root',
      name: 'ROOT_ROUTE',
      redirect: '/',
      component: () => import('@/layouts/base/root.vue'),
      children: [
        ...componentRoutes,
        ...pagesRoutes,
        // 兜底 404：未匹配路由时显示 404 页面，避免白屏
        {
          path: '/:pathMatch(.*)*',
          name: 'NOT_FOUND',
          component: () => import('@/pages/not-found/index.vue'),
        },
      ],
    },
    {
      path: '/~demos',
      redirect: '/~demos/affix-demo-basic',
      component: () => import('@/layouts/demo/index.vue'),
      children: demoRoutes,
    },
    // 1024 程序员节彩蛋：独立于 root 布局的全屏页
    {
      path: '/1024',
      component: () => import('@/pages/1024/index.vue'),
    },
    {
      path: '/1024-cn',
      component: () => import('@/pages/1024/index.vue'),
    },
    // 圣诞彩蛋
    {
      path: '/christmas',
      component: () => import('@/pages/christmas/index.vue'),
    },
    {
      path: '/christmas-cn',
      component: () => import('@/pages/christmas/index.vue'),
    },
    // 元旦彩蛋
    {
      path: '/new-year',
      component: () => import('@/pages/new-year/index.vue'),
    },
    {
      path: '/new-year-cn',
      component: () => import('@/pages/new-year/index.vue'),
    },
    // 七夕彩蛋已下线，旧链接回首页
    {
      path: '/qixi',
      redirect: '/',
    },
    {
      path: '/qixi-cn',
      redirect: '/',
    },
  ],
  history: createWebHistory(),
  async scrollBehavior(to, _from, savedPosition) {
    if (to.hash) {
      const targetId = decodeURIComponent(to.hash.slice(1))
      const element = await waitForHashTarget(targetId)
      if (!element)
        return { top: 0, left: 0 }

      await waitForStablePosition(element)

      const headerHeight = 70
      const rect = element.getBoundingClientRect()
      const scrollTop = window.pageYOffset || document.documentElement.scrollTop
      const targetTop = rect.top + scrollTop - headerHeight
      return {
        left: 0,
        top: Math.max(targetTop, headerHeight),
        behavior: 'instant',
      }
    }
    else if (savedPosition) {
      return {
        ...savedPosition,
        behavior: 'smooth',
      }
    }
    return { top: 0, left: 0 }
  },
})
