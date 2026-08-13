import type { Metadata } from 'next'
import { RegisterForm } from './register-form'
import { AuthShell } from '../auth-shell'
import { ProviderButtons } from '@/components/auth/provider-buttons'

export const metadata: Metadata = {
  title: 'Hesap oluştur — Rosso',
}

export default function RegisterPage() {
  return (
    <AuthShell
      eyebrow="Ücretsiz başla"
      title={<>Arşivini<br />kur,<br />başla</>}
      feature="Spotify geçmişini tek kimlikte topla."
      footer="Ücretsiz · Her zaman"
    >
      <RegisterForm />
      {/* Kayıt ekranında da aynı yollar — sağlayıcıyla "kayıt" ve
          "giriş" tek akıştır (Supabase hesabı yoksa oluşturur). */}
      <ProviderButtons />
    </AuthShell>
  )
}
