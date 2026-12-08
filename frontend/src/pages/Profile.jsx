import {
  ArrowRight,
  Camera,
  Coffee,
  LayoutDashboard,
  ToggleRight,
  PackageCheck,
  LoaderCircle,
  ShieldCheck,
  UserRound,
  Trash2,
} from 'lucide-react'
import { useRef, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'
import api from '../services/api'

export default function Profile() {
  const { user, isAdmin, logout, updateUser } = useAuth()
  const navigate = useNavigate()
  const fileInputRef = useRef(null)
  const [uploading, setUploading] = useState(false)
  const [photoError, setPhotoError] = useState('')

  const handleLogout = () => {
    logout()
    navigate('/')
  }

  const initials = user.name
    .split(' ')
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0].toUpperCase())
    .join('')

  const uploadProfileImage = async (event) => {
    const file = event.target.files[0]
    event.target.value = ''
    if (!file) return

    if (!['image/jpeg', 'image/png', 'image/webp'].includes(file.type)) {
      setPhotoError('Choose a JPG, PNG or WebP image.')
      return
    }
    if (file.size > 5 * 1024 * 1024) {
      setPhotoError('Profile pictures must be smaller than 5 MB.')
      return
    }

    const body = new FormData()
    body.append('image', file)
    setUploading(true)
    setPhotoError('')

    try {
      const response = await api.post('/auth/profile-image', body)
      updateUser(response.data)
    } catch (requestError) {
      setPhotoError(requestError.response?.data?.message || 'Could not update your profile picture.')
    } finally {
      setUploading(false)
    }
  }

  const removeProfileImage = async () => {
    setUploading(true)
    setPhotoError('')
    try {
      const response = await api.delete('/auth/profile-image')
      updateUser(response.data)
    } catch (requestError) {
      setPhotoError(requestError.response?.data?.message || 'Could not remove your profile picture.')
    } finally {
      setUploading(false)
    }
  }

  return (
    <section className="profile-page">
      <div className="container profile-container">
        <header className="details-page-heading">
          <p className="eyebrow">Your Morning Mug account</p>
          <h1>Your details</h1>
          <p>Review your account information and manage your profile photo.</p>
        </header>

        <div className="details-photo-row">
          <div className="details-avatar-wrap">
            <div className={`details-avatar ${user.profileImageUrl ? 'has-photo' : ''}`} aria-hidden="true">
              {user.profileImageUrl
                ? <img src={user.profileImageUrl} alt="" />
                : initials}
            </div>
            <button
              className="details-avatar-camera"
              type="button"
              onClick={() => fileInputRef.current?.click()}
              disabled={uploading}
              aria-label={user.profileImageUrl ? 'Replace profile picture' : 'Add profile picture'}
            >
              {uploading ? <LoaderCircle className="spin" size={16} /> : <Camera size={16} />}
            </button>
          </div>

          <div className="details-photo-copy">
            <strong>{user.name}</strong>
            <div>
              <button type="button" onClick={() => fileInputRef.current?.click()} disabled={uploading}>
                {user.profileImageUrl ? 'Edit account photo' : 'Add account photo'}
              </button>
              {user.profileImageUrl && (
                <button className="remove" type="button" onClick={removeProfileImage} disabled={uploading}>
                  <Trash2 size={13} /> Remove
                </button>
              )}
            </div>
            <small>JPG, PNG or WebP · maximum 5 MB</small>
          </div>

          <span className="details-role-badge">
            {isAdmin ? <ShieldCheck size={15} /> : <UserRound size={15} />}
            {isAdmin ? 'Administrator' : 'Customer'}
          </span>

          <input
            ref={fileInputRef}
            className="visually-hidden"
            type="file"
            accept="image/jpeg,image/png,image/webp"
            onChange={uploadProfileImage}
          />
        </div>

        {photoError && <p className="details-photo-error">{photoError}</p>}

        <section className="details-section">
          <div className="details-section-heading">
            <div>
              <h2>Personal information</h2>
              <p>The information connected to your Morning Mug account.</p>
            </div>
            <div className="details-heading-actions">
              <button type="button" onClick={() => fileInputRef.current?.click()} disabled={uploading}>
                <Camera size={14} /> Edit photo
              </button>
              <Link to={isAdmin ? '/admin' : '/orders'}>
                {isAdmin ? 'Open dashboard' : 'View orders'}
              </Link>
            </div>
          </div>

          <dl className="details-information-card">
            <div>
              <dt>Full name</dt>
              <dd>{user.name}</dd>
            </div>
            <div>
              <dt>Email address</dt>
              <dd>{user.email}</dd>
            </div>
            <div>
              <dt>Account type</dt>
              <dd>{isAdmin ? 'Administrator' : 'Customer'}</dd>
            </div>
            <div>
              <dt>Account status</dt>
              <dd><span className="details-status-dot" /> Active</dd>
            </div>
          </dl>
        </section>

        <section className="details-section">
          <div className="details-section-heading">
            <div>
              <h2>Account access</h2>
              <p>Useful places connected to your account.</p>
            </div>
          </div>

          <div className="details-access-card">
            <Link to={isAdmin ? '/admin' : '/orders'}>
              <span className="details-access-icon">
                {isAdmin ? <LayoutDashboard size={19} /> : <PackageCheck size={19} />}
              </span>
              <span>
                <strong>{isAdmin ? 'Admin dashboard' : 'My orders'}</strong>
                <small>{isAdmin ? 'Manage products, orders and users' : 'Track and review your recent orders'}</small>
              </span>
              <ArrowRight size={18} />
            </Link>

            <Link to="/menu">
              <span className="details-access-icon"><Coffee size={19} /></span>
              <span>
                <strong>Browse the menu</strong>
                <small>Find your next coffee or fresh bite</small>
              </span>
              <ArrowRight size={18} />
            </Link>
          </div>
        </section>

        <div className="profile-signout-panel details-signout-panel">
          <div>
            <strong>Finished for now?</strong>
            <span>Sign out securely from this device.</span>
          </div>
          <button className="profile-logout-button" type="button" onClick={handleLogout}>
            <ToggleRight size={18} /> Logout
          </button>
        </div>
      </div>
    </section>
  )
}
