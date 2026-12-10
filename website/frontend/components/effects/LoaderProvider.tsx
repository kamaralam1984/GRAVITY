'use client'

import { createContext, useContext, useState, useEffect, useCallback, useRef } from 'react'
import { usePathname } from 'next/navigation'
import dynamic from 'next/dynamic'

const KVLTrackLoader = dynamic(() => import('./KVLTrackLoader'), { ssr: false })

interface LoaderCtx {
  show: () => void
  hide: () => void
}

const Ctx = createContext<LoaderCtx>({ show: () => {}, hide: () => {} })

export const useLoader = () => useContext(Ctx)

const INITIAL_MS = 1400  // splash on the first page load of a browser/app session
const REPEAT_MS  = 0     // later full page loads in the same session: no splash (app-like)
const NAV_MS     = 0     // client-side route changes: no flash (0 = disabled)
const SEEN_KEY   = 'kvl_splash_seen'

export default function LoaderProvider({ children }: { children: React.ReactNode }) {
  const [visible, setVisible]   = useState(true)
  const pathname                = usePathname()
  const prevPath                = useRef(pathname)
  const initialDone             = useRef(false)
  const timer                   = useRef<ReturnType<typeof setTimeout> | null>(null)

  const clearTimer = () => {
    if (timer.current) { clearTimeout(timer.current); timer.current = null }
  }

  // Initial page load – show for INITIAL_MS
  useEffect(() => {
    let seen = false
    try { seen = sessionStorage.getItem(SEEN_KEY) === '1'; sessionStorage.setItem(SEEN_KEY, '1') } catch {}
    const ms = seen ? REPEAT_MS : INITIAL_MS
    const done = () => { setVisible(false); initialDone.current = true }
    if (ms <= 0) { done(); return }
    timer.current = setTimeout(done, ms)
    return clearTimer
  }, [])

  // Route change – brief flash (disabled when NAV_MS is 0)
  useEffect(() => {
    if (!initialDone.current)       return
    if (pathname === prevPath.current) return
    prevPath.current = pathname
    if (NAV_MS <= 0) return
    setVisible(true)
    clearTimer()
    timer.current = setTimeout(() => setVisible(false), NAV_MS)
    return clearTimer
  }, [pathname])

  const show = useCallback(() => { clearTimer(); setVisible(true) }, [])
  const hide = useCallback(() => { clearTimer(); setVisible(false) }, [])

  return (
    <Ctx.Provider value={{ show, hide }}>
      <KVLTrackLoader isVisible={visible} />
      {children}
    </Ctx.Provider>
  )
}
