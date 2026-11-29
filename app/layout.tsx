import { Analytics } from '@vercel/analytics/next'
import type { Metadata, Viewport } from 'next'
import './globals.css'
import { RoomBondProvider } from '@/components/room-bond-provider'
import { RoomBondShell } from '@/components/room-bond-shell'

export const metadata: Metadata = {
  title: 'RoomBond — Presidency University Room Booking',
  description: 'Presidency University, Gulshan campus-এর রুম খুঁজুন, বুক করুন এবং নির্ভরযোগ্যভাবে ব্যবহার করুন।',
  generator: 'v0.app',
  icons: {
    icon: [
      {
        url: '/icon-light-32x32.png',
        media: '(prefers-color-scheme: light)',
      },
      {
        url: '/icon-dark-32x32.png',
        media: '(prefers-color-scheme: dark)',
      },
      {
        url: '/icon.svg',
        type: 'image/svg+xml',
      },
    ],
    apple: '/apple-icon.png',
  },
}

export const viewport: Viewport = {
  colorScheme: 'light',
  themeColor: [{ color: '#0A1727' }],
}

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode
}>) {
  return (
    <html lang="bn">
      <body className="antialiased">
        <RoomBondProvider><RoomBondShell>{children}</RoomBondShell></RoomBondProvider>
        {process.env.NODE_ENV === 'production' && <Analytics />}
      </body>
    </html>
  )
}
