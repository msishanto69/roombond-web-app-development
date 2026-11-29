import Link from 'next/link'

export default function AuthErrorPage() {
  return <section className="auth-required"><span className="auth-lock">!</span><div className="eyebrow">EMAIL VERIFICATION</div><h1>লিংকটি মেয়াদোত্তীর্ণ</h1><p>ইমেইল থেকে নতুন verification link নিয়ে আবার চেষ্টা করুন।</p><Link className="primary-button" href="/login">লগইনে ফিরুন</Link></section>
}
