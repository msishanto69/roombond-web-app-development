import { Analytics } from '@vercel/analytics/next'
import type { Metadata, Viewport } from 'next'
import './globals.css'
import './account-ui.css'
import './login-demo.css'
import './booking-dialog.css'
import { RoomBondProvider } from '@/components/room-bond-provider'
import { RoomBondShell } from '@/components/room-bond-shell'

export const metadata: Metadata = {
  title: 'RoomBond — Presidency University Room Booking',
  description: 'Find and book rooms at the Presidency University Gulshan campus with confidence.',
  icons: { icon: '/icon.svg' },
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
    <html lang="en">
      <body className="antialiased">
        <RoomBondProvider><RoomBondShell>{children}</RoomBondShell></RoomBondProvider>
        {process.env.NODE_ENV === 'production' && <Analytics />}
      </body>
    </html>
  )
}
