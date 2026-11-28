'use client'

import Link from 'next/link'
import { ShieldCheck } from 'lucide-react'

export interface AcceptCookiesMetni {
  baslik: string
  metinOnce: string
  link: string
  metinSonra: string
  reddet: string
  kabul: string
}

/** Varsayılan metin Türkçe — marketing ana dili (2026-09-22). */
const VARSAYILAN_METIN: AcceptCookiesMetni = {
  baslik: 'Gizliliğin önemli',
  metinOnce:
    'Siteyi çalıştırmak ve geliştirmek için yalnızca temel çerezler kullanıyoruz. Ayrıntılar için ',
  link: 'gizlilik politikasına',
  metinSonra: ' bakabilirsin.',
  reddet: 'Reddet',
  kabul: 'Kabul et',
}

export interface AcceptCookiesProps {
  onAccept?: () => void
  onDecline?: () => void
  privacyPolicyHref?: string
  metin?: AcceptCookiesMetni
}

/**
 * Rosso kalıcı koyu tema + Seviye 2 optik cam çerez onay kartı.
 * Eski bileşen `bg-white dark:bg-zinc-900` ile açık-tema işletim sistemlerinde
 * koyu hero'nun tam ortasında parlak beyaz kutu açıyordu — artık kalıcı koyu
 * cam yüzeyinde, sağ altta (mobilde alt gezinme çubuğunun üstünde) sade durur.
 */
export function AcceptCookies({
  onAccept,
  onDecline,
  privacyPolicyHref = '/privacy',
  metin = VARSAYILAN_METIN,
}: AcceptCookiesProps) {
  return (
    <div
      className="w-full rounded-2xl border border-white/12 bg-[rgba(14,13,21,0.88)] p-5 text-[#f4f2ee] shadow-[0_24px_64px_rgba(0,0,0,0.68),inset_0_1px_0_rgba(255,255,255,0.16)] backdrop-blur-xl"
      style={{ WebkitBackdropFilter: 'blur(22px) saturate(160%)' }}
    >
      <div className="mb-2.5 flex items-center gap-2.5">
        <span
          className="inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-full border border-white/14 bg-white/[0.06] text-[var(--color-accent,#d8d4cc)]"
          aria-hidden="true"
        >
          <ShieldCheck size={14} strokeWidth={1.85} />
        </span>
        <p className="text-sm font-semibold tracking-[-0.01em] text-[#f4f2ee]">
          {metin.baslik}
        </p>
      </div>

      <p className="mb-4 text-[0.8125rem] leading-relaxed text-[#f4f2ee]/72">
        {metin.metinOnce}
        <Link
          href={privacyPolicyHref}
          prefetch={false}
          className="font-medium text-[#f4f2ee] underline decoration-white/35 underline-offset-2 transition-colors hover:text-[var(--color-accent,#d8d4cc)] focus-visible:rounded focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--color-accent,#d8d4cc)]"
        >
          {metin.link}
        </Link>
        {metin.metinSonra}
      </p>

      <div className="grid grid-cols-2 gap-2.5">
        <button
          className="min-h-11 w-full cursor-pointer rounded-full border border-white/12 bg-white/[0.04] px-4 text-sm font-medium text-[#d8d4cc] transition-[background-color,border-color,color,transform] duration-150 hover:border-white/22 hover:bg-white/[0.09] hover:text-white active:scale-[0.97] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--color-accent,#d8d4cc)]"
          onClick={onDecline}
          type="button"
        >
          {metin.reddet}
        </button>
        <button
          className="min-h-11 w-full cursor-pointer whitespace-nowrap rounded-full bg-[var(--color-accent,#d8d4cc)] px-4 text-sm font-semibold text-[var(--color-accent-fg,#0a0908)] transition-[background-color,transform] duration-150 hover:bg-[var(--color-accent-hover,#ece8e0)] active:scale-[0.97] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--color-accent,#d8d4cc)]"
          type="button"
          onClick={onAccept}
        >
          {metin.kabul}
        </button>
      </div>
    </div>
  )
}
