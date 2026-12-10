'use client'

// Start screen of the installed app (manifest start_url): send the user straight to their own screen,
// the same way the login page does, instead of the marketing homepage.
import { useEffect } from 'react'
import { getToken, getUser } from '@/lib/auth'

const ADMIN_HOME: Record<string, string> = { super_admin: '/super-admin', admin: '/admin', moderator: '/moderator' }

export default function AppStart() {
  useEffect(() => {
    const go = (to: string) => window.location.replace(to)
    const token = getToken()
    const user = getUser() as any
    if (!token || !user) return go('/login')
    if (ADMIN_HOME[user.role]) return go(ADMIN_HOME[user.role])

    // regular user: check the family role fresh (it can change), fall back to what was stored at login
    fetch('/families/my', { headers: { Authorization: `Bearer ${token}` } })
      .then(async (r) => {
        if (r.status === 401) return go('/login')
        const fams = r.ok ? await r.json() : []
        if (!Array.isArray(fams) || fams.length === 0) return go('/choose-dashboard')
        return go(fams[0].role === 'child' ? '/child' : '/parent')
      })
      .catch(() => go(user.family_role === 'child' ? '/child' : '/parent'))
  }, [])

  return (
    <div style={{ minHeight: '100vh', display: 'flex', alignItems: 'center', justifyContent: 'center', background: '#0B0D13' }}>
      <img src="/icons/icon-192x192.png" alt="KVL Track" width={88} height={88} style={{ borderRadius: 22, opacity: 0.95 }} />
    </div>
  )
}
