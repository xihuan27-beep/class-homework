export type MainCategory = '식사' | '주전부리' | '액티비티'
export type TimeSlot = '오전' | '오후' | '늦은밤' | '일정 무관'

export interface Place {
  id: string
  amap_id: string | null
  name_zh: string
  pinyin: string | null
  name_ko: string
  address_zh: string
  latitude: number
  longitude: number
  main_category: MainCategory
  sub_category: string
  visit_date: string | null
  time_slot: TimeSlot | null
  memo: string | null
  created_at: string
}

export interface CrewMember {
  id: string
  place_id: string
  nickname: string
  created_at: string
}

export interface AmapPOI {
  id: string
  name: string
  address: string
  location: { lng: number; lat: number }
  cityname?: string
}

export interface SearchResult {
  amap_id: string
  name_zh: string
  pinyin: string
  address_zh: string
  latitude: number
  longitude: number
}

export const CATEGORY_COLORS: Record<MainCategory, string> = {
  '식사': '#F97316',
  '주전부리': '#10B981',
  '액티비티': '#6366F1',
}

export const SUB_CATEGORIES: Record<MainCategory, string[]> = {
  '식사': ['아침', '점심', '저녁', '야식', '늦은밤'],
  '주전부리': ['카페', '디저트', '베이커리', '바/클럽', '맥주 한잔'],
  '액티비티': ['골프', '마사지', '탐방', '쇼핑'],
}

export const VISIT_DATES = [
  { label: '1/21(수)', value: '2026-01-21' },
  { label: '1/22(목)', value: '2026-01-22' },
  { label: '1/23(금)', value: '2026-01-23' },
  { label: '1/24(토)', value: '2026-01-24' },
  { label: '1/25(일)', value: '2026-01-25' },
  { label: '1/26(월)', value: '2026-01-26' },
  { label: '일정 미정', value: null },
]

export const TIME_SLOTS: TimeSlot[] = ['오전', '오후', '늦은밤', '일정 무관']

export const DATE_FILTER_OPTIONS = [
  { label: '전체보기', value: 'all' },
  { label: '1월 21일(수)', value: '2026-01-21' },
  { label: '1월 22일(목)', value: '2026-01-22' },
  { label: '1월 23일(금)', value: '2026-01-23' },
  { label: '1월 24일(토)', value: '2026-01-24' },
  { label: '1월 25일(일)', value: '2026-01-25' },
  { label: '1월 26일(월)', value: '2026-01-26' },
  { label: '일정 미정', value: 'undecided' },
]
