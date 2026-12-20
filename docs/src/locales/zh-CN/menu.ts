const menuLocales = {
  header: {
    docs: {
      vue: '研发',
    },
    components: '组件',
    blog: '博客',
    pro: '扩展',
    resources: '资源',
    sponsor: '赞助',
    playground: 'Playground',
    mobile: '移动端',
    mirror: '国内镜像',
  },

  docs: {
    vue: {
      introduce: '介绍',
      use: '如何使用',
      gettingStarted: '快速上手',
      ai: 'AI',
      llms: 'LLMs.txt',
      skills: 'Skills',
      cli: 'CLI',
      mcp: 'MCP Server',
      forAgents: 'For Agents',
      designMd: 'Design.md',
      nuxt: 'Nuxt',
      advancedUse: '进阶使用',
      secondaryDevelopment: '二次开发',
      unocss: 'UnoCSS',
      tailwindcss: 'Tailwind CSS',
      customizeTheme: '定制主题',
      compatibleStyle: '样式兼容',
      i18n: '国际化',
      commonProps: '通用属性',
      migration: '迁移',
      migrationAntdvNext: '从 Antdv 迁移到 Antdv Next',
      other: '其他',
      awesome: '社区生态',
      contributing: '贡献指南',
      faq: '常见问题',
    },
  },

  blog: {
    vane: 'Vane 发布',
    antdvNextMobile: 'Antdv Next Mobile 发布',
    antdvNextRelease: 'Antdv Next 1.0 发布',
  },
} as const

export default menuLocales

type DeepStringLeaves<T>
  = T extends string ? string
    : T extends Record<PropertyKey, any>
      ? { [K in keyof T]: DeepStringLeaves<T[K]> }
      : never

export type Menu = DeepStringLeaves<typeof menuLocales>
