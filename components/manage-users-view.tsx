'use client'

import { FormEvent, useState } from 'react'
import useSWR from 'swr'
import { Plus, ShieldCheck, Trash2, UserRound, Users } from 'lucide-react'

type ManagedUser = { id: string; student_id: string | null; full_name: string; email: string; role: 'student' | 'admin' }
const fetcher = async (url: string) => {
  const response = await fetch(url)
  const result = await response.json()
  if (!response.ok) throw new Error(result.error || 'Could not load users.')
  return result.users as ManagedUser[]
}

export function ManageUsersView({ currentUserId }: { currentUserId: string }) {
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

  const deleteUser = async (account: ManagedUser) => {
    const confirmed = window.confirm('Are you sure you want to delete this user? This cannot be undone.')
    if (!confirmed) return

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
    } catch {
      setDeleteError('Could not delete this user. Please try again.')
    } finally {
      setDeletingId(null)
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
      {isLoading ? <div className="loading-card">Loading users…</div> : error ? <p className="form-error" role="alert">{error.message}</p> : users?.length ? <div className="managed-user-list">{users.map(account => <div className="managed-user-row" key={account.id}>
        <span className="admin-room-icon">{account.role === 'admin' ? <ShieldCheck/> : <UserRound/>}</span>
        <span className="managed-user-info"><b>{account.student_id || account.email}</b><small>{account.full_name}</small></span>
        <span className={`role-chip ${account.role}`}>{account.role === 'admin' ? 'Admin' : 'Student'}</span>
        <button className="delete-user-button" type="button" onClick={() => deleteUser(account)} disabled={deletingId === account.id || account.id === currentUserId} aria-label={`Delete ${account.full_name}`} title={account.id === currentUserId ? 'You cannot delete your own admin account.' : 'Delete user'}>
          <Trash2 aria-hidden="true"/>{deletingId === account.id ? 'Deleting…' : 'Delete'}
        </button>
      </div>)}</div> : <p className="table-empty">No users found.</p>}
    </section>

    <section className="content-card add-room-card">
      <div className="card-heading"><div><span className="eyebrow">NEW ACCOUNT</span><h3>Add user</h3></div><span className="add-room-icon"><Plus/></span></div>
      <form className="admin-add-form" onSubmit={addUser}>
        <label>Student ID / username<input value={studentId} onChange={event => setStudentId(event.target.value)} autoComplete="off" placeholder="e.g. 252479038" minLength={3} maxLength={32} required/></label>
        <label>Full name<input value={fullName} onChange={event => setFullName(event.target.value)} autoComplete="name" placeholder="Enter full name" maxLength={120} required/></label>
        <label>Password<input type="password" value={password} onChange={event => setPassword(event.target.value)} autoComplete="new-password" minLength={6} maxLength={128} placeholder="At least 6 characters" required/></label>
        <label>Role<select value={role} onChange={event => setRole(event.target.value as 'student' | 'admin')}><option value="student">Student</option><option value="admin">Admin</option></select></label>
        {formError && <p className="form-error" role="alert">{formError}</p>}
        {message && <p className="form-success" role="status">{message}</p>}
        <button className="primary-button" type="submit" disabled={saving}>{saving ? 'Creating…' : 'Add user'} <Plus size={14}/></button>
      </form>
      <p className="admin-note"><ShieldCheck size={13}/> New accounts are active immediately. Student IDs cannot be changed by students.</p>
    </section>
  </div>
}
