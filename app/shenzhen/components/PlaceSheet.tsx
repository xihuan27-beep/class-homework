'use client'
import { useState, useEffect, useCallback } from 'react'
import { MapPin, X, Users, Car } from 'lucide-react'
import type { Place, CrewMember } from '../../../types/shenzhen'
import { CATEGORY_COLORS } from '../../../types/shenzhen'

interface PlaceSheetProps {
  place: Place
  onClose: () => void
}

export default function PlaceSheet({ place, onClose }: PlaceSheetProps) {
  const [crew, setCrew] = useState<CrewMember[]>([])
  const [nickname, setNickname] = useState('')
  const [joining, setJoining] = useState(false)

  const loadCrew = useCallback(async () => {
    const res = await fetch(`/shenzhen/api/crew?place_id=${place.id}`)
    if (res.ok) setCrew(await res.json())
  }, [place.id])

  useEffect(() => {
    loadCrew()
  }, [loadCrew])

  async function joinCrew() {
    if (!nickname.trim()) return
    setJoining(true)
    const res = await fetch('/shenzhen/api/crew', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ place_id: place.id, nickname: nickname.trim() }),
    })
    if (res.ok) {
      const newMember = await res.json()
      setCrew(prev => [...prev, newMember])
      setNickname('')
    }
    setJoining(false)
  }

  async function removeCrew(id: string) {
    const res = await fetch(`/shenzhen/api/crew?id=${id}`, { method: 'DELETE' })
    if (res.ok) setCrew(prev => prev.filter(m => m.id !== id))
  }

  const catColor = CATEGORY_COLORS[place.main_category]
  const didiApp = `didi:////?toLat=${place.latitude}&toLng=${place.longitude}&toName=${encodeURIComponent(place.name_zh)}&toAddress=${encodeURIComponent(place.address_zh)}`
  const didiWeb = `https://common.diditaxi.com.cn/general/webEntry?toLat=${place.latitude}&toLng=${place.longitude}&toName=${encodeURIComponent(place.name_zh)}`

  function openDidi() {
    window.location.href = didiApp
    setTimeout(() => { window.open(didiWeb, '_blank') }, 1200)
  }

  const dateLabel = place.visit_date
    ? new Date(place.visit_date + 'T00:00:00').toLocaleDateString('ko-KR', { month: 'long', day: 'numeric', weekday: 'short' })
    : '일정 미정'

  return (
    <div className="sheet-overlay" onClick={e => e.target === e.currentTarget && onClose()}>
      <div className="sheet-content" onClick={e => e.stopPropagation()}>
        <div className="sheet-handle" />
        <div className="sheet-body">
          {/* Close */}
          <div style={{ display: 'flex', justifyContent: 'flex-end', marginBottom: 2 }}>
            <button onClick={onClose} style={{ background: 'none', border: 'none', cursor: 'pointer', color: '#ccc', padding: 2 }}>
              <X size={18} />
            </button>
          </div>

          {/* Place name */}
          <div className="place-name-zh">{place.name_zh}</div>
          {place.pinyin && <div className="place-pinyin">{place.pinyin}</div>}
          <div className="place-name-ko">⭐ {place.name_ko}</div>

          {/* Category badge */}
          <span
            className="category-badge"
            style={{ background: catColor + '20', color: catColor }}
          >
            🏷️ {place.main_category} &gt; {place.sub_category}
          </span>

          {/* Date/Time info */}
          <div style={{ display: 'flex', gap: 6, marginTop: 8, flexWrap: 'wrap' }}>
            <span className="info-chip">📅 {dateLabel}</span>
            {place.time_slot && <span className="info-chip">⏰ {place.time_slot}</span>}
          </div>

          {/* Address & DiDi */}
          <div className="place-address" onClick={openDidi}>
            <MapPin size={16} color="#999" />
            <span className="address-text">{place.address_zh}</span>
          </div>
          <button className="didi-btn" onClick={openDidi}>
            <Car size={16} />
            🚖 DiDi 호출
          </button>

          {/* Memo */}
          {place.memo && (
            <div className="place-memo">
              💬 &ldquo;{place.memo}&rdquo;
            </div>
          )}

          <div className="divider" />

          {/* Crew */}
          <div className="crew-title">
            <Users size={15} />
            돌격 크루 ({crew.length}명) · {dateLabel}
          </div>

          <div className="crew-chips">
            {crew.map(m => (
              <span key={m.id} className="crew-chip">
                {m.nickname}
                <button className="crew-remove" onClick={() => removeCrew(m.id)}>✕</button>
              </span>
            ))}
            {crew.length === 0 && (
              <span style={{ fontSize: 13, color: '#bbb' }}>아직 참여한 크루가 없어요</span>
            )}
          </div>

          <div className="crew-join">
            <input
              className="crew-input"
              placeholder="닉네임 입력"
              value={nickname}
              onChange={e => setNickname(e.target.value)}
              onKeyDown={e => e.key === 'Enter' && joinCrew()}
            />
            <button className="crew-join-btn" onClick={joinCrew} disabled={joining || !nickname.trim()}>
              + 크루 참여
            </button>
          </div>
        </div>
      </div>
    </div>
  )
}
