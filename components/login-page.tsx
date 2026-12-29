'use client'

import { useRouter } from 'next/navigation'
import { useState, type FormEvent } from 'react'
import { ArrowRight, LockKeyhole } from 'lucide-react'

export default function LoginPage() {
  const router = useRouter()
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState('')
  const [isSubmitting, setIsSubmitting] = useState(false)

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setError('')
    setIsSubmitting(true)

    try {
      const response = await fetch('/api/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'same-origin',
        body: JSON.stringify({ email, password }),
      })
      const result = await response.json().catch(() => null)

      if (!response.ok) {
        setError(typeof result?.error === 'string' ? result.error : 'Unable to sign in. Please try again.')
        return
      }

      router.replace('/')
      router.refresh()
    } catch {
      setError('The sign-in service is temporarily unavailable.')
    } finally {
      setIsSubmitting(false)
    }
  }

  return (
    <main className="login-layout">
      <section className="login-visual" aria-label="KISE campus">
        <div
          className="login-photo"
          role="img"
          aria-label="Front entrance of the KISE Assessment and Research Centre, with a ramp, landscaped palms, and the central yellow emblem."
        />
        <div className="login-photo-shade" />
        <div className="login-visual-top">
          <img className="login-brand-logo" src="/images/kise-logo.png" alt="" />
          <div><strong>KISE</strong><span>KENYA INSTITUTE OF SPECIAL EDUCATION</span></div>
        </div>
        <div className="login-photo-caption">
          <span className="login-caption-rule" />
          <p>Assessment &amp; Research Centre</p>
          <span>Nairobi, Kenya</span>
        </div>
      </section>

      <section className="login-panel">
        <div className="login-card">
          <div className="login-lock" aria-hidden="true"><LockKeyhole size={19} strokeWidth={1.8} /></div>
          <p className="login-kicker">ASSET MANAGEMENT SYSTEM</p>
          <h1>Welcome back</h1>
          <p className="login-description">Sign in with your KISE account to access your workspace.</p>

          <form className="login-form" onSubmit={handleSubmit}>
            <label htmlFor="login-email">Institutional email</label>
            <input
              id="login-email"
              name="email"
              type="email"
              autoComplete="username"
              inputMode="email"
              required
              maxLength={254}
              value={email}
              onChange={(event) => setEmail(event.target.value)}
              placeholder="name@kise.ac.ke"
            />

            <div className="login-password-label">
              <label htmlFor="login-password">Password</label>
            </div>
            <input
              id="login-password"
              name="password"
              type="password"
              autoComplete="current-password"
              required
              maxLength={4096}
              value={password}
              onChange={(event) => setPassword(event.target.value)}
              placeholder="Enter your password"
            />

            {error && <p className="login-error" role="alert">{error}</p>}
            <button className="login-submit" type="submit" disabled={isSubmitting}>
              <span>{isSubmitting ? 'Signing in…' : 'Sign in'}</span>
              {!isSubmitting && <ArrowRight size={17} aria-hidden="true" />}
            </button>
          </form>

          <div className="login-help">
            <span className="login-help-dot" aria-hidden="true" />
            <p>Access is assigned by your KISE administrator. Contact them if you need an account.</p>
          </div>
        </div>
        <footer className="login-footer">
          <span>Internal use only</span>
          <span>Kenya Institute of Special Education</span>
        </footer>
      </section>
    </main>
  )
}
