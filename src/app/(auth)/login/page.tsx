import { Suspense } from 'react'
import type { Metadata } from 'next'
import { LoginForm } from './login-form'
import { AuthShell } from '../auth-shell'

export const metadata: Metadata = {
  title: 'Giriş yap — Rosso',
}

export default function LoginPage() {
  return (
    <AuthShell
      eyebrow="Güvenli giriş"
      title={
        <>
          Müzik
          <br />
          arşivine
          <br />
          giriş
        </>
      }
      feature="Müzik geçmişini üç platformda bir araya getir — taşı, analiz et, paylaş."
    >
      <Suspense>
        <LoginForm />
      </Suspense>
    </AuthShell>
  )
}
