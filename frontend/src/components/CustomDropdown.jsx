import { useEffect, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import { ChevronDown, Check } from 'lucide-react'

export default function CustomDropdown({
  value,
  onChange,
  options = [],
  placeholder = 'Select...',
  icon: DefaultIcon = null,
  name,
  id,
  disabled = false,
  className = '',
  ariaLabel,
  required = false,
}) {
  const [isOpen, setIsOpen] = useState(false)
  const [menuStyle, setMenuStyle] = useState({})
  const containerRef = useRef(null)
  const menuRef = useRef(null)

  // Normalize options to objects: { value, label, icon }
  const normalizedOptions = options.map((opt) => {
    if (typeof opt === 'object' && opt !== null) {
      return {
        value: opt.value !== undefined ? opt.value : opt.id,
        label: opt.label || opt.name || String(opt.value),
        icon: opt.icon || null,
        description: opt.description || null,
      }
    }
    return { value: opt, label: String(opt), icon: null }
  })

  const selectedOption = normalizedOptions.find(
    (opt) => String(opt.value) === String(value)
  )

  const handleSelect = (option) => {
    if (disabled) return
    setIsOpen(false)
    if (onChange) {
      const fakeEvent = {
        target: { name, value: option.value },
        currentTarget: { name, value: option.value },
      }
      onChange(fakeEvent, option.value)
    }
  }

  // Calculate and update position relative to viewport
  useEffect(() => {
    if (!isOpen) return

    const updatePosition = () => {
      if (!containerRef.current) return
      const rect = containerRef.current.getBoundingClientRect()
      const spaceBelow = window.innerHeight - rect.bottom
      const spaceAbove = rect.top
      const menuHeight = Math.min(normalizedOptions.length * 44 + 16, 260)
      const openUp = spaceBelow < menuHeight && spaceAbove > spaceBelow

      setMenuStyle({
        position: 'fixed',
        left: `${rect.left}px`,
        width: `${Math.max(rect.width, 165)}px`,
        top: openUp ? 'auto' : `${rect.bottom + 4}px`,
        bottom: openUp ? `${window.innerHeight - rect.top + 4}px` : 'auto',
        zIndex: 99999,
      })
    }

    updatePosition()

    const handleScrollOrResize = () => {
      updatePosition()
    }

    window.addEventListener('scroll', handleScrollOrResize, true)
    window.addEventListener('resize', handleScrollOrResize)

    return () => {
      window.removeEventListener('scroll', handleScrollOrResize, true)
      window.removeEventListener('resize', handleScrollOrResize)
    }
  }, [isOpen, normalizedOptions.length])

  // Close when clicking outside
  useEffect(() => {
    const handleClickOutside = (event) => {
      if (
        containerRef.current &&
        !containerRef.current.contains(event.target) &&
        menuRef.current &&
        !menuRef.current.contains(event.target)
      ) {
        setIsOpen(false)
      }
    }
    const handleKeyDown = (event) => {
      if (event.key === 'Escape') setIsOpen(false)
    }

    if (isOpen) {
      document.addEventListener('mousedown', handleClickOutside)
      document.addEventListener('keydown', handleKeyDown)
    }
    return () => {
      document.removeEventListener('mousedown', handleClickOutside)
      document.removeEventListener('keydown', handleKeyDown)
    }
  }, [isOpen])

  const SelectedIcon = selectedOption?.icon || DefaultIcon

  return (
    <div
      ref={containerRef}
      className={`custom-dropdown-container ${className} ${isOpen ? 'is-open' : ''} ${disabled ? 'is-disabled' : ''}`}
    >
      <button
        type="button"
        id={id}
        className="custom-dropdown-trigger"
        onClick={() => !disabled && setIsOpen((prev) => !prev)}
        disabled={disabled}
        aria-haspopup="listbox"
        aria-expanded={isOpen}
        aria-label={ariaLabel || placeholder}
      >
        <div className="custom-dropdown-trigger-content">
          {SelectedIcon && (
            <span className="custom-dropdown-icon">
              <SelectedIcon size={18} />
            </span>
          )}
          <span className="custom-dropdown-label">
            {selectedOption ? selectedOption.label : placeholder}
          </span>
        </div>
        <ChevronDown
          size={16}
          className={`custom-dropdown-chevron ${isOpen ? 'rotated' : ''}`}
        />
      </button>

      {/* Hidden input for form submission / validation */}
      {name && (
        <input
          type="hidden"
          name={name}
          value={value ?? ''}
          required={required}
        />
      )}

      {isOpen &&
        createPortal(
          <ul
            ref={menuRef}
            style={menuStyle}
            className="custom-dropdown-menu"
            role="listbox"
          >
            {normalizedOptions.map((opt) => {
              const isSelected = String(opt.value) === String(value)
              const OptionIcon = opt.icon || DefaultIcon
              return (
                <li
                  key={String(opt.value)}
                  role="option"
                  aria-selected={isSelected}
                  className={`custom-dropdown-item ${isSelected ? 'selected' : ''}`}
                  onClick={() => handleSelect(opt)}
                >
                  <div className="custom-dropdown-item-left">
                    {OptionIcon && (
                      <span className="custom-dropdown-item-icon">
                        <OptionIcon size={17} />
                      </span>
                    )}
                    <div className="custom-dropdown-item-text">
                      <span className="custom-dropdown-item-label">
                        {opt.label}
                      </span>
                      {opt.description && (
                        <small className="custom-dropdown-item-desc">
                          {opt.description}
                        </small>
                      )}
                    </div>
                  </div>
                  {isSelected && (
                    <Check size={16} className="custom-dropdown-check" />
                  )}
                </li>
              )
            })}
          </ul>,
          document.body
        )}
    </div>
  )
}
