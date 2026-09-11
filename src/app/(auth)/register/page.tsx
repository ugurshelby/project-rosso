import type { Metadata } from 'next'
import { RegisterForm } from './register-form'
import { AuthShell } from '../auth-shell'
import { ProviderButtons } from '@/components/auth/provider-buttons'

export const metadata: Metadata = {
  title: 'Sign up',
}

export default function RegisterPage() {
  return (
    <AuthShell
      eyebrow="Get started free"
      title={<>Start<br />your<br />archive</>}
      feature="Bring your Spotify history together in one place."
      footer="Free · Always"
    >
      <RegisterForm />
      {/* Kayıt ekranında da aynı yollar — sağlayıcıyla "kayıt" ve
          "giriş" tek akıştır (Supabase hesabı yoksa oluşturur). */}
      <ProviderButtons />
    </AuthShell>
  )
}
