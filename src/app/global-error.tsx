'use client'

import { ERROR_PAGE_THEME } from '@/lib/error-page-theme'

// Kök layout'u da saran son hata sınırı — kendi <html>/<body>'sini render eder.
// CSS değişkenleri burada güvenilir değil; token sabitleri kullanılır.
export default function GlobalError({
  reset,
}: {
  error: Error & { digest?: string }
  reset: () => void
}) {
  const t = ERROR_PAGE_THEME
  return (
    <html lang="tr">
      <body
        style={{
          minHeight: '100dvh',
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          justifyContent: 'center',
          gap: '12px',
          fontFamily: 'system-ui, sans-serif',
          background: t.bg,
          color: t.text,
          textAlign: 'center',
          padding: '32px',
        }}
      >
        <h1 style={{ fontSize: '24px', fontWeight: 600 }}>Bir şeyler ters gitti</h1>
        <p style={{ color: t.muted, maxWidth: 380 }}>
          Uygulama beklenmedik bir hatayla karşılaştı. Tekrar dene.
        </p>
        <button
          type="button"
          onClick={reset}
          style={{
            marginTop: 8,
            background: t.accent,
            color: t.onAccent,
            border: 'none',
            borderRadius: 8,
            padding: '8px 20px',
            fontSize: 14,
            fontWeight: 500,
            cursor: 'pointer',
          }}
        >
          Tekrar dene
        </button>
      </body>
    </html>
  )
}
