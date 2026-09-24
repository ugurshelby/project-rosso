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
      eyebrow="Rosso Archive"
      title="Your Music Universe"
      feature="Every track, milestone, and era from your Spotify history — preserved forever."
      footer="Private & encrypted · Spotify Web API"
      coverSrc="/vibe-cards/statue-rainbow-prism.webp"
    >
      <Suspense>
        <LoginForm />
      </Suspense>
      {/*
        Sağlayıcı düğmeleri form DIŞINDA: `<a>` etiketleri bir `<form>`
        içinde de çalışırdı ama form gönderimiyle karışan bir yapı
        kurmamak daha temiz. Ayrıca bu bir server component — bayrak
        kapalıysa hiç render edilmez, bundle'a girmez.
      */}
      <ProviderButtons />
    </AuthShell>
  )
}
