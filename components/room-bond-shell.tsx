'use client'

import Link from 'next/link'
import { usePathname, useRouter } from 'next/navigation'
import { Bell, LogIn, LogOut, Menu } from 'lucide-react'
import { useState } from 'react'
import { useRoomBond } from '@/components/room-bond-provider'

const links = [{ href: '/', label: 'Home' }, { href: '/rooms', label: 'Rooms' }, { href: '/my-bookings', label: 'My Bookings' }, { href: '/monthly', label: 'Monthly Report' }, { href: '/account', label: 'Change Password' }]

export function RoomBondShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname()
  const router = useRouter()
  const { user, profile, supabase } = useRoomBond()
  const [menuOpen, setMenuOpen] = useState(false)
  return <div className="app-frame">
    <header className="topbar">
      <Link href="/" className="brand" aria-label="RoomBond Home"><span className="brand-mark">RB</span><span className="brand-word">RoomBond<span className="brand-campus">PRESIDENCY UNIVERSITY</span></span></Link>
      <nav className="main-nav" aria-label="Main navigation">{links.map(item => <Link key={item.href} href={item.href} className={pathname === item.href ? 'nav-link active' : 'nav-link'}>{item.label}</Link>)}</nav>
      <div className="header-actions">
        {user ? <><span className="signed-in"><span className="avatar-dot">{(profile?.full_name || user.email || 'S').slice(0,1).toUpperCase()}</span><span className="signed-name">{profile?.full_name || user.email?.split('@')[0]}</span></span><button className="icon-button" aria-label="Notifications" onClick={() => router.push('/my-bookings')}><Bell size={17}/></button><button className="login-button" onClick={async () => { await supabase.auth.signOut(); router.push('/') }}><LogOut size={15}/> Sign out</button></> : <Link className="login-button" href="/login"><LogIn size={15}/> Login</Link>}
        <button className="mobile-menu" aria-label="Menu" onClick={() => setMenuOpen(!menuOpen)}><Menu size={20}/></button>
      </div>
      {menuOpen && <div className="mobile-nav">{links.map(item => <Link key={item.href} href={item.href} onClick={() => setMenuOpen(false)}>{item.label}</Link>)}{user ? <Link href="/admin">Admin Panel</Link> : <Link href="/login">Student / Admin Login</Link>}</div>}
    </header>
    <main className="main-content">{children}</main>
    <footer className="site-footer"><span>RoomBond <span className="footer-dot">•</span> Presidency University, Gulshan</span><span>Campus room booking, made simple</span></footer>
  </div>
}

export function PageHeading({ eyebrow, title, subtitle, action }: { eyebrow: string; title: string; subtitle: string; action?: React.ReactNode }) {
  return <div className="page-heading"><div><div className="eyebrow"><span className="eyebrow-line"/>{eyebrow}</div><h1>{title}</h1><p>{subtitle}</p></div>{action}</div>
}
