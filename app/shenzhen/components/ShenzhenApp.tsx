'use client'
import { useState, useEffect, useRef, useCallback } from 'react'
import { Search, Calendar, Crosshair, X } from 'lucide-react'
import type { Place, SearchResult } from '../../../types/shenzhen'
import { CATEGORY_COLORS, DATE_FILTER_OPTIONS } from '../../../types/shenzhen'
import { getSupabaseClient } from '../../../lib/supabase'
import PlaceSheet from './PlaceSheet'
import RegistrationSheet from './RegistrationSheet'

declare global {
  interface Window {
    _AMapSecurityConfig: { securityJsCode: string }
    AMap: AMapNamespace
  }
}

interface AMapNamespace {
  Map: new (container: string, opts: Record<string, unknown>) => AMapInstance
  PlaceSearch: new (opts: Record<string, unknown>) => AMapPlaceSearch
  Geolocation: new (opts: Record<string, unknown>) => AMapGeolocation
  Marker: new (opts: Record<string, unknown>) => AMapMarker
  Icon: new (opts: Record<string, unknown>) => unknown
  Size: new (w: number, h: number) => unknown
  Pixel: new (x: number, y: number) => unknown
  event: { addListener: (obj: unknown, event: string, fn: unknown) => void }
}

interface AMapInstance {
  setCenter: (lnglat: [number, number]) => void
  setZoom: (zoom: number) => void
  add: (marker: AMapMarker) => void
  remove: (marker: AMapMarker) => void
  clearMap: () => void
  destroy: () => void
}

interface AMapPlaceSearch {
  search: (keyword: string, cb: (status: string, result: { poiList?: { pois: AmapPOIRaw[] } }) => void) => void
}

interface AMapGeolocation {
  getCurrentPosition: (cb: (status: string, result: { position?: { lng: number; lat: number } }) => void) => void
}

interface AMapMarker {
  setPosition?: (pos: [number, number]) => void
  on?: (event: string, fn: () => void) => void
}

interface AmapPOIRaw {
  id: string
  name: string
  address: string | { street?: string }
  location: { lng: number; lat: number }
}

function createPinSVG(color: string): string {
  return `data:image/svg+xml;charset=utf-8,${encodeURIComponent(`
    <svg xmlns="http://www.w3.org/2000/svg" width="28" height="36" viewBox="0 0 28 36">
      <path d="M14 0C6.268 0 0 6.268 0 14c0 9.625 14 22 14 22S28 23.625 28 14C28 6.268 21.732 0 14 0z" fill="${color}" stroke="white" stroke-width="2"/>
      <circle cx="14" cy="13" r="5" fill="white" opacity="0.9"/>
    </svg>
  `)}`
}

export default function ShenzhenApp() {
  const mapRef = useRef<AMapInstance | null>(null)
  const mapContainerRef = useRef<HTMLDivElement>(null)
  const markersRef = useRef<Map<string, AMapMarker>>(new Map())
  const gpsMarkerRef = useRef<AMapMarker | null>(null)
  const [mapReady, setMapReady] = useState(false)

  const [query, setQuery] = useState('')
  const [searchResults, setSearchResults] = useState<SearchResult[]>([])
  const [searching, setSearching] = useState(false)

  const [dateFilter, setDateFilter] = useState('all')
  const [showDatePicker, setShowDatePicker] = useState(false)

  const [places, setPlaces] = useState<Place[]>([])
  const [selectedPlace, setSelectedPlace] = useState<Place | null>(null)
  const [pendingPOI, setPendingPOI] = useState<SearchResult | null>(null)

  const [toast, setToast] = useState('')

  const showToast = useCallback((msg: string) => {
    setToast(msg)
    setTimeout(() => setToast(''), 2500)
  }, [])

  // Load Amap
  useEffect(() => {
    if (typeof window === 'undefined') return

    const amapKey = process.env.NEXT_PUBLIC_AMAP_KEY || ''
    const secCode = process.env.NEXT_PUBLIC_AMAP_SECURITY_CODE || ''

    if (!amapKey) {
      console.warn('Amap key not set')
      setMapReady(true)
      return
    }

    window._AMapSecurityConfig = { securityJsCode: secCode }

    const script = document.createElement('script')
    script.src = `https://webapi.amap.com/maps?v=2.0&key=${amapKey}&plugin=AMap.PlaceSearch,AMap.Geolocation`
    script.async = true
    script.onload = () => {
      if (!mapContainerRef.current) return
      const map = new window.AMap.Map('amap-container', {
        center: [114.0579, 22.5431],
        zoom: 13,
        mapStyle: 'amap://styles/fresh',
      })
      mapRef.current = map
      setMapReady(true)
    }
    document.head.appendChild(script)

    return () => {
      mapRef.current?.destroy()
    }
  }, [])

  // Load places + Realtime sync
  useEffect(() => {
    fetch('/shenzhen/api/places')
      .then(r => r.json())
      .then(data => Array.isArray(data) && setPlaces(data))
      .catch(console.error)

    const sb = getSupabaseClient()
    const channel = sb
      .channel('places-realtime')
      .on('postgres_changes', { event: 'INSERT', schema: 'public', table: 'places' }, payload => {
        setPlaces(prev => [payload.new as Place, ...prev])
      })
      .on('postgres_changes', { event: 'DELETE', schema: 'public', table: 'places' }, payload => {
        setPlaces(prev => prev.filter(p => p.id !== (payload.old as Place).id))
      })
      .subscribe()

    return () => { sb.removeChannel(channel) }
  }, [])

  // Render markers
  useEffect(() => {
    if (!mapReady || !mapRef.current) return

    const filtered = places.filter(p => {
      if (dateFilter === 'all') return true
      if (dateFilter === 'undecided') return !p.visit_date
      return p.visit_date === dateFilter
    })

    // Remove old markers
    markersRef.current.forEach(m => {
      try { (mapRef.current as AMapInstance & { remove: (m: AMapMarker) => void }).remove(m) } catch {}
    })
    markersRef.current.clear()

    filtered.forEach(place => {
      if (!window.AMap) return
      const marker = new window.AMap.Marker({
        position: [place.longitude, place.latitude],
        icon: new window.AMap.Icon({
          size: new window.AMap.Size(28, 36),
          image: createPinSVG(CATEGORY_COLORS[place.main_category]),
          imageSize: new window.AMap.Size(28, 36),
        }),
        offset: new window.AMap.Pixel(-14, -36),
        title: place.name_ko,
      })
      marker.on?.('click', () => setSelectedPlace(place))
      mapRef.current!.add(marker)
      markersRef.current.set(place.id, marker)
    })
  }, [places, dateFilter, mapReady])

  // Search
  async function handleSearch(q: string) {
    setQuery(q)
    if (!q.trim()) { setSearchResults([]); return }

    setSearching(true)
    try {
      let keyword = q

      // Check if Chinese
      const isChinese = /[一-鿿]/.test(q)
      if (!isChinese) {
        const res = await fetch('/shenzhen/api/search', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ query: q }),
        })
        const data = await res.json()
        keyword = data.translated_zh || q
      }

      if (!window.AMap || !window.AMap.PlaceSearch) {
        setSearching(false)
        return
      }

      const ps = new window.AMap.PlaceSearch({ city: '深圳市', pageSize: 8 })
      ps.search(keyword, (status, result) => {
        if (status === 'complete' && result.poiList?.pois) {
          const results: SearchResult[] = result.poiList.pois.map((poi: AmapPOIRaw) => ({
            amap_id: poi.id,
            name_zh: poi.name,
            pinyin: '',
            address_zh: typeof poi.address === 'string' ? poi.address : (poi.address?.street || ''),
            latitude: poi.location.lat,
            longitude: poi.location.lng,
          }))
          setSearchResults(results)
        }
        setSearching(false)
      })
    } catch {
      setSearching(false)
    }
  }

  async function handleSelectPOI(poi: SearchResult) {
    setQuery(poi.name_zh)
    setSearchResults([])

    // Duplicate check
    const res = await fetch('/shenzhen/api/places', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ amap_id: poi.amap_id, _check_only: true }),
    })
    const data = await res.json()

    if (data.duplicate) {
      const existing = places.find(p => p.id === data.id)
      if (existing && mapRef.current) {
        mapRef.current.setCenter([existing.longitude, existing.latitude])
        mapRef.current.setZoom(16)
        setTimeout(() => setSelectedPlace(existing), 300)
      }
      showToast('이미 등록된 장소입니다! 해당 장소 카드로 이동합니다.')
    } else {
      mapRef.current?.setCenter([poi.longitude, poi.latitude])
      mapRef.current?.setZoom(16)
      setPendingPOI(poi)
    }
  }

  async function handleRegister(data: Record<string, unknown>) {
    const res = await fetch('/shenzhen/api/places', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(data),
    })
    const result = await res.json()
    if (res.ok && !result.duplicate) {
      setPlaces(prev => [result, ...prev])
      setPendingPOI(null)
      setQuery('')
      showToast('장소가 등록되었습니다! 🎉')
      setTimeout(() => setSelectedPlace(result), 300)
    }
  }

  function handleGPS() {
    if (!window.AMap || !mapRef.current) return
    const geo = new window.AMap.Geolocation({
      enableHighAccuracy: true,
      timeout: 10000,
    })
    geo.getCurrentPosition((status, result) => {
      if (status === 'complete' && result.position) {
        const { lng, lat } = result.position
        mapRef.current!.setCenter([lng, lat])
        mapRef.current!.setZoom(15)

        // Remove old GPS marker
        if (gpsMarkerRef.current) {
          try { (mapRef.current as AMapInstance & { remove: (m: AMapMarker) => void }).remove(gpsMarkerRef.current) } catch {}
        }

        // Create GPS pulse element
        const div = document.createElement('div')
        div.className = 'gps-pulse'
        const marker = new window.AMap.Marker({
          position: [lng, lat],
          content: div,
          offset: new window.AMap.Pixel(-8, -8),
        })
        mapRef.current!.add(marker)
        gpsMarkerRef.current = marker
      } else {
        showToast('위치를 가져올 수 없습니다.')
      }
    })
  }

  const activeDateLabel = DATE_FILTER_OPTIONS.find(d => d.value === dateFilter)?.label || '전체'

  return (
    <div className="app-container">
      {/* Map */}
      <div id="amap-container" ref={mapContainerRef} style={{ width: '100%', height: '100%' }}>
        {!process.env.NEXT_PUBLIC_AMAP_KEY && (
          <div style={{
            width: '100%', height: '100%',
            background: 'linear-gradient(135deg, #e8f4f8 0%, #d1e8f0 50%, #c8e0ea 100%)',
            display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center',
            color: '#5b8fa8', gap: 12
          }}>
            <div style={{ fontSize: 48 }}>🗺️</div>
            <div style={{ fontSize: 16, fontWeight: 600 }}>선전 여행 지도</div>
            <div style={{ fontSize: 13, color: '#7ba0b3', textAlign: 'center', padding: '0 32px' }}>
              .env.local에 NEXT_PUBLIC_AMAP_KEY를 설정하면<br />Amap이 활성화됩니다
            </div>
            {places.length > 0 && (
              <div style={{ marginTop: 16, fontSize: 13, color: '#5b8fa8' }}>
                📍 등록된 장소: {places.length}개
              </div>
            )}
          </div>
        )}
      </div>

      {/* Search bar */}
      <div className="search-bar">
        <div className="search-input-wrapper">
          <Search size={18} color="#999" />
          <input
            className="search-input"
            placeholder="장소 검색 (한글/영문/중국어)"
            value={query}
            onChange={e => handleSearch(e.target.value)}
          />
          {query && (
            <button
              onClick={() => { setQuery(''); setSearchResults([]) }}
              style={{ background: 'none', border: 'none', cursor: 'pointer', color: '#ccc', padding: 0, display: 'flex' }}
            >
              <X size={16} />
            </button>
          )}
        </div>

        {(searchResults.length > 0 || searching) && (
          <div className="search-results">
            {searching && (
              <div style={{ padding: '14px 16px', color: '#999', fontSize: 13 }}>검색 중...</div>
            )}
            {searchResults.map(r => (
              <div key={r.amap_id} className="search-result-item" onClick={() => handleSelectPOI(r)}>
                <div className="search-result-name">{r.name_zh}</div>
                {r.pinyin && <div className="search-result-pinyin">{r.pinyin}</div>}
                <div className="search-result-address">{r.address_zh}</div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Date filter FAB */}
      <button className="fab-date" onClick={() => setShowDatePicker(v => !v)}>
        <Calendar size={14} />
        {activeDateLabel === '전체보기' ? '전체' : activeDateLabel}
      </button>

      {/* Date popover */}
      {showDatePicker && (
        <div className="date-popover">
          {DATE_FILTER_OPTIONS.map(opt => (
            <button
              key={opt.value}
              className={`date-chip ${dateFilter === opt.value ? 'active' : ''}`}
              onClick={() => { setDateFilter(opt.value); setShowDatePicker(false) }}
            >
              {opt.label}
            </button>
          ))}
        </div>
      )}

      {/* GPS FAB */}
      <button className="fab-gps" onClick={handleGPS}>
        <Crosshair size={20} />
      </button>

      {/* Toast */}
      {toast && <div className="toast">{toast}</div>}

      {/* Place detail sheet */}
      {selectedPlace && !pendingPOI && (
        <PlaceSheet place={selectedPlace} onClose={() => setSelectedPlace(null)} />
      )}

      {/* Registration sheet */}
      {pendingPOI && (
        <RegistrationSheet
          poi={pendingPOI}
          onClose={() => setPendingPOI(null)}
          onSubmit={handleRegister}
        />
      )}

      {/* Overlay to close date picker */}
      {showDatePicker && (
        <div
          style={{ position: 'absolute', inset: 0, zIndex: 150 }}
          onClick={() => setShowDatePicker(false)}
        />
      )}
    </div>
  )
}
