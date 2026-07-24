import type { Metadata } from 'next'
import { ForgotPasswordForm } from './forgot-password-form'
import { AuthShell } from '../auth-shell'

export const metadata: Metadata = {
  title: 'Şifre sıfırlama — Rosso',
}

export default function ForgotPasswordPage() {
  return (
    <AuthShell
      eyebrow="Şifre kurtarma"
      title={<>Şifreni<br />sıfırla</>}
      feature="E-postana güvenli bir sıfırlama bağlantısı gönderelim."
    >
      <ForgotPasswordForm />
    </AuthShell>
  )
}
