import { ImagePlus, LoaderCircle, UploadCloud, X } from 'lucide-react'
import { useEffect, useRef, useState } from 'react'
import api from '../../services/api'

const ACCEPTED_TYPES = [
  'image/jpeg',
  'image/jpg',
  'image/pjpeg',
  'image/jfif',
  'image/png',
  'image/x-png',
  'image/webp',
]
const MAX_FILE_SIZE = 5 * 1024 * 1024

const isImageFile = (file) => {
  if (!file) return false
  if (file.type && ACCEPTED_TYPES.includes(file.type.toLowerCase())) return true
  const name = file.name?.toLowerCase() || ''
  return (
    name.endsWith('.jpg') ||
    name.endsWith('.jpeg') ||
    name.endsWith('.png') ||
    name.endsWith('.webp') ||
    name.endsWith('.jfif')
  )
}

export default function ImageUpload({ value, onChange, label = 'Image' }) {
  const inputRef = useRef(null)
  const [uploading, setUploading] = useState(false)
  const [dragging, setDragging] = useState(false)
  const [error, setError] = useState('')
  const [imgError, setImgError] = useState(false)

  useEffect(() => {
    setImgError(false)
  }, [value])

  const uploadFile = async (file) => {
    setError('')

    if (!file || !isImageFile(file)) {
      setError('Choose a JPG, PNG or WebP image.')
      return
    }

    if (file.size > MAX_FILE_SIZE) {
      setError('Image must be smaller than 5 MB.')
      return
    }

    const body = new FormData()
    body.append('image', file)
    setUploading(true)

    try {
      let response
      try {
        response = await api.post('/admin/uploads/images', body, {
          headers: { 'Content-Type': 'multipart/form-data' },
        })
      } catch (adminErr) {
        // Fallback to general /upload endpoint if admin route fails
        response = await api.post('/upload', body, {
          headers: { 'Content-Type': 'multipart/form-data' },
        })
      }

      const uploadedUrl = response.data?.imageUrl || response.data?.url
      if (uploadedUrl) {
        setImgError(false)
        onChange(uploadedUrl)
      } else {
        throw new Error('Image URL was not returned by server.')
      }
    } catch (requestError) {
      setError(requestError.response?.data?.message || requestError.message || 'Could not upload this image.')
    } finally {
      setUploading(false)
    }
  }

  return (
    <div className="admin-form-group admin-image-field">
      <label>{label}</label>
      <div
        className={`image-dropzone ${dragging ? 'is-dragging' : ''} ${value ? 'has-image' : ''}`}
        onDragEnter={(event) => { event.preventDefault(); setDragging(true) }}
        onDragOver={(event) => event.preventDefault()}
        onDragLeave={() => setDragging(false)}
        onDrop={(event) => {
          event.preventDefault()
          setDragging(false)
          uploadFile(event.dataTransfer.files[0])
        }}
      >
        {value ? (
          <>
            {!imgError ? (
              <img
                src={value}
                alt="Upload preview"
                onError={() => setImgError(true)}
              />
            ) : (
              <div className="image-broken-placeholder">
                <ImagePlus size={32} />
                <span>Could not load image preview</span>
              </div>
            )}
            <div className="image-preview-actions">
              <button
                type="button"
                className="admin-btn admin-btn-light"
                onClick={() => inputRef.current?.click()}
                title="Replace image with new file"
              >
                <UploadCloud size={16} /> Replace
              </button>
              <button
                type="button"
                className="admin-icon-btn danger"
                onClick={() => {
                  setImgError(false)
                  onChange('')
                }}
                aria-label="Remove image"
                title="Remove image"
              >
                <X size={17} />
              </button>
            </div>
          </>
        ) : (
          <button type="button" className="image-upload-prompt" onClick={() => inputRef.current?.click()} disabled={uploading}>
            {uploading ? <LoaderCircle className="spin" size={28} /> : <ImagePlus size={28} />}
            <strong>{uploading ? 'Uploading image…' : 'Drop an image here or browse'}</strong>
            <span>JPG, PNG or WebP · up to 5 MB</span>
          </button>
        )}
        <input
          ref={inputRef}
          className="visually-hidden"
          type="file"
          accept="image/jpeg,image/jpg,image/pjpeg,image/png,image/x-png,image/webp"
          onChange={(event) => {
            uploadFile(event.target.files[0])
            event.target.value = ''
          }}
        />
      </div>

      {error && <p className="field-error">{error}</p>}
    </div>
  )
}
