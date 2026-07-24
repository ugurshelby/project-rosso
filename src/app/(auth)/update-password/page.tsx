import type { Metadata } from 'next'
import { UpdatePasswordForm } from './update-password-form'
import { AuthShell } from '../auth-shell'

export const metadata: Metadata = {
  title: 'Yeni şifre — Rosso',
}

export default function UpdatePasswordPage() {
  return (
    <AuthShell
      eyebrow="Yeni şifre"
      title={<>Yeni<br />şifreni<br />belirle</>}
      feature="Güçlü bir şifre seç — hesabın seninle güvende kalsın."
    >
      <UpdatePasswordForm />
    </AuthShell>
  )
}
