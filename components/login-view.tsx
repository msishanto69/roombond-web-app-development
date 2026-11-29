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
    setMessage('ডেমো অ্যাকাউন্টের তথ্য লগইন ফর্মে বসানো হয়েছে।')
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
          ? 'ইমেইল বা পাসওয়ার্ড সঠিক নয়।'
          : lowerMessage.includes('email not confirmed')
            ? 'আপনার ইমেইল নিশ্চিত করুন, অথবা ইমেইল OTP ব্যবহার করুন।'
            : 'লগইন সম্পন্ন হয়নি। একটু পরে আবার চেষ্টা করুন।')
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
        setError('ইমেইলে কোড পাঠানো যায়নি। ইমেইলটি যাচাই করে আবার চেষ্টা করুন।')
      } else {
        setSent(true)
        setMessage('আপনার ইমেইলে ৬ সংখ্যার verification code পাঠানো হয়েছে।')
      }
    } else {
      const { data: authData, error: authError } = await supabase.auth.verifyOtp({ email, token: code, type: 'email' })
      if (authError) {
        setError('কোডটি মেলেনি বা মেয়াদ শেষ। আবার পাঠিয়ে চেষ্টা করুন।')
      } else if (authData.user) {
        await continueToWorkspace(authData.user.id)
      }
    }

    setPending(false)
  }

  return <div className="login-page">
    <section className="login-intro" aria-labelledby="login-welcome-title">
      <span className="login-icon" aria-hidden="true"><span>রু</span></span>
      <div className="eyebrow">WELCOME TO ROOMBOND</div>
      <h1 id="login-welcome-title">ক্যাম্পাসের রুম,<br/><span>আপনার সময়ে।</span></h1>
      <p>Presidency University, Gulshan-এর নিরাপদ room booking-এ সাইন ইন করুন।</p>
      <div className="login-benefit"><span><Check/></span><span><b>নিরাপদ বুকিং</b><small>সরাসরি Supabase Auth দিয়ে সুরক্ষিত</small></span></div>
      <div className="login-benefit"><span><ShieldCheck/></span><span><b>আপনার Trust Score</b><small>প্রতিটি সেশনে থাকুন নির্ভরযোগ্য</small></span></div>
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
          <label>বিশ্ববিদ্যালয়ের ইমেইল<input type="email" autoComplete="email" placeholder="আপনার ইমেইল লিখুন" value={email} onChange={event => setEmail(event.target.value)} required/></label>
          {mode === 'password' ? <label>Password<input type="password" autoComplete="current-password" placeholder="আপনার password লিখুন" value={password} onChange={event => setPassword(event.target.value)} required/></label> : sent ? <label>ইমেইলে পাঠানো ৬ সংখ্যার কোড<input inputMode="numeric" autoComplete="one-time-code" maxLength={8} placeholder="123456" value={code} onChange={event => setCode(event.target.value)} required/></label> : null}
          {error && <p className="form-error" role="alert">{error}</p>}
          {message && <p className="form-success" role="status">{message}</p>}
          <button className="primary-button login-submit" type="submit" disabled={pending}>{pending ? 'অপেক্ষা করুন…' : mode === 'otp' && !sent ? 'ইমেইলে কোড পাঠান' : mode === 'otp' ? 'কোড যাচাই করুন' : 'নিরাপদে লগইন করুন'} <ArrowRight size={15}/></button>
          {mode === 'otp' && sent && <button type="button" className="resend-link" onClick={() => { setSent(false); setCode(''); setError('') }}>আবার কোড পাঠান</button>}
        </form>
      </>}
      <div className="demo-box">
        <div className="demo-box-head"><span className="demo-spark">03</span><span><b>Demo accounts</b><small>ডেমো অ্যাকাউন্ট বেছে নিয়ে দ্রুত পরীক্ষা করুন</small></span></div>
        <div className="demo-account-list">
          {demoAccounts.map(account => <div className="demo-account" key={account.email}>
            <span>{account.label}</span><code>{account.email}</code><code>{account.password}</code>
            <button type="button" className="demo-use-button" onClick={() => useDemoAccount(account)} aria-label={`${account.label} demo account ব্যবহার করুন`}>Use account</button>
          </div>)}
        </div>
        <div className="demo-footnote">ডেমো লগইন কেবল এই পরীক্ষামূলক পরিবেশের জন্য। নিজের অ্যাকাউন্টে ইমেইল OTP ব্যবহার করুন।</div>
      </div>
      <p className="login-legal">সাইন ইন করে আপনি বিশ্ববিদ্যালয়ের room booking নীতিতে সম্মত হচ্ছেন।<br/><Link href="/">← হোমপেজে ফিরে যান</Link></p>
    </section>
  </div>
}
