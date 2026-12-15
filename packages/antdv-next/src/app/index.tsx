import type { AppProps, AppRef } from './App'
import App_ from './App'
import useApp from './useApp'

export type { AppProps, AppRef }

type CompoundedComponent = typeof App_ & {
  useApp: typeof useApp
}

const App = App_ as CompoundedComponent

App.useApp = useApp

export default App as typeof App_ & {
  useApp: typeof useApp
}
