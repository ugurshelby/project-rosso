import { Suspense } from 'react'
import type { Metadata } from 'next'
import { LoginForm } from './login-form'
import { AuthShell } from '../auth-shell'
import { ProviderButtons } from '@/components/auth/provider-buttons'

export const metadata: Metadata = {
  title: 'Sign in',
}

export default function LoginPage() {
  return (
    <AuthShell
      eyebrow="Secure sign-in"
      title={
        <>
          Music
          <br />
          archive
          <br />
          sign-in
        </>
      }
      feature="Bring your music history together across three platforms — move, recap, share."
    >
      <Suspense>
        <LoginForm />
      </Suspense>
      {/*
        Sağlayıcı düğmeleri form DIŞINDA: `<a>` etiketleri bir `<form>`
        içinde de çalışırdı ama form gönderimiyle karışan bir yapı
        kurmamak daha temiz. Ayrıca bu bir server component — bayrak
        kapalıysa hiç render edilmez, bundle'a girmez.

        ⚠ `next` parametresi BURADA geçilmiyor: bu sayfa statik
        prerender ediliyor (`○ /login`), `searchParams` okumak onu
        dinamiğe çevirir ve tüm marketing/auth yüzeyinin statik
        avantajını bozardı. `next` olmadan OAuth akışı `safeNextPath`
        varsayılanına (`/dashboard`) düşer — korumalı bir sayfadan
        gelen kullanıcı zaten oraya gitmek istiyordu.
      */}
      <ProviderButtons />
    </AuthShell>
  )
}
