import { t, useLanguage } from '../i18n'
import { useState } from 'react'
import type { FormEvent } from 'react'
import { Link, useNavigate } from 'react-router'
import { AuthPanel } from '../components/AuthPanel'
import { ApiError } from '../services/api'
import { authService } from '../services/auth'
import { isValidUsername, normalizeUsername, usernameHint } from '../services/username'
import type { PublicUserRole } from '../types/auth'

const roles: { value: PublicUserRole; label: string; description: string }[] = [
  { value: 'coach', label: 'Coach', description: 'I lead the team' },
  { value: 'player', label: 'Player', description: 'I play the game' },
  { value: 'fan', label: 'Fan', description: 'I follow every play' },
]

export function RegisterPage() {
  useLanguage()
  const navigate = useNavigate()
  const [name, setName] = useState('')
  const [username, setUsername] = useState('')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [role, setRole] = useState<PublicUserRole>('player')
  const [submitting, setSubmitting] = useState(false)
  const [error, setError] = useState<string | null>(null)

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setError(null)
    const cleanName = name.trim()
    const cleanEmail = email.trim().toLowerCase()
    if (!cleanName || cleanName.length > 100) {
      setError('Your name must be between 1 and 100 characters.')
      return
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanEmail)) {
      setError('Enter a valid email address.')
      return
    }
    if (password.length < 6) {
      setError('Your password must contain at least 6 characters.')
      return
    }
    if (username.trim() && !isValidUsername(username)) {
      setError(usernameHint)
      return
    }

    setSubmitting(true)
    try {
      await authService.register({ name: cleanName, username: normalizeUsername(username) || null, email: cleanEmail, password, role })
      navigate('/login', { replace: true, state: { registered: true, email: cleanEmail } })
    } catch (cause) {
      if (cause instanceof ApiError && cause.status === 400 && cause.message === 'Email already registered') {
        setError('That email is already registered. Try logging in.')
      } else {
        setError(cause instanceof Error ? cause.message : 'Could not create your account.')
      }
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <AuthPanel
      eyebrow={t("YOUR STORY STARTS HERE")}
      title={t("Get in the game.")}
      description={t("Create your account and find your place in BasketCoach.")}
      footer={<p>{t("Already part of the team? ")}<Link to="/login">{t("Log in ")}<span aria-hidden="true">↗</span></Link></p>}
      wide
    >
      <form className="auth-form" onSubmit={handleSubmit} noValidate>
        <label htmlFor="register-name">{t("Name")}</label>
        <input id="register-name" type="text" autoComplete="name" maxLength={100} placeholder={t("Your name")} value={name} onChange={(event) => setName(event.target.value)} required />

        <label htmlFor="register-username">{t("Username (optional)")}</label>
        <input id="register-username" type="text" autoComplete="username" autoCapitalize="none" spellCheck={false} maxLength={24} placeholder={t("e.g. player_23")} value={username} onChange={(event) => setUsername(event.target.value)} aria-describedby="register-username-hint" />
        <small className="field-help" id="register-username-hint">{t(usernameHint)}</small>

        <label htmlFor="register-email">{t("Email address")}</label>
        <input id="register-email" type="email" autoComplete="email" inputMode="email" maxLength={200} placeholder={t("name@example.com")} value={email} onChange={(event) => setEmail(event.target.value)} required />

        <label htmlFor="register-password">{t("Password")}</label>
        <input id="register-password" type="password" autoComplete="new-password" minLength={6} placeholder={t("At least 6 characters")} value={password} onChange={(event) => setPassword(event.target.value)} required />

        <fieldset className="role-fieldset">
          <legend>{t("What is your role?")}</legend>
          <div className="role-options">
            {roles.map((option) => (
              <label className={`role-option${role === option.value ? " selected" : ''}`} key={option.value}>
                <input type="radio" name="role" value={option.value} checked={role === option.value} onChange={() => setRole(option.value)} />
                <span className="role-name">{t(option.label)}</span>
                <span className="role-description">{t(option.description)}</span>
              </label>
            ))}
          </div>
        </fieldset>

        {error && <p className="form-error" role="alert">{t(error)}</p>}
        <button className="button button-primary submit-button" type="submit" disabled={submitting}>
          <span>{submitting ? t("Creating account...") : t("Create my account")}</span>
          <span className="submit-arrow" aria-hidden="true">→</span>
        </button>
      </form>
    </AuthPanel>
  )
}
