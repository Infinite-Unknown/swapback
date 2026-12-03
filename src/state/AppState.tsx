import { createContext, useContext, useEffect, useRef, useState } from 'react'
import type { ReactNode } from 'react'
import { flushSync } from 'react-dom'
import type { Span } from '../core/types'
import { SwapSession } from '../core/session'
import type { RedactResult } from '../core/session'
import { modelClient } from '../model/client'
import type { ModelState } from '../model/client'

export type Route = 'redact' | 'restore' | 'benchmark' | 'how'

export interface Redaction {
  text: string
  spans: Span[]
  result: RedactResult
  modelUsed: boolean
  ms: number
}

interface AppStateValue {
  route: Route
  go: (route: Route) => void
  model: ModelState
  session: SwapSession
  input: string
  setInput: (s: string) => void
  redaction: Redaction | null
  setRedaction: (r: Redaction | null) => void
  kept: Set<string>
  setKept: (k: Set<string>) => void
  reply: string
  setReply: (s: string) => void
}

const ROUTES: Route[] = ['redact', 'restore', 'benchmark', 'how']

function routeFromHash(): Route {
  const h = window.location.hash.replace(/^#\/?/, '')
  return (ROUTES as string[]).includes(h) ? (h as Route) : 'redact'
}

const Ctx = createContext<AppStateValue | null>(null)

export function AppStateProvider({ children }: { children: ReactNode }) {
  const [route, setRoute] = useState<Route>(routeFromHash)
  const [model, setModel] = useState<ModelState>(modelClient.state)
  const sessionRef = useRef<SwapSession>(new SwapSession())
  const [input, setInput] = useState('')
  const [redaction, setRedaction] = useState<Redaction | null>(null)
  const [kept, setKept] = useState<Set<string>>(new Set())
  const [reply, setReply] = useState('')

  useEffect(() => {
    const onHash = () => setRoute(routeFromHash())
    window.addEventListener('hashchange', onHash)
    return () => window.removeEventListener('hashchange', onHash)
  }, [])

  useEffect(() => {
    const unsub = modelClient.subscribe(setModel)
    modelClient.load()
    setModel(modelClient.state)
    return unsub
  }, [])

  const value: AppStateValue = {
    route,
    go: (r) => {
      flushSync(() => setRoute(r))
      window.location.hash = '#/' + r
    },
    model,
    session: sessionRef.current,
    input,
    setInput,
    redaction,
    setRedaction,
    kept,
    setKept,
    reply,
    setReply,
  }
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>
}

export function useAppState(): AppStateValue {
  const v = useContext(Ctx)
  if (!v) throw new Error('useAppState must be used inside AppStateProvider')
  return v
}
