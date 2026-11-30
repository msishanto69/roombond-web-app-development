'use client'

import { FormEvent, useEffect, useRef, useState, type KeyboardEvent } from 'react'
import useSWR from 'swr'
import { AlertTriangle, KeyRound, Plus, ShieldCheck, Trash2, UserRound, Users } from 'lucide-react'
import { PasswordInput } from '@/components/password-input'

type ManagedUser = { id: string; student_id: string | null; full_name: string; role: 'student' | 'admin' }
const fetcher = async (url: string) => {
  const response = await fetch(url)
  const result = await response.json()
  if (!response.ok) throw new Error(result.error || 'Could not load users.')
  return result.users as ManagedUser[]
}

type DeleteUserDialogProps = {
  user: ManagedUser | null
  busy: boolean
  error: string
  onCancel: () => void
  onConfirm: () => void
}

function DeleteUserDialog({ user, busy, error, onCancel, onConfirm }: DeleteUserDialogProps) {
  const dialogRef = useRef<HTMLDivElement>(null)
  const cancelButtonRef = useRef<HTMLButtonElement>(null)

  useEffect(() => {
    if (!user) return

    const previouslyFocused = document.activeElement instanceof HTMLElement ? document.activeElement : null
    cancelButtonRef.current?.focus()

    return () => {
      if (previouslyFocused?.isConnected) previouslyFocused.focus()
    }
  }, [user])

  if (!user) return null

  const handleKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
    if (event.key === 'Escape' && !busy) {
      event.preventDefault()
      onCancel()
      return
    }

    if (event.key !== 'Tab') return

    const buttons = Array.from(dialogRef.current?.querySelectorAll<HTMLButtonElement>('button:not(:disabled)') ?? [])
    const firstButton = buttons[0]
    const lastButton = buttons[buttons.length - 1]

    if (event.shiftKey && document.activeElement === firstButton) {
      event.preventDefault()
      lastButton?.focus()
    } else if (!event.shiftKey && document.activeElement === lastButton) {
      event.preventDefault()
      firstButton?.focus()
    }
  }

  return (
    <div className="booking-cancel-backdrop">
      <div
        ref={dialogRef}
        className="booking-cancel-dialog"
        role="alertdialog"
        aria-modal="true"
        aria-labelledby="delete-user-title"
        aria-describedby="delete-user-description"
        tabIndex={-1}
        onKeyDown={handleKeyDown}
      >
        <span className="booking-cancel-icon" aria-hidden="true"><AlertTriangle size={19} /></span>
        <h2 id="delete-user-title">Delete user?</h2>
        <p id="delete-user-description">Are you sure you want to delete this user? This cannot be undone.</p>
        {error && <p className="user-delete-error" role="alert">{error}</p>}
        <div className="booking-cancel-actions">
          <button ref={cancelButtonRef} className="booking-cancel-keep" type="button" onClick={onCancel} disabled={busy}>Cancel</button>
          <button className="booking-cancel-confirm" type="button" onClick={onConfirm} disabled={busy}>{busy ? 'Deleting…' : 'Confirm'}</button>
        </div>
      </div>
    </div>
  )
}

type ResetPasswordDialogProps = {
  user: ManagedUser | null
  busy: boolean
  error: string
  onCancel: () => void
  onConfirm: (password: string) => void
}

function ResetPasswordDialog({ user, busy, error, onCancel, onConfirm }: ResetPasswordDialogProps) {
  const dialogRef = useRef<HTMLDivElement>(null)
  const passwordInputRef = useRef<HTMLInputElement>(null)
  const [newPassword, setNewPassword] = useState('')

  useEffect(() => {
    if (!user) return

    const previouslyFocused = document.activeElement instanceof HTMLElement ? document.activeElement : null
    setNewPassword('')
    passwordInputRef.current?.focus()

    return () => {
      if (previouslyFocused?.isConnected) previouslyFocused.focus()
    }
  }, [user])

  if (!user) return null

  const handleKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
    if (event.key === 'Escape' && !busy) {
      event.preventDefault()
      onCancel()
      return
    }

    if (event.key !== 'Tab') return

    const focusable = Array.from(dialogRef.current?.querySelectorAll<HTMLElement>('input:not(:disabled), button:not(:disabled)') ?? [])
    const first = focusable[0]
    const last = focusable[focusable.length - 1]

    if (event.shiftKey && document.activeElement === first) {
      event.preventDefault()
      last?.focus()
    } else if (!event.shiftKey && document.activeElement === last) {
      event.preventDefault()
      first?.focus()
    }
  }

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    onConfirm(newPassword)
  }

  return (
    <div className="booking-cancel-backdrop">
      <div
        ref={dialogRef}
        className="booking-cancel-dialog"
        role="dialog"
        aria-modal="true"
        aria-labelledby="reset-password-title"
        aria-describedby="reset-password-description"
        tabIndex={-1}
        onKeyDown={handleKeyDown}
      >
        <span className="password-reset-icon" aria-hidden="true"><KeyRound size={19} /></span>
        <h2 id="reset-password-title">Reset password</h2>
        <p id="reset-password-description">Set a new password for {user.full_name} ({user.student_id || 'No Student ID assigned'}).</p>
        <form
          className="password-reset-form"
          onSubmit={handleSubmit}
          onKeyDown={event => {
            if (event.key === 'Enter' && (event.nativeEvent.isComposing || event.keyCode === 229)) event.preventDefault()
          }}
        >
          <div className="password-reset-field">
            <label htmlFor="reset-password-input">New password</label>
            <PasswordInput
              id="reset-password-input"
              ref={passwordInputRef}
              value={newPassword}
              onChange={event => setNewPassword(event.target.value)}
              autoComplete="new-password"
              minLength={6}
              maxLength={128}
              required
              disabled={busy}
            />
          </div>
          {error && <p className="password-reset-error" role="alert">{error}</p>}
          <div className="booking-cancel-actions">
            <button className="booking-cancel-keep" type="button" onClick={onCancel} disabled={busy}>Cancel</button>
            <button className="password-reset-confirm" type="submit" disabled={busy || newPassword.length < 6}>{busy ? 'Updating…' : 'Confirm'}</button>
          </div>
        </form>
      </div>
    </div>
  )
}

export function ManageUsersView({ currentUserId, isAdmin, onUserDeleted }: { currentUserId: string; isAdmin: boolean; onUserDeleted?: () => Promise<void> }) {
  const { data: users, error, isLoading, mutate } = useSWR<ManagedUser[]>('/api/admin/users', fetcher)
  const [studentId, setStudentId] = useState('')
  const [fullName, setFullName] = useState('')
  const [password, setPassword] = useState('')
  const [role, setRole] = useState<'student' | 'admin'>('student')
  const [saving, setSaving] = useState(false)
  const [message, setMessage] = useState('')
  const [formError, setFormError] = useState('')
  const [deleteError, setDeleteError] = useState('')
  const [deletingId, setDeletingId] = useState<string | null>(null)
  const [deleteTarget, setDeleteTarget] = useState<ManagedUser | null>(null)
  const [resettingId, setResettingId] = useState<string | null>(null)
  const [resetTarget, setResetTarget] = useState<ManagedUser | null>(null)
  const [resetError, setResetError] = useState('')
  const [resetMessage, setResetMessage] = useState('')

  const requestDelete = (account: ManagedUser) => {
    setDeleteError('')
    setDeleteTarget(account)
  }

  const confirmDelete = async () => {
    if (!deleteTarget) return

    const account = deleteTarget
    setDeletingId(account.id)
    setDeleteError('')
    try {
      const response = await fetch('/api/admin/users', {
        method: 'DELETE',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ userId: account.id }),
      })
      const result = await response.json()
      if (!response.ok) {
        setDeleteError(result.error || 'Could not delete this user.')
        return
      }
      await mutate(current => current?.filter(user => user.id !== account.id), { revalidate: false })
      setDeleteTarget(null)
      await onUserDeleted?.()
    } catch {
      setDeleteError('Could not delete this user. Please try again.')
    } finally {
      setDeletingId(null)
    }
  }

  const requestReset = (account: ManagedUser) => {
    setResetError('')
    setResetMessage('')
    setResetTarget(account)
  }

  const confirmReset = async (newPassword: string) => {
    if (!resetTarget) return

    const account = resetTarget
    setResettingId(account.id)
    setResetError('')
    try {
      const response = await fetch('/api/admin/users', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ userId: account.id, password: newPassword }),
      })
      const result = await response.json()
      if (!response.ok) {
        setResetError(result.error || 'Could not update this password.')
        return
      }
      setResetTarget(null)
      setResetMessage('Password updated successfully')
      await mutate()
      await onUserDeleted?.()
    } catch {
      setResetError('Could not update this password. Please try again.')
    } finally {
      setResettingId(null)
    }
  }

  const addUser = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    setSaving(true)
    setMessage('')
    setFormError('')
    const response = await fetch('/api/admin/users', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ studentId, fullName, password, role }),
    })
    const result = await response.json()
    setSaving(false)
    if (!response.ok) {
      setFormError(result.error || 'Could not create user.')
      return
    }
    setStudentId('')
    setFullName('')
    setPassword('')
    setRole('student')
    setMessage(`${result.user.full_name} can now sign in with Student ID ${result.user.student_id}.`)
    await mutate()
  }

  return <div className="manage-users-layout">
    <section className="content-card managed-users-card">
      <div className="card-heading"><div><span className="eyebrow">ROOMBOND ACCOUNTS</span><h3>Manage users</h3></div><span className="add-room-icon"><Users/></span></div>
      {deleteError && <p className="user-delete-error" role="alert">{deleteError}</p>}
      {resetMessage && <p className="reset-password-success" role="status">{resetMessage}</p>}
      {isLoading ? <div className="loading-card">Loading users…</div> : error ? <p className="form-error" role="alert">{error.message}</p> : users?.length ? <div className="managed-user-list">{users.map(account => <div className="managed-user-row" key={account.id}>
        <span className="admin-room-icon managed-user-avatar">{account.role === 'admin' ? <ShieldCheck/> : <UserRound/>}</span>
        <span className="managed-user-info"><b>{account.student_id || 'No Student ID assigned'}</b><small>{account.full_name}</small></span>
        <span className={`role-chip ${account.role}`}>{account.role === 'admin' ? 'Admin' : 'Student'}</span>
        <div className="managed-user-actions">
          {isAdmin && <button className="reset-password-button" type="button" onClick={() => requestReset(account)} disabled={resettingId === account.id || account.id === currentUserId} aria-label={`Reset password for ${account.full_name}`} title={account.id === currentUserId ? 'Change your own password through Change Password.' : 'Reset this user’s password.'}>
            <KeyRound aria-hidden="true"/>{resettingId === account.id ? 'Updating…' : 'Reset password'}
          </button>}
          <button className="delete-user-button" type="button" onClick={() => requestDelete(account)} disabled={deletingId === account.id || account.id === currentUserId} aria-label={`Delete ${account.full_name}`} title={account.id === currentUserId ? 'You cannot delete your own admin account.' : 'Delete user'}>
            <Trash2 aria-hidden="true"/>{deletingId === account.id ? 'Deleting…' : 'Delete'}
          </button>
        </div>
      </div>)}</div> : <p className="table-empty">No users found.</p>}
    </section>

    <section className="content-card add-room-card">
      <div className="card-heading"><div><span className="eyebrow">NEW ACCOUNT</span><h3>Add user</h3></div><span className="add-room-icon"><Plus/></span></div>
      <form className="admin-add-form" onSubmit={addUser}>
        <label>Student ID / username<input value={studentId} onChange={event => setStudentId(event.target.value)} autoComplete="off" placeholder="e.g. 252479038" minLength={3} maxLength={32} required/></label>
        <label>Full name<input value={fullName} onChange={event => setFullName(event.target.value)} autoComplete="name" placeholder="Enter full name" maxLength={120} required/></label>
        <div className="password-field"><label htmlFor="admin-add-password">Password</label><PasswordInput id="admin-add-password" value={password} onChange={event => setPassword(event.target.value)} autoComplete="new-password" minLength={6} maxLength={128} placeholder="At least 6 characters" required/></div>
        <label>Role<select value={role} onChange={event => setRole(event.target.value as 'student' | 'admin')}><option value="student">Student</option><option value="admin">Admin</option></select></label>
        {formError && <p className="form-error" role="alert">{formError}</p>}
        {message && <p className="form-success" role="status">{message}</p>}
        <button className="primary-button" type="submit" disabled={saving}>{saving ? 'Creating…' : 'Add user'} <Plus size={14}/></button>
      </form>
      <p className="admin-note"><ShieldCheck size={13}/> New accounts are active immediately. Student IDs cannot be changed by students.</p>
    </section>
    <ResetPasswordDialog
      user={resetTarget}
      busy={resettingId === resetTarget?.id}
      error={resetError}
      onCancel={() => {
        setResetError('')
        setResetTarget(null)
      }}
      onConfirm={confirmReset}
    />
    <DeleteUserDialog
      user={deleteTarget}
      busy={deletingId === deleteTarget?.id}
      error={deleteError}
      onCancel={() => {
        setDeleteError('')
        setDeleteTarget(null)
      }}
      onConfirm={confirmDelete}
    />
  </div>
}
