import { AppStateProvider, useAppState } from './state/AppState'
import TopBar from './components/TopBar'
import RedactScreen from './screens/RedactScreen'
import RestoreScreen from './screens/RestoreScreen'
import BenchmarkScreen from './screens/BenchmarkScreen'
import HowScreen from './screens/HowScreen'

function Screen() {
  const { route } = useAppState()
  if (route === 'redact') return <RedactScreen />
  if (route === 'restore') return <RestoreScreen />
  if (route === 'benchmark') return <BenchmarkScreen />
  return <HowScreen />
}

function Content() {
  const { route } = useAppState()
  return (
    <main className="page">
      <section className="panel" data-testid="panel" data-route={route} key={route}>
        <Screen />
      </section>
    </main>
  )
}

export default function App() {
  return (
    <AppStateProvider>
      <TopBar />
      <Content />
    </AppStateProvider>
  )
}
