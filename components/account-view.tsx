'use client'

import { FormEvent, useState } from 'react'
import { useRouter } from 'next/navigation'
import { KeyRound, LockKeyhole, ShieldCheck } from 'lucide-react'
import { useRoomBond } from '@/components/room-bond-provider'
import { PageHeading } from '@/components/room-bond-shell'
import { PasswordInput } from '@/components/password-input'

export function AccountView() {
  const { user, profile, supabase, loading } = useRoomBond()
  const router = useRouter()
  const [password, setPassword] = useState('')
  const [confirmPassword, setConfirmPassword] = useState('')
  const [pending, setPending] = useState(false)
  const [error, setError] = useState('')
  const [success, setSuccess] = useState('')

  const updatePassword = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    setError('')
    setSuccess('')
    if (password.length < 6) {
      setError('Password must be at least 6 characters long.')
      return
    }
    if (password !== confirmPassword) {
      setError('The passwords do not match.')
      return
    }
    setPending(true)
    const { error: updateError } = await supabase.auth.updateUser({ password })
    setPending(false)
    if (updateError) {
      setError('Could not update the password. Please try again.')
      return
    }
    setPassword('')
    setConfirmPassword('')
    setSuccess('Your password has been changed.')
  }

  if (loading) return <div className="loading-card">Loading account…</div>
  if (!user) return <div className="auth-required"><span className="auth-lock"><LockKeyhole/></span><PageHeading eyebrow="ACCOUNT SECURITY" title="Sign in required" subtitle="Sign in to manage your RoomBond account."/><button className="primary-button" onClick={() => router.push('/login')}>Sign in</button></div>

  return <div className="account-page">
    <PageHeading eyebrow="ACCOUNT SETTINGS" title="Account & password" subtitle="Your Student ID is your fixed username. Change your password any time." action={<span className="admin-access"><ShieldCheck size={15}/> SECURE ACCOUNT</span>}/>
    <section className="content-card account-card">
      <div className="card-heading"><div><span className="eyebrow">PROFILE</span><h3>{profile?.full_name || 'RoomBond member'}</h3></div><span className="add-room-icon"><KeyRound/></span></div>
      <div className="account-details"><div><span>Full name</span><b>{profile?.full_name || '—'}</b></div><div><span>Student ID / username</span><b>{profile?.student_id || 'Not assigned'}</b><small>This username is fixed and cannot be changed.</small></div><div><span>Email</span><b>{profile?.email || user.email || '—'}</b></div></div>
      <form className="admin-add-form password-form" onSubmit={updatePassword}>
        <div className="password-field"><label htmlFor="account-new-password">New password</label><PasswordInput id="account-new-password" autoComplete="new-password" minLength={6} maxLength={128} value={password} onChange={event => setPassword(event.target.value)} required/></div>
        <div className="password-field"><label htmlFor="account-confirm-password">Confirm new password</label><PasswordInput id="account-confirm-password" autoComplete="new-password" minLength={6} maxLength={128} value={confirmPassword} onChange={event => setConfirmPassword(event.target.value)} required/></div>
        {error && <p className="form-error" role="alert">{error}</p>}
        {success && <p className="form-success" role="status">{success}</p>}
        <button className="primary-button" disabled={pending}>{pending ? 'Updating…' : 'Change password'} <LockKeyhole size={14}/></button>
      </form>
    </section>
  </div>
}
