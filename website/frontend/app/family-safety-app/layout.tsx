import type { Metadata } from 'next'

export const metadata: Metadata = {
  title: 'Best Family Safety App 2024 — KVL Track | GPS, SOS & AI Protection',
  description:
    'Download the #1 family safety app. Real-time GPS tracking, instant SOS alerts, geofencing, AI Guardian protection. Free to start.',
  keywords: [
    'family safety app',
    'best family safety app',
    'family protection app',
    'family tracking app 2024',
  ],
  openGraph: {
    title: 'Best Family Safety App 2024 — KVL Track | GPS, SOS & AI Protection',
    description:
      'Download the #1 family safety app. Real-time GPS tracking, instant SOS alerts, geofencing, AI Guardian protection. Free to start.',
    url: 'https://kvltrack.kvlbusinesssolutions.com/family-safety-app',
    siteName: 'KVL Track by KVL Business Solutions',
    images: [
      {
        url: 'https://kvltrack.kvlbusinesssolutions.com/og-image.svg',
        width: 1200,
        height: 630,
        alt: 'Best Family Safety App — KVL Track',
      },
    ],
    locale: 'en_IN',
    type: 'website',
  },
  twitter: {
    card: 'summary_large_image',
    title: 'Best Family Safety App 2024 — KVL Track | GPS, SOS & AI Protection',
    description:
      'Download the #1 family safety app. Real-time GPS tracking, instant SOS alerts, geofencing, AI Guardian protection. Free to start.',
    images: ['https://kvltrack.kvlbusinesssolutions.com/og-image.svg'],
    creator: '@kvlbusinesssolutions',
  },
  alternates: { canonical: 'https://kvltrack.kvlbusinesssolutions.com/family-safety-app' },
}

export default function Layout({ children }: { children: React.ReactNode }) {
  return <>{children}</>
}
