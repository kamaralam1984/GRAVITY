'use client'

import { useEffect, useState } from 'react'

// Real unread-notification count for the signed-in user (replaces hard-coded badge numbers).
// Uses /api/notifications/ (nginx sends /api/* straight to the backend, avoiding a trailing-slash redirect loop).
export function useUnreadNotifications(pollMs = 60000): number {
  const [count, setCount] = useState(0)
  useEffect(() => {
    let stop = false
    const load = () => {
      const token = localStorage.getItem('gv_token')
      if (!token) return
      fetch('/api/notifications/', { headers: { Authorization: 'Bearer ' + token }, cache: 'no-store' })
        .then(r => (r.ok ? r.json() : []))
        .then((list: Array<{ read?: boolean }>) => { if (!stop) setCount(Array.isArray(list) ? list.filter(n => !n.read).length : 0) })
        .catch(() => {})
    }
    load()
    const t = setInterval(load, pollMs)
    return () => { stop = true; clearInterval(t) }
  }, [pollMs])
  return count
}
