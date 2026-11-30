'use client'

import { FormEvent, useState } from 'react'
import Link from 'next/link'
import { ArrowRight, Check, LockKeyhole, Mail, ShieldCheck } from 'lucide-react'
import { useRoomBond } from '@/components/room-bond-provider'

type LoginMode = 'password' | 'otp'

export function LoginView() {
  const { supabase, user, profile } = useRoomBond()
  const [mode, setMode] = useState<LoginMode>('password')
  const [identifier, setIdentifier] = useState('')
  const [password, setPassword] = useState('')
  const [code, setCode] = useState('')
  const [sent, setSent] = useState(false)
  const [pending, setPending] = useState(false)
  const [message, setMessage] = useState('')
  const [error, setError] = useState('')

  const continueToWorkspace = async (userId: string) => {
    const { data: signedInProfile } = await supabase.from('profiles').select('role').eq('id', userId).maybeSingle()
    window.location.assign(signedInProfile?.role === 'admin' ? '/admin' : '/')
  }

  const submit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    setPending(true)
    setMessage('')
    setError('')

    if (mode === 'password') {
      const response = await fetch('/api/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ identifier, password }),
      })
      const result = await response.json()
      if (!response.ok) {
        setError(result.error || 'Student ID/email or password is incorrect.')
      } else {
        const { data: { user: signedInUser } } = await supabase.auth.getUser()
        if (signedInUser) await continueToWorkspace(signedInUser.id)
        else setError('Sign-in could not be completed. Please try again.')
      }
    } else if (!sent) {
      const { error: authError } = await supabase.auth.signInWithOtp({
        email: identifier,
        options: {
          shouldCreateUser: true,
          emailRedirectTo: process.env.NEXT_PUBLIC_DEV_SUPABASE_REDIRECT_URL || `${location.origin}/auth/callback`,
          data: { full_name: identifier.split('@')[0] },
        },
      })
      if (authError) {
        setError('Could not send the code. Check the email address and try again.')
      } else {
        setSent(true)
        setMessage('A 6-digit verification code has been sent to your email.')
      }
    } else {
      const { data: authData, error: authError } = await supabase.auth.verifyOtp({ email: identifier, token: code, type: 'email' })
      if (authError) setError('The code is incorrect or has expired. Request a new code and try again.')
      else if (authData.user) await continueToWorkspace(authData.user.id)
    }

    setPending(false)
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
      <p className="login-card-sub">Use your Student ID or email address and password.</p>
      {user ? <div className="already-signed"><Check/>You’re already signed in as {profile?.full_name || user.email}. <Link href={profile?.role === 'admin' ? '/admin' : '/'} className="text-link">Open app <ArrowRight size={14}/></Link></div> : <>
        <div className="login-methods" aria-label="Sign-in method">
          <button type="button" className={mode === 'password' ? 'login-method active' : 'login-method'} onClick={() => { setMode('password'); setSent(false); setError('') }}><LockKeyhole size={15}/> Password</button>
          <button type="button" className={mode === 'otp' ? 'login-method active' : 'login-method'} onClick={() => { setMode('otp'); setSent(false); setError('') }}><Mail size={15}/> Email OTP</button>
        </div>
        <form onSubmit={submit} className="login-form">
          <label>{mode === 'password' ? 'Student ID or Email' : 'Email address'}<input type={mode === 'password' ? 'text' : 'email'} autoComplete="username" placeholder={mode === 'password' ? 'Enter Student ID or Email' : 'Enter your email'} value={identifier} onChange={event => setIdentifier(event.target.value)} required/></label>
          {mode === 'password' ? <label>Password<input type="password" autoComplete="current-password" placeholder="Enter your password" value={password} onChange={event => setPassword(event.target.value)} required/></label> : sent ? <label>6-digit code sent to your email<input inputMode="numeric" autoComplete="one-time-code" maxLength={8} placeholder="123456" value={code} onChange={event => setCode(event.target.value)} required/></label> : null}
          {error && <p className="form-error" role="alert">{error}</p>}
          {message && <p className="form-success" role="status">{message}</p>}
          <button className="primary-button login-submit" type="submit" disabled={pending}>{pending ? 'Please wait…' : mode === 'otp' && !sent ? 'Send code by email' : mode === 'otp' ? 'Verify code' : 'Sign in securely'} <ArrowRight size={15}/></button>
          {mode === 'otp' && sent && <button type="button" className="resend-link" onClick={() => { setSent(false); setCode(''); setError('') }}>Resend code</button>}
        </form>
      </>}
      <div className="demo-box"><div className="demo-box-head"><span className="demo-spark">ID</span><span><b>Demo accounts</b><small>Use any of these accounts to try RoomBond.</small></span></div><ul className="demo-account-list" aria-label="Demo account credentials"><li className="demo-account-row"><div className="demo-account-details"><b>Admin</b><span>Student ID <code>admin9</code> or email <code>admin@roombond.test</code></span></div><div className="demo-account-password"><span>Password</span><code>171479</code></div></li><li className="demo-account-row"><div className="demo-account-details"><b>Student</b><span>Student ID <code>252479038</code> · Md. Saiful Islam Shanto</span></div><div className="demo-account-password"><span>Password</span><code>shanto</code></div></li><li className="demo-account-row"><div className="demo-account-details"><b>Student</b><span>Student ID <code>2521710038</code> · Diba Rani Deb Arpa</span></div><div className="demo-account-password"><span>Password</span><code>diba123</code></div></li><li className="demo-account-row"><div className="demo-account-details"><b>Legacy student</b><span>Student ID <code>RB-DEMO-001</code> or email <code>student@roombond.test</code></span></div><div className="demo-account-password"><span>Password</span><code>Student123!</code></div></li></ul><div className="demo-footnote">Students can change their password after signing in. Student IDs are fixed.</div></div>
      <p className="login-legal">By signing in, you agree to the university room booking policy.<br/><Link href="/">← Back to Home</Link></p>
    </section>
  </div>
}
