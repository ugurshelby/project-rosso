'use client'

import { useState, useEffect } from 'react'
import { AcceptCookies } from '@/components/design/accept-cookies'

const STORAGE_KEY = 'rosso_cookies_accepted'

export function CookiesBanner() {
  const [visible, setVisible] = useState(false)

  useEffect(() => {
    const stored = localStorage.getItem(STORAGE_KEY)
    if (!stored) setVisible(true) // eslint-disable-line react-hooks/set-state-in-effect
  }, [])

  function dismiss() {
    localStorage.setItem(STORAGE_KEY, 'true')
    setVisible(false)
  }

  if (!visible) return null

  return (
    <div
      className="rosso-cookie-banner"
      style={{
        position: 'fixed',
        bottom: '1.5rem',
        left: '50%',
        transform: 'translateX(-50%)',
        zIndex: 50,
      }}
      aria-live="polite"
      role="dialog"
      aria-label="Çerez bildirimi"
    >
      <style>{`
        .rosso-cookie-banner {
          animation: slideUp 0.35s cubic-bezier(0.16,1,0.3,1);
        }
        @keyframes slideUp {
          from { opacity: 0; transform: translateX(-50%) translateY(20px); }
          to   { opacity: 1; transform: translateX(-50%) translateY(0); }
        }
        @media (prefers-reduced-motion: reduce) {
          .rosso-cookie-banner { animation: none; }
        }
      `}</style>
      <AcceptCookies onAccept={dismiss} onDecline={dismiss} />
    </div>
  )
}
