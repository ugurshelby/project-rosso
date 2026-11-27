'use client'

import { useTransition } from 'react'
import { useRouter } from 'next/navigation'
import { setLocale } from '@/lib/i18n/actions'
import { LOCALES, type Locale } from '@/lib/i18n/locales'
import { common } from '@/lib/i18n/messages/en/common'

export function LanguageSwitch({ locale }: { locale: Locale }) {
  const router = useRouter()
  const [isPending, startTransition] = useTransition()

  function choose(next: Locale) {
    if (next === locale || isPending) return
    startTransition(async () => {
      const result = await setLocale(next)
      if (result.ok) router.refresh()
    })
  }

  return (
    <div
      role="radiogroup"
      aria-label="Interface language"
      className="inline-flex w-fit items-center gap-1 rounded-full border border-[var(--edge-1)] bg-[var(--elev-0)] p-1 shadow-[inset_0_1px_2px_rgba(0,0,0,0.45)]"
    >
      {LOCALES.map((code) => {
        const active = locale === code
        return (
          <button
            key={code}
            type="button"
            role="radio"
            aria-checked={active}
            disabled={isPending}
            onClick={() => choose(code)}
            className={`min-h-[34px] cursor-pointer rounded-full px-4 py-1.5 text-sm font-medium transition-[background-color,color,transform,box-shadow] duration-150 ease-out active:scale-[0.97] disabled:opacity-60 ${active
                ? 'border border-white/10 bg-[var(--elev-3)] text-[var(--text)] shadow-[0_2px_8px_rgba(0,0,0,0.4),inset_0_1px_0_rgba(255,255,255,0.12)]'
                : 'border border-transparent text-[var(--muted)] hover:text-[var(--text)]'
              }`}
          >
            {common.language[code]}
          </button>
        )
      })}
    </div>
  )
}
