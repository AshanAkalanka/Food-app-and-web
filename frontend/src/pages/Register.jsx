import {
  useState,
} from 'react'

import {
  Link,
  useNavigate,
} from 'react-router-dom'

import { UserPlus } from 'lucide-react'
import logo from '../assets/logo.png'
import { useAuth } from '../context/AuthContext'

export default function Register() {
  const [form, setForm] = useState({
    name: '',
    email: '',
    password: '',
    confirmPassword: '',
  })

  const [error, setError] = useState('')
  const [submitting, setSubmitting] =
    useState(false)

  const { register } = useAuth()
  const navigate = useNavigate()

  const handleChange = (event) => {
    setForm((current) => ({
      ...current,
      [event.target.name]: event.target.value,
    }))
  }

  const handleSubmit = async (event) => {
    event.preventDefault()

    if (form.password !== form.confirmPassword) {
      setError('Passwords do not match.')
      return
    }

    setSubmitting(true)
    setError('')

    try {
      await register(
        form.name,
        form.email,
        form.password,
      )

      navigate('/')
    } catch (requestError) {
      setError(
        requestError.response?.data?.message ||
          'Could not create your account.',
      )
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <section className="auth-page register-page">
      <div className="auth-image-panel register-image">
        <div>
          <p className="eyebrow light">
            Join Morning Mug
          </p>

          <h1>
            Make every coffee moment yours.
          </h1>
        </div>
      </div>

      <div className="auth-form-panel">
        <form
          className="auth-form"
          onSubmit={handleSubmit}
        >
          <Link to="/" className="auth-brand-link" title="Return to Home">
            <img src={logo} alt="Morning Mug" className="auth-brand-logo" />
            <span>Morning Mug</span>
          </Link>
          <p className="eyebrow">
            New customer
          </p>

          <h2>Create an account</h2>

          <p className="auth-intro">
            Save your details and view your
            previous orders.
          </p>

          {error && (
            <p className="message error-message">
              {error}
            </p>
          )}

          <label htmlFor="name">
            Full name
          </label>

          <input
            id="name"
            name="name"
            type="text"
            value={form.name}
            onChange={handleChange}
            required
          />

          <label htmlFor="email">
            Email address
          </label>

          <input
            id="email"
            name="email"
            type="email"
            value={form.email}
            onChange={handleChange}
            required
          />

          <label htmlFor="password">
            Password
          </label>

          <input
            id="password"
            name="password"
            type="password"
            minLength="8"
            value={form.password}
            onChange={handleChange}
            required
          />

          <label htmlFor="confirmPassword">
            Confirm password
          </label>

          <input
            id="confirmPassword"
            name="confirmPassword"
            type="password"
            minLength="8"
            value={form.confirmPassword}
            onChange={handleChange}
            required
          />

          <button
            className="button primary-button full-button"
            type="submit"
            disabled={submitting}>
            <UserPlus size={18} />
            {submitting
              ? 'Creating account...'
              : 'Create account'}
          </button>

          <p className="auth-switch">
            Already registered?{' '}
            <Link to="/login">
              Sign in
            </Link>
          </p>
        </form>
      </div>
    </section>
  )
}
