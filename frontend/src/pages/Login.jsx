import {
  useState,
} from 'react'

import {
  Link,
  useLocation,
  useNavigate,
} from 'react-router-dom'
import { LogIn } from 'lucide-react'
import logo from '../assets/logo.png'

import { useAuth } from '../context/AuthContext'

export default function Login() {
  const [form, setForm] = useState({
    email: '',
    password: '',
  })

  const [error, setError] = useState('')
  const [submitting, setSubmitting] =
    useState(false)

  const { login } = useAuth()
  const navigate = useNavigate()
  const location = useLocation()

  const destination =
    location.state?.from || '/'

  const handleChange = (event) => {
    setForm((current) => ({
      ...current,
      [event.target.name]: event.target.value,
    }))
  }

  const handleSubmit = async (event) => {
    event.preventDefault()

    setSubmitting(true)
    setError('')

    try {
      await login(form.email, form.password)
      navigate(destination, { replace: true })
    } catch (requestError) {
      setError(
        requestError.response?.data?.message ||
          'Could not sign in.',
      )
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <section className="auth-page">
      <div className="auth-image-panel login-image">
        <div>
          <p className="eyebrow light">
            Welcome back
          </p>

          <h1>
            Your next cup is waiting.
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
            Customer account
          </p>

          <h2>Sign in</h2>

          <p className="auth-intro">
            Sign in to place an order and view
            your order history.
          </p>

          {error && (
            <p className="message error-message">
              {error}
            </p>
          )}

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
            value={form.password}
            onChange={handleChange}
            required
          />

          <button
            className="button primary-button full-button"
            type="submit"
            disabled={submitting}
          >
            <LogIn size={18} />
            {submitting
              ? 'Signing in...'
              : 'Sign in'}
          </button>

          <p className="auth-switch">
            Do not have an account?{' '}
            <Link to="/register">
              Create one
            </Link>
          </p>


        </form>
      </div>
    </section>
  )
}