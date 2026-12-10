import type { Metadata } from 'next'

export const metadata: Metadata = {
  title: 'Family Locator App — KVL Track | Find Any Family Member Instantly',
  description:
    "Find any family member's real-time location instantly with KVL Track Family Locator. Live GPS location for your whole family.",
  keywords: [
    'family locator app',
    'find my family app',
    'family location tracker',
    'family finder app',
  ],
  openGraph: {
    title: 'Family Locator App — KVL Track | Find Any Family Member Instantly',
    description:
      "Find any family member's real-time location instantly with KVL Track Family Locator. Live GPS location for your whole family.",
    url: 'https://kvltrack.kvlbusinesssolutions.com/family-locator-app',
    siteName: 'KVL Track by KVL Business Solutions',
    images: [
      {
        url: 'https://kvltrack.kvlbusinesssolutions.com/og-image.svg',
        width: 1200,
        height: 630,
        alt: 'Family Locator App — KVL Track',
      },
    ],
    locale: 'en_IN',
    type: 'website',
  },
  twitter: {
    card: 'summary_large_image',
    title: 'Family Locator App — KVL Track | Find Any Family Member Instantly',
    description:
      "Find any family member's real-time location instantly with KVL Track Family Locator. Live GPS location for your whole family.",
    images: ['https://kvltrack.kvlbusinesssolutions.com/og-image.svg'],
    creator: '@kvlbusinesssolutions',
  },
  alternates: { canonical: 'https://kvltrack.kvlbusinesssolutions.com/family-locator-app' },
}

export default function Layout({ children }: { children: React.ReactNode }) {
  return <>{children}</>
}
