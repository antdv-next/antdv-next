const menuLocales = {
  header: {
    docs: {
      vue: 'Development',
    },
    components: 'Components',
    blog: 'Blog',
    pro: 'Extra',
    resources: 'Resources',
    sponsor: 'Sponsor',
    playground: 'Playground',
    mobile: 'Mobile',
    mirror: 'Mirror',
  },

  docs: {
    vue: {
      introduce: 'Ant Design of Vue',
      use: 'How to Use',
      gettingStarted: 'Getting Started',
      ai: 'AI',
      llms: 'LLMs.txt',
      skills: 'Skills',
      cli: 'CLI',
      mcp: 'MCP Server',
      forAgents: 'For Agents',
      designMd: 'Design.md',
      nuxt: 'Nuxt',
      advancedUse: 'Advanced Usage',
      secondaryDevelopment: 'Secondary Development',
      unocss: 'UnoCSS',
      tailwindcss: 'Tailwind CSS',
      customizeTheme: 'Customize Theme',
      compatibleStyle: 'Compatible Style',
      i18n: 'I18n',
      commonProps: 'Common Props',
      migration: 'Migration',
      migrationAntdvNext: 'Migrating from Antdv to Antdv Next',
      other: 'Others',
      awesome: 'Awesome',
      contributing: 'Contributing',
      faq: 'FAQ',
    },
  },

  blog: {
    vane: 'Introducing Vane',
    antdvNextMobile: 'Introducing Antdv Next Mobile',
    antdvNextRelease: 'Antdv Next 1.0 Released',
  },
} as const

export default menuLocales

type DeepStringLeaves<T>
  = T extends string ? string
    : T extends Record<PropertyKey, any>
      ? { [K in keyof T]: DeepStringLeaves<T[K]> }
      : never

export type Menu = DeepStringLeaves<typeof menuLocales>
