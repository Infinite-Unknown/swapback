import { AppStateProvider, useAppState } from './state/AppState'
import TopBar from './components/TopBar'

function Content() {
  const { route } = useAppState()
  return (
    <main className="page">
      <section className="panel" data-testid="panel" data-route={route} key={route}>
        <p className="empty">{route}</p>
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
