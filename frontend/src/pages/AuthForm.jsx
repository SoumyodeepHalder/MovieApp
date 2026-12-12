import { useState } from 'react'
import { Link, Navigate, useLocation } from 'react-router-dom'
import { useAuth } from '../auth'

const FORMS = {
  login: {
    title: 'Log in',
    fields: [
      ['username', 'Username', 'text', 'username'],
      ['password', 'Password', 'password', 'current-password'],
    ],
    other: ['New here?', '/signup', 'Create an account'],
  },
  signup: {
    title: 'Sign up',
    fields: [
      ['username', 'Username', 'text', 'username'],
      ['email', 'Email', 'email', 'email'],
      ['password1', 'Password (at least 8 characters)', 'password', 'new-password'],
      ['password2', 'Confirm password', 'password', 'new-password'],
    ],
    other: ['Already have an account?', '/login', 'Log in'],
  },
}

export default function AuthForm({ mode }) {
  const auth = useAuth()
  const { state } = useLocation()
  const [values, setValues] = useState({})
  const [errors, setErrors] = useState({})
  const [message, setMessage] = useState('')
  const [busy, setBusy] = useState(false)
  const { title, fields, other } = FORMS[mode]

  // Covers both "already logged in" and "just logged in".
  if (auth.user) return <Navigate to={state?.from || '/'} replace />

  const submit = async (event) => {
    event.preventDefault()
    setBusy(true)
    setErrors({})
    setMessage('')
    try {
      await auth[mode](values)
    } catch (error) {
      if (error.fields) setErrors(error.fields)
      else setMessage(error.message)
      setBusy(false)
    }
  }

  return (
    <div className="container page auth">
      <h1 className="page-title">{title}</h1>
      {message && <div className="alert alert-danger" role="alert">{message}</div>}
      <form onSubmit={submit}>
        {fields.map(([name, label, type, autoComplete]) => (
          <div className="mb-3" key={name}>
            <label className="form-label" htmlFor={name}>{label}</label>
            <input
              id={name}
              className={`form-control ${errors[name] ? 'is-invalid' : ''}`}
              type={type}
              autoComplete={autoComplete}
              required
              value={values[name] ?? ''}
              onChange={(e) => setValues({ ...values, [name]: e.target.value })}
            />
            {errors[name] && <div className="invalid-feedback">{errors[name].join(' ')}</div>}
          </div>
        ))}
        <button className="btn btn-accent w-100" type="submit" disabled={busy || !auth.ready}>
          {busy ? 'Please wait…' : title}
        </button>
      </form>
      <p className="mt-3 text-secondary">
        {other[0]} <Link to={other[1]} state={state}>{other[2]}</Link>
      </p>
    </div>
  )
}
