import { useEffect, useRef, useState, useCallback } from 'react'
import L from 'leaflet'
import 'leaflet/dist/leaflet.css'
import { Maximize2, ZoomIn, ZoomOut, MapPin, Compass, Navigation } from 'lucide-react'

export const BRANCH_COORDS = {
  colombo: [6.9034, 79.8540],
  kandy: [7.2906, 80.6337],
  galle: [6.0275, 80.2170],
  negombo: [7.2088, 79.8358],
  kurunegala: [7.4863, 80.3623],
}

export const getBranchCoords = (branch) => {
  if (!branch) return [6.9034, 79.8540]
  const text = `${branch.name || ''} ${branch.address || ''}`.toLowerCase()
  for (const [key, coords] of Object.entries(BRANCH_COORDS)) {
    if (text.includes(key)) return coords
  }
  return [6.9034, 79.8540]
}

const createMarkerIcon = (branch, isSelected) => {
  const shortName = (branch.name || '').replace('Morning Mug -', '').trim()
  return L.divIcon({
    className: 'leaflet-branch-marker-container',
    html: `
      <div class="leaflet-branch-pin ${isSelected ? 'is-active' : ''}">
        <div class="leaflet-branch-pulse"></div>
        <div class="leaflet-branch-bubble">
          <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round">
            <path d="M18 8h1a4 4 0 0 1 0 8h-1"></path>
            <path d="M2 8h16v9a4 4 0 0 1-4 4H6a4 4 0 0 1-4-4V8z"></path>
            <line x1="6" y1="1" x2="6" y2="4"></line>
            <line x1="10" y1="1" x2="10" y2="4"></line>
            <line x1="14" y1="1" x2="14" y2="4"></line>
          </svg>
        </div>
        <div class="leaflet-branch-label">
          <span>${shortName}</span>
        </div>
      </div>
    `,
    iconSize: [38, 48],
    iconAnchor: [19, 44],
    popupAnchor: [0, -44],
  })
}

export default function BranchMap({ branches = [], selectedBranch = null, onSelectBranch }) {
  const mapContainerRef = useRef(null)
  const mapInstanceRef = useRef(null)
  const markersRef = useRef({})
  const [currentZoom, setCurrentZoom] = useState(8)

  const handleFitAll = useCallback(() => {
    if (!mapInstanceRef.current || !branches.length) return
    const coordsList = branches.map(getBranchCoords)
    const bounds = L.latLngBounds(coordsList)
    mapInstanceRef.current.fitBounds(bounds, {
      padding: [45, 45],
      maxZoom: 12,
    })
  }, [branches])

  // Initialize Map
  useEffect(() => {
    if (!mapContainerRef.current) return
    if (mapInstanceRef.current) return

    const initialCoords = selectedBranch
      ? getBranchCoords(selectedBranch)
      : [7.2, 80.4]

    const map = L.map(mapContainerRef.current, {
      center: initialCoords,
      zoom: selectedBranch ? 12 : 8,
      zoomControl: false,
      scrollWheelZoom: false,
      attributionControl: false,
    })

    // High performance CartoDB Voyager tiles - elegant muted aesthetic suited for boutique coffee brands
    L.tileLayer(
      'https://{s}.basemaps.cartocdn.com/rastertiles/voyager/{z}/{x}/{y}{r}.png',
      {
        maxZoom: 19,
        subdomains: 'abcd',
      }
    ).addTo(map)

    map.on('zoomend', () => {
      setCurrentZoom(map.getZoom())
    })

    mapInstanceRef.current = map

    return () => {
      map.remove()
      mapInstanceRef.current = null
      markersRef.current = {}
    }
  }, [])

  // Update Markers
  useEffect(() => {
    const map = mapInstanceRef.current
    if (!map || !branches.length) return

    // Clear previous markers
    Object.values(markersRef.current).forEach((m) => m.remove())
    markersRef.current = {}

    branches.forEach((branch) => {
      const coords = getBranchCoords(branch)
      const isSelected = (selectedBranch?._id || selectedBranch?.id) === (branch._id || branch.id)
      const icon = createMarkerIcon(branch, isSelected)

      const marker = L.marker(coords, { icon }).addTo(map)

      marker.on('click', () => {
        if (onSelectBranch) {
          onSelectBranch(branch)
        }
      })

      const id = String(branch._id || branch.id)
      markersRef.current[id] = marker
    })
  }, [branches, selectedBranch, onSelectBranch])

  // Fly to selected branch when selection changes
  useEffect(() => {
    const map = mapInstanceRef.current
    if (!map || !selectedBranch) return

    const coords = getBranchCoords(selectedBranch)
    map.flyTo(coords, 13.5, {
      duration: 1.2,
      easeLinearity: 0.25,
    })
  }, [selectedBranch])

  return (
    <div className="modern-branch-map-container">
      {/* Map Element */}
      <div ref={mapContainerRef} className="modern-branch-leaflet-map" />

      {/* Floating Header Badge */}
      <div className="map-floating-header">
        <div className="map-badge-network">
          <span className="map-live-dot" />
          <strong>Morning Mug Network</strong>
          <span>· {branches.length} Houses in Sri Lanka</span>
        </div>
      </div>

      {/* Floating Action Controls */}
      <div className="map-floating-controls">
        <button
          type="button"
          className="map-control-btn"
          onClick={handleFitAll}
          title="Fit all Sri Lankan branches"
          aria-label="View all branches"
        >
          <Maximize2 size={16} />
          <span>All Houses</span>
        </button>

        <div className="map-zoom-pill">
          <button
            type="button"
            className="map-zoom-btn"
            onClick={() => mapInstanceRef.current?.zoomIn()}
            title="Zoom in"
            aria-label="Zoom in"
          >
            <ZoomIn size={16} />
          </button>
          <button
            type="button"
            className="map-zoom-btn"
            onClick={() => mapInstanceRef.current?.zoomOut()}
            title="Zoom out"
            aria-label="Zoom out"
          >
            <ZoomOut size={16} />
          </button>
        </div>
      </div>

      {/* Floating Selected Branch Status (Bottom Left) */}
      {selectedBranch && (
        <div className="map-floating-selection">
          <div className="map-selection-dot" />
          <div className="map-selection-text">
            <strong>{selectedBranch.name.replace('Morning Mug -', '').trim()}</strong>
            <small>{selectedBranch.type || 'Café & Roastery'}</small>
          </div>
          <a
            href={`https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(selectedBranch.name + ' ' + selectedBranch.address)}`}
            target="_blank"
            rel="noopener noreferrer"
            className="map-selection-link"
            title="Open in Google Maps"
          >
            <Navigation size={13} />
            <span>Maps</span>
          </a>
        </div>
      )}
    </div>
  )
}
