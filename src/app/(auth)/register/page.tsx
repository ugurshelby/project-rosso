import type { Metadata } from 'next'
import { RegisterForm } from './register-form'

export const metadata: Metadata = {
  title: 'Hesap oluştur — Rosso',
}

export default function RegisterPage() {
  return <RegisterForm />
}
