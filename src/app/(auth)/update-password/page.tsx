import type { Metadata } from 'next'
import { UpdatePasswordForm } from './update-password-form'

export const metadata: Metadata = {
  title: 'Yeni şifre — Rosso',
}

export default function UpdatePasswordPage() {
  return <UpdatePasswordForm />
}
