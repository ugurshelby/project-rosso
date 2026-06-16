import type { Metadata } from 'next'
import { ForgotPasswordForm } from './forgot-password-form'

export const metadata: Metadata = {
  title: 'Şifre sıfırlama — Rosso',
}

export default function ForgotPasswordPage() {
  return <ForgotPasswordForm />
}
