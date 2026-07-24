import type { Metadata } from 'next'
import { RegisterForm } from './register-form'
import { AuthShell } from '../auth-shell'

export const metadata: Metadata = {
  title: 'Hesap oluştur — Rosso',
}

export default function RegisterPage() {
  return (
    <AuthShell
      eyebrow="Ücretsiz başla"
      title={<>Arşivini<br />kur,<br />başla</>}
      feature="Spotify, Apple Music ve YouTube Music geçmişini tek kimlikte topla."
      footer="Ücretsiz · Her zaman"
    >
      <RegisterForm />
    </AuthShell>
  )
}
