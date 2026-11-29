import Link from 'next/link'

export default function AuthErrorPage() {
  return <section className="auth-required"><span className="auth-lock">!</span><div className="eyebrow">EMAIL VERIFICATION</div><h1>This link has expired</h1><p>Request a new verification link from your email and try again.</p><Link className="primary-button" href="/login">Back to Login</Link></section>
}
