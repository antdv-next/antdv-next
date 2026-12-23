import antd from 'antdv-next'
import { createPinia } from 'pinia'
import { createApp, defineAsyncComponent } from 'vue'
import DocHeading from '@/components/docs/heading.vue'
import { season } from '@/composables/season'
import { printCoderDayConsoleEgg } from '@/pages/1024/egg'
import { router } from '@/routes'
import { setupRouterGuard } from '@/routes/guard'
import App from './App.vue'
import CodeDemo from './components/code-demo'
import ComponentOverview from './components/component-overview/index.vue'
import IconSearch from './components/icon-search/index.vue'
import InstallDependencies from './components/install-dependencies/index.vue'
import StackBlitz from './components/stackblitz/index.vue'
import ComponentTokenTable from './components/token/component-token-table.vue'
import TokenTable from './components/token/token-table.vue'
import './assets/styles/index.css'
import 'antd.css'
import 'uno.css'

const app = createApp(App)
app.use(router)
app.use(antd)
setupRouterGuard(router)
app.use(CodeDemo)
app.component('DocHeading', DocHeading)
app.component('ComponentOverview', ComponentOverview)
app.component('ComponentTokenTable', ComponentTokenTable)
app.component('InstallDependencies', InstallDependencies)
app.component('IconSearch', IconSearch)
app.component('stackblitz', StackBlitz)
app.component('TokenTable', TokenTable)
// 仅博客文章使用，按需加载，不进入首屏包
app.component('VaneAgents', defineAsyncComponent(() => import('./components/vane-agents/index.vue')))
app.use(createPinia())

if ('scrollRestoration' in history) {
  history.scrollRestoration = 'manual'
}

printCoderDayConsoleEgg()
if (season.value === 'christmas')
  import('@/pages/christmas/egg').then(m => m.printChristmasConsoleEgg())

app.mount('#app')
