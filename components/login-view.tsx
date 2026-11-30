'use client'

import { FormEvent, useState } from 'react'
import Link from 'next/link'
import { ArrowRight, Check, ShieldCheck } from 'lucide-react'
import { useRoomBond } from '@/components/room-bond-provider'

export function LoginView() {
  const { supabase, user, profile } = useRoomBond()
  const [identifier, setIdentifier] = useState('')
  const [password, setPassword] = useState('')
  const [pending, setPending] = useState(false)
  const [error, setError] = useState('')

  const continueToWorkspace = async (userId: string) => {
    const { data: signedInProfile } = await supabase.from('profiles').select('role').eq('id', userId).maybeSingle()
    window.location.assign(signedInProfile?.role === 'admin' ? '/admin' : '/')
  }

  const submit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    setPending(true)
    setError('')

    try {
      const response = await fetch('/api/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ identifier, password }),
      })

      if (!response.ok) {
        setError('Student ID/email or password is incorrect.')
        return
      }

      const { data: { user: signedInUser }, error: authError } = await supabase.auth.getUser()
      if (signedInUser && !authError) await continueToWorkspace(signedInUser.id)
      else setError('Sign-in could not be completed. Please try again.')
    } catch {
      setError('Unable to sign in. Check your connection and try again.')
    } finally {
      setPending(false)
    }
  }

  return <div className="login-page">
    <section className="login-intro" aria-labelledby="login-welcome-title">
      <span className="login-icon" aria-hidden="true"><span>RB</span></span>
      <div className="eyebrow">WELCOME TO ROOMBOND</div>
      <h1 id="login-welcome-title">Campus rooms,<br/><span>on your schedule.</span></h1>
      <p>Sign in to book rooms securely at Presidency University, Gulshan.</p>
      <div className="login-benefit"><span><Check/></span><span><b>Secure bookings</b><small>Protected by Supabase Auth</small></span></div>
      <div className="login-benefit"><span><ShieldCheck/></span><span><b>Your Trust Score</b><small>Build reliability with every session</small></span></div>
    </section>

    <section className="login-card" aria-labelledby="login-form-title">
      <span className="eyebrow">STUDENT & ADMIN ACCESS</span>
      <h2 id="login-form-title">Sign in to RoomBond</h2>
      <p className="login-card-sub">Use the Student ID or email and password provided by your administrator.</p>
      {user ? <div className="already-signed"><Check/>You’re already signed in as {profile?.full_name || user.email}. <Link href={profile?.role === 'admin' ? '/admin' : '/'} className="text-link">Open app <ArrowRight size={14}/></Link></div> : <>
        <form onSubmit={submit} className="login-form">
          <label htmlFor="login-identifier">Student ID or Email<input id="login-identifier" type="text" autoComplete="username" placeholder="Enter Student ID or Email" value={identifier} onChange={event => setIdentifier(event.target.value)} required/></label>
          <label htmlFor="login-password">Password<input id="login-password" type="password" autoComplete="current-password" placeholder="Enter your password" value={password} onChange={event => setPassword(event.target.value)} required/></label>
          {error && <p className="form-error" role="alert">{error}</p>}
          <button className="primary-button login-submit" type="submit" disabled={pending}>{pending ? 'Please wait…' : 'Sign in securely'} <ArrowRight size={15}/></button>
        </form>
      </>}
      <div className="demo-box">
        <div className="demo-box-head"><span className="demo-spark">ID</span><span><b>Demo accounts</b><small>Use these admin-provisioned credentials to sign in.</small></span></div>
        <ul className="demo-account-list">
          <li className="demo-account-row"><span className="demo-account-details"><b>Admin</b><span>Username: <code>admin9</code></span></span><span className="demo-account-password"><span>Password</span><code>171479</code></span></li>
          <li className="demo-account-row"><span className="demo-account-details"><b>Student · Md. Saiful Islam Shanto</b><span>Student ID: <code>252479038</code></span></span><span className="demo-account-password"><span>Password</span><code>shanto</code></span></li>
          <li className="demo-account-row"><span className="demo-account-details"><b>Student · Diba Rani Deb Arpa</b><span>Student ID: <code>2521710038</code></span></span><span className="demo-account-password"><span>Password</span><code>diba123</code></span></li>
        </ul>
        <div className="demo-footnote">Admin-created demo access is shown here whenever you visit this page.</div>
      </div>
      <p className="login-legal">By signing in, you agree to the university room booking policy.<br/><Link href="/">← Back to Home</Link></p>
    </section>
  </div>
}
