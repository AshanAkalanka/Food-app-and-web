import { CheckCircle2, Mail, MapPin, MessageCircle, Phone, Send } from 'lucide-react'
import { useState } from 'react'
import api from '../services/api'

const initialForm = {
  name: '',
  email: '',
  message: '',
}

export default function Contact() {
  const [form, setForm] = useState(initialForm)
  const [submitting, setSubmitting] = useState(false)
  const [error, setError] = useState('')
  const [sent, setSent] = useState(false)

  const updateField = (event) => {
    const { name, value } = event.target
    setForm((current) => ({ ...current, [name]: value }))
    setSent(false)
  }

  const submitMessage = async (event) => {
    event.preventDefault()
    setSubmitting(true)
    setError('')
    setSent(false)

    try {
      await api.post('/contact', form)
      setForm(initialForm)
      setSent(true)
    } catch (requestError) {
      setError(requestError.response?.data?.message || 'Could not send your message. Please try again.')
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <section className="contact-page">
      <div className="container contact-layout">
        <div className="contact-intro">
          <p className="contact-eyebrow">Coffee · food · good company</p>
          <h1>
            <span>Speak to</span>
            Our Team
          </h1>
          <p className="contact-intro-copy">
            Planning a visit, arranging a group order or simply want to say hello?
            We would love to hear from you.
          </p>

          <div className="contact-details">
            <a href="tel:+94771234567">
              <Phone size={21} />
              <span><strong>Telephone</strong><small>+94 77 123 4567</small></span>
            </a>
            <a href="https://wa.me/94771234567" target="_blank" rel="noreferrer">
              <MessageCircle size={21} />
              <span><strong>WhatsApp</strong><small>+94 77 123 4567</small></span>
            </a>
            <a href="mailto:hello@morningmug.lk">
              <Mail size={21} />
              <span><strong>Email</strong><small>hello@morningmug.lk</small></span>
            </a>
            <div>
              <MapPin size={21} />
              <span><strong>Address</strong><small>Colombo, Sri Lanka</small></span>
            </div>
          </div>
        </div>

        <div className="contact-photo">
          <img
            src="https://images.unsplash.com/photo-1445116572660-236099ec97a0?auto=format&fit=crop&w=1300&q=90"
            alt="The welcoming interior of a modern neighbourhood coffee shop"
          />
        </div>

        <form className="contact-form" onSubmit={submitMessage}>
          <div className="contact-form-heading">
            <p className="contact-eyebrow">Send an enquiry</p>
            <h2>How can we help?</h2>
          </div>

          <label htmlFor="contact-name">Your name <span>*</span></label>
          <input id="contact-name" name="name" type="text" minLength="2" maxLength="100" value={form.name} onChange={updateField} required />

          <label htmlFor="contact-email">Email <span>*</span></label>
          <input id="contact-email" name="email" type="email" maxLength="180" value={form.email} onChange={updateField} required />

          <label htmlFor="contact-message">Your message <span>*</span></label>
          <textarea id="contact-message" name="message" rows="7" minLength="10" maxLength="3000" value={form.message} onChange={updateField} required />
          <small className="contact-character-count">{form.message.length} / 3000</small>

          {error && <p className="contact-form-message error" role="alert">{error}</p>}
          {sent && <p className="contact-form-message success" role="status"><CheckCircle2 size={17} /> Thank you. Your message has been received.</p>}

          <button type="submit" disabled={submitting}>
            {submitting ? 'Sending…' : 'Send message'}
            <Send size={16} />
          </button>
        </form>
      </div>
    </section>
  )
}
