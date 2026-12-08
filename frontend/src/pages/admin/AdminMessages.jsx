import { CheckCheck, Inbox, Mail, Trash2 } from 'lucide-react'
import { useEffect, useState } from 'react'
import api from '../../services/api'

export default function AdminMessages() {
  const [messages, setMessages] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  useEffect(() => {
    let active = true
    api.get('/admin/messages')
      .then((response) => active && setMessages(response.data))
      .catch((requestError) => active && setError(requestError.response?.data?.message || 'Could not load enquiries.'))
      .finally(() => active && setLoading(false))
    return () => { active = false }
  }, [])

  const markRead = async (id) => {
    try {
      await api.put(`/admin/messages/${id}/read`)
      setMessages((current) => current.map((message) => message.id === id ? { ...message, isRead: true } : message))
    } catch (requestError) {
      setError(requestError.response?.data?.message || 'Could not update the enquiry.')
    }
  }

  const removeMessage = async (id) => {
    if (!window.confirm('Delete this enquiry permanently?')) return
    try {
      await api.delete(`/admin/messages/${id}`)
      setMessages((current) => current.filter((message) => message.id !== id))
    } catch (requestError) {
      setError(requestError.response?.data?.message || 'Could not delete the enquiry.')
    }
  }

  const unreadCount = messages.filter((message) => !message.isRead).length

  return (
    <div className="admin-page">
      <div className="admin-page-heading">
        <div><p className="admin-eyebrow">Customer communication</p><h1>Enquiries</h1><p>Read messages submitted through the Morning Mug contact page and reply by email.</p></div>
        <span className="admin-message-count"><Mail size={16} /> {unreadCount} unread</span>
      </div>

      {error && <div className="admin-alert error">{error}</div>}

      {loading ? (
        <div className="admin-loading"><span className="loader" />Loading enquiries…</div>
      ) : messages.length ? (
        <div className="admin-message-list">
          {messages.map((message) => (
            <article className={message.isRead ? 'read' : 'unread'} key={message.id}>
              <div className="admin-message-meta">
                <span className="admin-message-avatar">{message.name.slice(0, 1).toUpperCase()}</span>
                <div><strong>{message.name}</strong><a href={`mailto:${message.email}`}>{message.email}</a></div>
                <time>{new Date(message.createdAt).toLocaleString()}</time>
              </div>
              <p>{message.message}</p>
              <div className="admin-message-actions">
                <a className="admin-btn admin-btn-primary" href={`mailto:${message.email}?subject=Your Morning Mug enquiry`}>Reply</a>
                {!message.isRead && <button className="admin-btn admin-btn-ghost" type="button" onClick={() => markRead(message.id)}><CheckCheck size={16} /> Mark read</button>}
                <button className="admin-icon-btn danger" type="button" onClick={() => removeMessage(message.id)} aria-label={`Delete message from ${message.name}`}><Trash2 size={16} /></button>
              </div>
            </article>
          ))}
        </div>
      ) : (
        <div className="admin-inline-empty admin-message-empty"><Inbox size={34} /><strong>No enquiries yet</strong><span>Messages from the contact page will appear here.</span></div>
      )}
    </div>
  )
}
