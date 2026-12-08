import {
  ArrowRight,
  Coffee,
  Leaf,
  MapPin,
  Store,
  Compass,
} from 'lucide-react'
import { Link } from 'react-router-dom'
import { useEffect, useState, useMemo } from 'react'

import api from '../services/api'
import coffeeImg from '../assets/coffee.png'
import sriLankaMapImg from '../assets/sri-lanka-map.png'

const EXACT_MAP_COORDS = {
  colombo: { left: 20.8, top: 70.8, district: 'Colombo' },
  kandy: { left: 44.8, top: 62.2, district: 'Kandy' },
  galle: { left: 31.0, top: 92.0, district: 'Galle' },
  negombo: { left: 19.8, top: 65.5, district: 'Negombo' },
  kurunegala: { left: 36.5, top: 57.5, district: 'Kurunegala' },
}

const resolveBranchInfo = (branch) => {
  const text = `${branch.name || ''} ${branch.address || ''}`.toLowerCase()
  for (const [key, val] of Object.entries(EXACT_MAP_COORDS)) {
    if (text.includes(key)) {
      return {
        ...branch,
        district: val.district,
        coord: { left: val.left, top: val.top },
      }
    }
  }
  return {
    ...branch,
    district: (branch.name || 'Branch').replace('Morning Mug -', '').trim(),
    coord: { left: 20.8, top: 70.8 },
  }
}




export default function About() {
  const [branches, setBranches] = useState([])
  const [selectedBranch, setSelectedBranch] = useState(null)
  const [hoveredBranch, setHoveredBranch] = useState(null)

  useEffect(() => {
    async function loadBranches() {
      try {
        const response = await api.get('/branches').catch(() => ({ data: [] }))
        const raw = Array.isArray(response.data)
          ? response.data
          : Array.isArray(response.data?.value)
            ? response.data.value
            : []

        const validBranches = raw.length > 0 ? raw : [
          {
            _id: '1',
            id: 1,
            name: 'Morning Mug - Colombo 03',
            type: 'Flagship Cafe & Roastery',
            address: '42 Galle Road, Colombo 03, Sri Lanka',
          },
          {
            _id: '2',
            id: 2,
            name: 'Morning Mug - Kandy City Center',
            type: 'Cafe & Espresso Bar',
            address: 'Level 2, Kandy City Centre, Kandy',
          },
          {
            _id: '3',
            id: 3,
            name: 'Morning Mug - Galle Fort',
            type: 'Heritage Coastal Cafe',
            address: '18 Church Street, Galle Fort',
          },
        ]

        setBranches(validBranches)
        setSelectedBranch(validBranches[0])
      } catch (err) {
        console.error('Could not load branches in About:', err)
      }
    }

    loadBranches()
  }, [])

  const resolvedBranches = useMemo(
    () => branches.map(resolveBranchInfo),
    [branches]
  )

  return (
    <>
      <section className="about-story-section container">
        <div className="about-story-layout">
          <div className="about-story-image-wrap">
            <img
              src={coffeeImg}
              alt="Morning Mug coffee"
              className="about-coffee-img"
            />
          </div>

          <div className="story-content">
            <p className="eyebrow">Coffee with character</p>
            <h2>A bright neighbourhood coffee house</h2>
            <p>
              Morning Mug brings together carefully selected coffee, modern design and a
              relaxed space made for conversation, quiet breaks and everyday rituals.
            </p>
            <p>
              Every drink is made to order. Every detail is considered to help you pause,
              meet and enjoy the moment—whether you stay for a while or take your cup to go.
            </p>
            <Link className="button primary-button" to="/menu">
              Find your favourite
              <ArrowRight size={18} />
            </Link>
          </div>
        </div>
      </section>

      {/* Café Network - Locations across Sri Lanka Section (Integrated before What Matters to Us) */}
      <section className="section container about-locations-section">
        <div className="section-heading-row reference-heading">
          <div className="section-heading">
            <p className="eyebrow">Café Network</p>
            <h2>Locations across Sri Lanka</h2>
          </div>

          <span className="heading-rule" aria-hidden="true" />

          <Link className="heading-action" to="/menu">
            Explore all branches
            <ArrowRight size={18} />
          </Link>
        </div>

        <p className="section-heading-description">
          Handcrafted coffee, freshly baked pastries, and warm neighbourhood hospitality across our Sri Lankan houses.
        </p>

        <div className="about-locations-grid">
          {/* Left Column: Minimal Branches List (Without Buttons) */}
          <div className="about-branches-list">
            {resolvedBranches.map((branch, index) => {
              const isSelected = selectedBranch?._id === branch._id
              const isHovered = hoveredBranch?._id === branch._id
              const isActive = isSelected || isHovered
              const BranchIcon = index === 0 ? Coffee : index === 1 ? Store : Compass

              return (
                <div
                  key={branch._id || branch.id || index}
                  className={`about-branch-min-card ${isActive ? 'active' : ''}`}
                  onClick={() => setSelectedBranch(branch)}
                  onMouseEnter={() => setHoveredBranch(branch)}
                  onMouseLeave={() => setHoveredBranch(null)}
                >
                  <div className="about-branch-min-icon">
                    <BranchIcon size={20} strokeWidth={2} />
                  </div>

                  <div className="about-branch-min-content">
                    <span className="about-branch-min-type">
                      {String(index + 1).padStart(2, '0')} · {branch.type || 'Cafe & Roastery'}
                    </span>
                    <h4 className="about-branch-min-title">{branch.name}</h4>
                    <p className="about-branch-min-address">
                      <MapPin size={12} />
                      <span>{branch.address}</span>
                    </p>
                  </div>
                </div>
              )
            })}
          </div>

          {/* Right Column: Sleek Compact Sri Lanka Map with Exact Pins */}
          <div className="about-map-container">
            <div className="about-map-card">
              <img
                src={sriLankaMapImg}
                alt="Morning Mug branches on Sri Lanka map"
                className="about-map-img"
              />

              {resolvedBranches.map((branch, index) => {
                const isActive =
                  selectedBranch?._id === branch._id ||
                  hoveredBranch?._id === branch._id
                const { left, top } = branch.coord || { left: 20.8, top: 70.8 }

                return (
                  <div
                    key={branch._id || branch.id || index}
                    className={`about-map-pin ${isActive ? 'active' : ''}`}
                    style={{ left: `${left}%`, top: `${top}%` }}
                    onClick={() => setSelectedBranch(branch)}
                    onMouseEnter={() => setHoveredBranch(branch)}
                    onMouseLeave={() => setHoveredBranch(null)}
                    title={branch.name}
                  >
                    <span className="about-map-pin-pulse" />
                    <div className="about-map-pin-body">
                      <MapPin size={14} className="about-map-pin-icon" />
                    </div>
                    {isActive && (
                      <div className="about-map-pin-tooltip">
                        <strong>{(branch.district || branch.name.replace('Morning Mug -', '')).trim()}</strong>
                        <span>{branch.name}</span>
                      </div>
                    )}
                  </div>
                )
              })}
            </div>
          </div>
        </div>
      </section>

    </>
  )
}
