import Link from 'next/link'

export default function AuthErrorPage() {
  return <section className="auth-required"><span className="auth-lock">!</span><div className="eyebrow">ACCOUNT ACCESS</div><h1>Sign-in unavailable</h1><p>Return to RoomBond and sign in with your Student ID / Username.</p><Link className="primary-button" href="/login">Back to Login</Link></section>
}
