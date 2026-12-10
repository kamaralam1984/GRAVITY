import Link from 'next/link'
import Navbar from '@/components/layout/Navbar'
import Footer from '@/components/layout/Footer'

// Honest placeholder: the previous version of this page showed invented stories/coverage
// (including real organisations' names). Real content goes here once it exists.
export const metadata = { title: 'Press', description: 'KVL Track by KVL Business Solutions is a family safety platform built in India.' }

export default function Page() {
  return (
    <main style={{ minHeight: '100vh', background: 'var(--bg)', color: 'var(--text-primary)' }}>
      <Navbar />
      <section style={{ maxWidth: 760, margin: '0 auto', padding: '140px 20px 80px', textAlign: 'center' }}>
        <h1 style={{ fontSize: 'clamp(28px, 5vw, 44px)', fontWeight: 800, marginBottom: 16 }}>Press</h1>
        <p style={{ fontSize: 17, lineHeight: 1.6, color: 'var(--text-secondary, rgba(255,255,255,0.7))', marginBottom: 12 }}>KVL Track by KVL Business Solutions is a family safety platform built in India.</p>
        <p style={{ fontSize: 15, lineHeight: 1.6, color: 'var(--text-muted, rgba(255,255,255,0.55))', marginBottom: 32 }}>We have no press coverage to list yet. For media enquiries, logos or product screenshots, please contact us.</p>
        <div style={{ display: 'flex', gap: 12, justifyContent: 'center', flexWrap: 'wrap' }}>
          <Link href="/contact" style={{ padding: '12px 22px', borderRadius: 12, background: 'linear-gradient(135deg,#F3D38A,#D4A853)', color: '#11141C', fontWeight: 700, textDecoration: 'none' }}>Contact us</Link>
          <Link href="/" style={{ padding: '12px 22px', borderRadius: 12, border: '1px solid rgba(212,168,83,0.5)', color: 'inherit', fontWeight: 600, textDecoration: 'none' }}>Back to home</Link>
        </div>
      </section>
      <Footer />
    </main>
  )
}
