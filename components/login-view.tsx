'use client'

import { FormEvent, useState } from 'react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { ArrowRight, Check, LockKeyhole, Mail, ShieldCheck } from 'lucide-react'
import { useRoomBond } from '@/components/room-bond-provider'

type LoginRole = 'student' | 'admin'
type LoginMode = 'password' | 'otp'

const demoAccounts = [
  { role: 'admin' as const, label: 'Admin', email: 'admin@roombond.test', password: 'Admin123!' },
  { role: 'student' as const, label: 'Student', email: 'student@roombond.test', password: 'Student123!' },
  { role: 'student' as const, label: 'Student 2', email: 'student2@roombond.test', password: 'Student123!' },
]

export function LoginView() {
  const { supabase, user, profile } = useRoomBond()
  const router = useRouter()
  const [role, setRole] = useState<LoginRole>('student')
  const [mode, setMode] = useState<LoginMode>('password')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [code, setCode] = useState('')
  const [sent, setSent] = useState(false)
  const [pending, setPending] = useState(false)
  const [message, setMessage] = useState('')
  const [error, setError] = useState('')

  const chooseRole = (nextRole: LoginRole) => {
    setRole(nextRole)
    setEmail('')
    setPassword('')
    setCode('')
    setSent(false)
    setError('')
    setMessage('')
  }

  const useDemoAccount = (account: (typeof demoAccounts)[number]) => {
    setRole(account.role)
    setMode('password')
    setEmail(account.email)
    setPassword(account.password)
    setSent(false)
    setError('')
    setMessage('Demo account details have been filled in.')
  }

  const continueToWorkspace = async (userId: string) => {
    const { data: signedInProfile } = await supabase.from('profiles').select('role').eq('id', userId).maybeSingle()
    router.push(signedInProfile?.role === 'admin' ? '/admin' : '/')
    router.refresh()
  }

  const submit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    setPending(true)
    setMessage('')
    setError('')

    if (mode === 'password') {
      const { data: authData, error: authError } = await supabase.auth.signInWithPassword({ email, password })
      if (authError) {
        const lowerMessage = authError.message.toLowerCase()
        setError(lowerMessage.includes('invalid login credentials')
          ? 'Email or password is incorrect.'
          : lowerMessage.includes('email not confirmed')
            ? 'Confirm your email or use an email verification code.'
            : 'Sign-in failed. Please try again shortly.')
      } else if (authData.user) {
        await continueToWorkspace(authData.user.id)
      }
    } else if (!sent) {
      const { error: authError } = await supabase.auth.signInWithOtp({
        email,
        options: {
          shouldCreateUser: true,
          emailRedirectTo: process.env.NEXT_PUBLIC_DEV_SUPABASE_REDIRECT_URL || `${location.origin}/auth/callback`,
          data: { full_name: email.split('@')[0] },
        },
      })
      if (authError) {
        setError('Could not send the code. Check the email address and try again.')
      } else {
        setSent(true)
        setMessage('A 6-digit verification code has been sent to your email.')
      }
    } else {
      const { data: authData, error: authError } = await supabase.auth.verifyOtp({ email, token: code, type: 'email' })
      if (authError) {
        setError('The code is incorrect or has expired. Request a new code and try again.')
      } else if (authData.user) {
        await continueToWorkspace(authData.user.id)
      }
    }

    setPending(false)
  }

  return <div className="login-page">
    <section className="login-intro" aria-labelledby="login-welcome-title">
      <span className="login-icon" aria-hidden="true"><span>RB</span></span>
      <div className="eyebrow">WELCOME TO ROOMBOND</div>
      <h1 id="login-welcome-title">Campus rooms,<br/><span>on your schedule.</span></h1>
      <p>Presidency University, Gulshan-এর নিরাপদ room booking-এ সাইন ইন করুন।</p>
      <div className="login-benefit"><span><Check/></span><span><b>Secure bookings</b><small>সরাসরি Supabase Auth দিয়ে সুরক্ষিত</small></span></div>
      <div className="login-benefit"><span><ShieldCheck/></span><span><b>আপনার Trust Score</b><small>Build reliability with every session</small></span></div>
    </section>

    <section className="login-card" aria-labelledby="login-form-title">
      <span className="eyebrow">STUDENT & ADMIN ACCESS</span>
      <h2 id="login-form-title">RoomBond-এ প্রবেশ করুন</h2>
      <p className="login-card-sub">আপনার ভূমিকা বেছে নিয়ে password বা one-time code দিয়ে sign in করুন।</p>
      {user ? <div className="already-signed"><Check/>{profile?.full_name || user.email} হিসেবে আপনি ইতিমধ্যে sign in করেছেন।<Link href={profile?.role === 'admin' ? '/admin' : '/'} className="text-link">অ্যাপ খুলুন <ArrowRight size={14}/></Link></div> : <>
        <div className="login-role-tabs" role="group" aria-label="লগইনের ধরন">
          <button type="button" aria-pressed={role === 'student'} className={role === 'student' ? 'login-role-tab active' : 'login-role-tab'} onClick={() => chooseRole('student')}>Student Login</button>
          <button type="button" aria-pressed={role === 'admin'} className={role === 'admin' ? 'login-role-tab active' : 'login-role-tab'} onClick={() => chooseRole('admin')}>Admin Login</button>
        </div>
        <div className="login-methods" aria-label="সাইন-ইন পদ্ধতি">
          <button type="button" className={mode === 'password' ? 'login-method active' : 'login-method'} onClick={() => { setMode('password'); setSent(false); setError('') }}><LockKeyhole size={15}/> Password</button>
          <button type="button" className={mode === 'otp' ? 'login-method active' : 'login-method'} onClick={() => { setMode('otp'); setSent(false); setError('') }}><Mail size={15}/> Email OTP</button>
        </div>
        <form onSubmit={submit} className="login-form">
          <label>University email<input type="email" autoComplete="email" placeholder="Enter your email" value={email} onChange={event => setEmail(event.target.value)} required/></label>
          {mode === 'password' ? <label>Password<input type="password" autoComplete="current-password" placeholder="Enter your password" value={password} onChange={event => setPassword(event.target.value)} required/></label> : sent ? <label>6-digit code sent to your email<input inputMode="numeric" autoComplete="one-time-code" maxLength={8} placeholder="123456" value={code} onChange={event => setCode(event.target.value)} required/></label> : null}
          {error && <p className="form-error" role="alert">{error}</p>}
          {message && <p className="form-success" role="status">{message}</p>}
          <button className="primary-button login-submit" type="submit" disabled={pending}>{pending ? 'Please wait…' : mode === 'otp' && !sent ? 'Send code by email' : mode === 'otp' ? 'Verify code' : 'Sign in securely'} <ArrowRight size={15}/></button>
          {mode === 'otp' && sent && <button type="button" className="resend-link" onClick={() => { setSent(false); setCode(''); setError('') }}>Resend code</button>}
        </form>
      </>}
      <div className="demo-box">
        <div className="demo-box-head"><span className="demo-spark">03</span><span><b>Demo accounts</b><small>Choose a demo account to get started quickly</small></span></div>
        <div className="demo-account-list">
          {demoAccounts.map(account => <div className="demo-account" key={account.email}>
            <span>{account.label}</span><code>{account.email}</code><code>{account.password}</code>
            <button type="button" className="demo-use-button" onClick={() => useDemoAccount(account)} aria-label={`${account.label} demo account Use account`}>Use account</button>
          </div>)}
        </div>
        <div className="demo-footnote">ডেমো লগইন কেবল এই পরীক্ষামূলক পরিবেশের জন্য। নিজের অ্যাকাউন্টে ইমেইল OTP Use account।</div>
      </div>
      <p className="login-legal">By signing in, you agree to the university room booking policy.<br/><Link href="/">← Back to Home</Link></p>
    </section>
  </div>
}
