import type { Metadata } from 'next'
import '../../styles/globals.css'
import './shenzhen.css'

export const metadata: Metadata = {
  title: '선전 졸업여행 맛집/스팟',
  description: '선전 졸업여행 장소 & 크루 모집 플랫폼',
  viewport: 'width=device-width, initial-scale=1, maximum-scale=1, user-scalable=no',
}

export default function ShenzhenLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="ko">
      <body style={{ margin: 0, padding: 0, background: '#000' }}>
        {children}
      </body>
    </html>
  )
}
