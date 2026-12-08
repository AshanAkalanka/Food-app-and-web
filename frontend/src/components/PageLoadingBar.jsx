import { useEffect, useState } from 'react'
import { useLocation } from 'react-router-dom'

export default function PageLoadingBar() {
  const location = useLocation()
  const [progress, setProgress] = useState(0)
  const [visible, setVisible] = useState(false)

  useEffect(() => {
    // Show top progress bar on route / search changes
    setVisible(true)
    setProgress(28)

    const t1 = setTimeout(() => setProgress(72), 80)
    const t2 = setTimeout(() => setProgress(100), 260)
    const t3 = setTimeout(() => setVisible(false), 460)
    const t4 = setTimeout(() => setProgress(0), 660)

    return () => {
      clearTimeout(t1)
      clearTimeout(t2)
      clearTimeout(t3)
      clearTimeout(t4)
    }
  }, [location.pathname, location.search])

  if (!visible && progress === 0) return null

  return (
    <div
      className="page-loading-bar-track"
      aria-hidden="true"
      style={{
        position: 'fixed',
        top: 0,
        left: 0,
        width: '100%',
        height: '3px',
        zIndex: 999999,
        pointerEvents: 'none',
        overflow: 'hidden',
        opacity: visible ? 1 : 0,
        transition: 'opacity 0.22s ease',
      }}
    >
      <div
        className="page-loading-bar-fill"
        style={{
          height: '100%',
          width: `${progress}%`,
          background: 'linear-gradient(90deg, #176447, #34d399, #176447)',
          boxShadow: '0 0 12px rgba(52, 211, 153, 0.8), 0 0 4px rgba(23, 100, 71, 0.6)',
          transition: progress === 0 ? 'none' : 'width 0.28s cubic-bezier(0.16, 1, 0.3, 1)',
        }}
      />
    </div>
  )
}
