'use client'

import { useState, useEffect } from 'react'
import { AcceptCookies } from '@/components/design/accept-cookies'
import { SOZLUK } from '@/lib/marketing/sozluk'
import { CEREZ_OLAYI, cerezKarariniOku, cerezKarariniYaz } from '@/lib/privacy/cerez-onay'
import { yerelYol } from '@/lib/marketing/dil'
import { useMarketingDil } from './use-marketing-dil'

export function CookiesBanner() {
  const [visible, setVisible] = useState(false)
  const { dil } = useMarketingDil()
  const t = SOZLUK[dil].cerez

  useEffect(() => {
    const uygula = () => setVisible(cerezKarariniOku() === null)
    uygula()
    window.addEventListener(CEREZ_OLAYI, uygula)
    return () => window.removeEventListener(CEREZ_OLAYI, uygula)
  }, [])

  if (!visible) return null

  return (
    <div
      className="rossoCookiesBanner"
      aria-live="polite"
      role="dialog"
      aria-label={t.bildirimEtiketi}
    >
      <style>{`
        .rossoCookiesBanner {
          position: fixed;
          right: 1.5rem;
          bottom: 1.5rem;
          width: min(calc(100vw - 2rem), 360px);
          z-index: 48;
          animation: rossoCookieEnter 0.32s cubic-bezier(0.23, 1, 0.32, 1);
        }
        @keyframes rossoCookieEnter {
          from { opacity: 0; transform: translateY(14px); }
          to   { opacity: 1; transform: translateY(0); }
        }
        @media (max-width: 600px) {
          .rossoCookiesBanner {
            right: auto;
            left: 50%;
            transform: translateX(-50%);
            bottom: calc(68px + env(safe-area-inset-bottom, 0px) + 0.75rem);
            width: min(calc(100vw - 1.5rem), 360px);
            animation: rossoCookieEnterMobile 0.32s cubic-bezier(0.23, 1, 0.32, 1);
          }
          @keyframes rossoCookieEnterMobile {
            from { opacity: 0; transform: translateX(-50%) translateY(14px); }
            to   { opacity: 1; transform: translateX(-50%) translateY(0); }
          }
        }
        @media (prefers-reduced-motion: reduce) {
          .rossoCookiesBanner { animation: none; }
        }
      `}</style>
      <AcceptCookies
        onAccept={() => {
          cerezKarariniYaz('kabul')
          setVisible(false)
        }}
        onDecline={() => {
          cerezKarariniYaz('ret')
          setVisible(false)
        }}
        privacyPolicyHref={yerelYol(dil, '/privacy')}
        metin={t}
      />
    </div>
  )
}
