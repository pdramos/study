import { ImageResponse } from 'next/og'

export const alt = 'StudyAI — a tua IA para estudar'
export const size = { width: 1200, height: 630 }
export const contentType = 'image/png'

export default function Image() {
  return new ImageResponse(
    (
      <div
        style={{
          height: '100%',
          width: '100%',
          display: 'flex',
          flexDirection: 'column',
          justifyContent: 'center',
          padding: '80px',
          background: 'linear-gradient(140deg, #1f1d31 0%, #3a2f6e 100%)',
          color: '#ffffff',
          fontFamily: 'sans-serif',
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: 18, fontSize: 34, fontWeight: 700 }}>
          <div
            style={{
              width: 56,
              height: 56,
              borderRadius: 16,
              background: 'linear-gradient(140deg, #9888ff, #6655d9)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              fontSize: 30,
            }}
          >
            ✦
          </div>
          StudyAI
        </div>
        <div style={{ fontSize: 66, fontWeight: 800, lineHeight: 1.12, marginTop: 40, maxWidth: 940 }}>
          Estuda com um plano claro e uma IA que explica passo a passo.
        </div>
        <div style={{ fontSize: 30, marginTop: 30, color: '#c4bfd9' }}>
          7.º ao 12.º ano · Português de Portugal
        </div>
      </div>
    ),
    size,
  )
}
