import { AppStateProvider, useAppState } from './state/AppState'
import TopBar from './components/TopBar'
import RedactScreen from './screens/RedactScreen'
import RestoreScreen from './screens/RestoreScreen'

function Content() {
  const { route } = useAppState()
  return (
    <main className="page">
      <section className="panel" data-testid="panel" data-route={route} key={route}>
        {route === 'redact' ? (
          <RedactScreen />
        ) : route === 'restore' ? (
          <RestoreScreen />
        ) : (
          <p className="empty">{route}</p>
        )}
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
