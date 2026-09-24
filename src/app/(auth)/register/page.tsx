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
      eyebrow="Rosso Vault"
      title="Build Your Music Vault"
      feature="Connect your Spotify account to start archiving your lifetime listening journey."
      footer="Free · Instant Spotify Sync"
      coverSrc="/vibe-cards/synthwave-romantic.webp"
    >
      <RegisterForm />
      <ProviderButtons />
    </AuthShell>
  )
}
