'use client'
import { useState } from 'react'
import { X } from 'lucide-react'
import type { MainCategory, TimeSlot } from '../../../types/shenzhen'
import { VISIT_DATES, TIME_SLOTS, SUB_CATEGORIES, CATEGORY_COLORS } from '../../../types/shenzhen'

interface RegSheetProps {
  poi: {
    amap_id: string
    name_zh: string
    pinyin: string
    address_zh: string
    latitude: number
    longitude: number
  }
  onClose: () => void
  onSubmit: (data: Record<string, unknown>) => Promise<void>
}

export default function RegistrationSheet({ poi, onClose, onSubmit }: RegSheetProps) {
  const [nameKo, setNameKo] = useState('')
  const [memo, setMemo] = useState('')
  const [visitDate, setVisitDate] = useState<string | null | undefined>(undefined)
  const [timeSlot, setTimeSlot] = useState<TimeSlot | undefined>(undefined)
  const [mainCat, setMainCat] = useState<MainCategory | undefined>(undefined)
  const [subCat, setSubCat] = useState<string | undefined>(undefined)
  const [loading, setLoading] = useState(false)

  const canSubmit = nameKo.trim() && visitDate !== undefined && timeSlot && mainCat && subCat

  async function handleSubmit() {
    if (!canSubmit) return
    setLoading(true)
    await onSubmit({
      amap_id: poi.amap_id,
      name_zh: poi.name_zh,
      pinyin: poi.pinyin,
      name_ko: nameKo.trim(),
      address_zh: poi.address_zh,
      latitude: poi.latitude,
      longitude: poi.longitude,
      main_category: mainCat,
      sub_category: subCat,
      visit_date: visitDate,
      time_slot: timeSlot,
      memo: memo.trim() || null,
    })
    setLoading(false)
  }

  return (
    <div className="sheet-overlay" onClick={e => e.target === e.currentTarget && onClose()}>
      <div className="sheet-content" onClick={e => e.stopPropagation()}>
        <div className="sheet-handle" />
        <div className="reg-sheet">
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 4 }}>
            <div className="reg-title">장소 등록</div>
            <button onClick={onClose} style={{ background: 'none', border: 'none', cursor: 'pointer', color: '#999', padding: 4 }}>
              <X size={20} />
            </button>
          </div>

          {/* POI Info Preview */}
          <div style={{ padding: '10px 12px', background: '#f8f8f8', borderRadius: 10, marginBottom: 16 }}>
            <div style={{ fontWeight: 700, fontSize: 15 }}>{poi.name_zh}</div>
            {poi.pinyin && <div style={{ fontSize: 12, color: '#888', marginTop: 2 }}>{poi.pinyin}</div>}
            <div style={{ fontSize: 12, color: '#aaa', marginTop: 2 }}>{poi.address_zh}</div>
          </div>

          {/* Korean name */}
          <div className="reg-field">
            <label className="reg-label">한글 이름 / 별칭 *</label>
            <input
              className="reg-input"
              placeholder="예) 딤섬 1등 맛집"
              value={nameKo}
              onChange={e => setNameKo(e.target.value)}
            />
          </div>

          {/* Visit Date */}
          <div className="reg-field">
            <label className="reg-label">방문 날짜 *</label>
            <div className="chip-group">
              {VISIT_DATES.map(d => (
                <button
                  key={d.label}
                  className={`chip ${visitDate === d.value ? 'selected' : ''}`}
                  onClick={() => setVisitDate(d.value)}
                >
                  {d.label}
                </button>
              ))}
            </div>
          </div>

          {/* Time Slot */}
          <div className="reg-field">
            <label className="reg-label">시간대 *</label>
            <div className="chip-group">
              {TIME_SLOTS.map(t => (
                <button
                  key={t}
                  className={`chip ${timeSlot === t ? 'selected' : ''}`}
                  onClick={() => setTimeSlot(t)}
                >
                  {t}
                </button>
              ))}
            </div>
          </div>

          {/* Category */}
          <div className="reg-field">
            <label className="reg-label">카테고리 *</label>
            <div className="chip-group">
              {(['식사', '주전부리', '액티비티'] as MainCategory[]).map(cat => (
                <button
                  key={cat}
                  className={`chip cat-${cat} ${mainCat === cat ? 'selected' : ''}`}
                  style={mainCat === cat ? { background: CATEGORY_COLORS[cat], borderColor: CATEGORY_COLORS[cat], color: 'white' } : {}}
                  onClick={() => { setMainCat(cat); setSubCat(undefined) }}
                >
                  {cat}
                </button>
              ))}
            </div>
            {mainCat && (
              <div className="chip-group" style={{ marginTop: 8 }}>
                {SUB_CATEGORIES[mainCat].map(sub => (
                  <button
                    key={sub}
                    className={`chip ${subCat === sub ? 'selected' : ''}`}
                    onClick={() => setSubCat(sub)}
                  >
                    {sub}
                  </button>
                ))}
              </div>
            )}
          </div>

          {/* Memo */}
          <div className="reg-field">
            <label className="reg-label">메모 (선택)</label>
            <textarea
              className="reg-input"
              placeholder="예) 새우딤섬 필수, 1인 100위안"
              value={memo}
              onChange={e => setMemo(e.target.value)}
              rows={2}
              style={{ resize: 'none', fontFamily: 'inherit' }}
            />
          </div>

          <button
            className="reg-submit"
            onClick={handleSubmit}
            disabled={!canSubmit || loading}
          >
            {loading ? '등록 중...' : '+ 장소 등록하기'}
          </button>
        </div>
      </div>
    </div>
  )
}
