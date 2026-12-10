'use client'

import { useEffect, useState } from 'react'
import { usePathname } from 'next/navigation'

// Install-as-app support: registers the service worker on every page and, on phones, offers
// "Install app" (Android/Chrome) or the Add-to-Home-Screen steps (iPhone/Safari).

type BIPEvent = Event & { prompt: () => Promise<void>; userChoice: Promise<{ outcome: 'accepted' | 'dismissed' }> }

const DISMISS_KEY = 'kvl_install_dismissed_at'
const DISMISS_DAYS = 7
const HIDE_ON = ['/super-admin', '/admin', '/moderator']

function isStandalone() {
  return window.matchMedia('(display-mode: standalone)').matches || (navigator as any).standalone === true
}

function recentlyDismissed() {
  try {
    const t = Number(localStorage.getItem(DISMISS_KEY) || 0)
    return Date.now() - t < DISMISS_DAYS * 86400000
  } catch { return false }
}

export default function PwaSetup() {
  const pathname = usePathname() || '/'
  const [deferred, setDeferred] = useState<BIPEvent | null>(null)
  const [ios, setIos] = useState(false)
  const [open, setOpen] = useState(false)

  useEffect(() => {
    if ('serviceWorker' in navigator) {
      navigator.serviceWorker.register('/sw.js').catch(() => {})
    }
    const standalone = isStandalone()
    document.documentElement.classList.toggle('pwa-standalone', standalone)
    if (standalone) return

    const quiet = recentlyDismissed()   // banner stays hidden, but "Download" buttons can still install
    const onPrompt = (e: Event) => { e.preventDefault(); setDeferred(e as BIPEvent); if (!quiet) setOpen(true) }
    const onInstalled = () => { setOpen(false); setDeferred(null) }
    window.addEventListener('beforeinstallprompt', onPrompt)
    window.addEventListener('appinstalled', onInstalled)

    const ua = navigator.userAgent
    const isIos = /iphone|ipad|ipod/i.test(ua) && !/crios|fxios|edgios/i.test(ua)
    let t: ReturnType<typeof setTimeout> | undefined
    if (isIos) { setIos(true); if (!quiet) t = setTimeout(() => setOpen(true), 4000) }
    return () => {
      if (t) clearTimeout(t)
      window.removeEventListener('beforeinstallprompt', onPrompt)
      window.removeEventListener('appinstalled', onInstalled)
    }
  }, [])

  // "Download Free" / store buttons link to #download: on phones, install the web app instead
  useEffect(() => {
    const onClick = (e: MouseEvent) => {
      const a = (e.target as HTMLElement)?.closest?.('a[href$="#download"]')
      if (!a || isStandalone()) return
      if (deferred) { e.preventDefault(); install(); return }
      if (ios) { e.preventDefault(); setOpen(true) }
    }
    document.addEventListener('click', onClick)
    return () => document.removeEventListener('click', onClick)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [deferred, ios])

  const dismiss = () => {
    setOpen(false)
    try { localStorage.setItem(DISMISS_KEY, String(Date.now())) } catch {}
  }

  const install = async () => {
    if (!deferred) return
    await deferred.prompt()
    const choice = await deferred.userChoice.catch(() => null)
    setDeferred(null)
    if (choice?.outcome === 'accepted') setOpen(false); else dismiss()
  }

  if (!open || HIDE_ON.some((p) => pathname.startsWith(p))) return null
  if (!ios && !deferred) return null

  return (
    <div
      role="dialog"
      aria-label="Install KVL Track"
      style={{
        position: 'fixed', left: 12, right: 12, zIndex: 9998,
        top: 'calc(72px + env(safe-area-inset-top))',   // under the header: never covers the SOS button or the bottom tab bar
        maxWidth: 460, margin: '0 auto',
        display: 'flex', alignItems: 'center', gap: 12, padding: '12px 14px',
        borderRadius: 16, background: 'rgba(17,20,28,0.97)', color: '#F5F1E8',
        border: '1px solid rgba(212,168,83,0.45)', boxShadow: '0 10px 30px rgba(0,0,0,0.45)',
        backdropFilter: 'blur(10px)', WebkitBackdropFilter: 'blur(10px)',
        fontSize: 14, lineHeight: 1.35,
      }}
    >
      <img src="/icons/icon-192x192.png" alt="" width={44} height={44} style={{ borderRadius: 10, flexShrink: 0 }} />
      <div style={{ flex: 1, minWidth: 0 }}>
        <div style={{ fontWeight: 700 }}>Install KVL Track app</div>
        {ios ? (
          <div style={{ opacity: 0.8, fontSize: 12.5 }}>
            Tap <b>Share</b> <span aria-hidden>⎋</span> then <b>Add to Home Screen</b>
          </div>
        ) : (
          <div style={{ opacity: 0.8, fontSize: 12.5 }}>Full-screen, opens from your home screen</div>
        )}
      </div>
      {!ios && (
        <button
          onClick={install}
          style={{ flexShrink: 0, padding: '9px 14px', borderRadius: 10, border: 0, fontWeight: 700, fontSize: 13.5,
                   background: 'linear-gradient(135deg,#F3D38A,#D4A853)', color: '#11141C', cursor: 'pointer' }}
        >
          Install
        </button>
      )}
      <button
        onClick={dismiss}
        aria-label="Close"
        style={{ flexShrink: 0, width: 32, height: 32, borderRadius: 8, border: 0, background: 'transparent',
                 color: '#F5F1E8', opacity: 0.7, fontSize: 20, lineHeight: 1, cursor: 'pointer' }}
      >
        ×
      </button>
    </div>
  )
}
