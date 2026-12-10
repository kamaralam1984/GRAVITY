import type { Metadata } from 'next'

export const metadata: Metadata = {
  title: 'Child Safety App | School Tracking & Geofencing — KVL Track',
  description:
    'Know when your child reaches school, leaves tuition, or enters unsafe zones. Real-time alerts, route history, and panic button for kids.',
  keywords: [
    'child safety app India',
    'school tracking app',
    'kids GPS tracker',
  ],
  openGraph: {
    title: 'Child Safety App | School Tracking & Geofencing — KVL Track',
    description:
      'Know when your child reaches school, leaves tuition, or enters unsafe zones. Real-time alerts, route history, and panic button for kids.',
    url: 'https://kvltrack.kvlbusinesssolutions.com/child-safety',
    siteName: 'KVL Track by KVL Business Solutions',
    images: [
      {
        url: 'https://kvltrack.kvlbusinesssolutions.com/og-image.svg',
        width: 1200,
        height: 630,
        alt: 'KVL Track Child Safety App',
      },
    ],
    locale: 'en_IN',
    type: 'website',
  },
  twitter: {
    card: 'summary_large_image',
    title: 'Child Safety App | School Tracking & Geofencing — KVL Track',
    description:
      'Know when your child reaches school, leaves tuition, or enters unsafe zones. Real-time alerts, route history, and panic button for kids.',
    images: ['https://kvltrack.kvlbusinesssolutions.com/og-image.svg'],
    creator: '@kvlbusinesssolutions',
  },
  alternates: { canonical: 'https://kvltrack.kvlbusinesssolutions.com/child-safety' },
}

export default function Layout({ children }: { children: React.ReactNode }) {
  return <>{children}</>
}
