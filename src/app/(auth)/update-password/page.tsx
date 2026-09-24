import type { Metadata } from 'next'
import { UpdatePasswordForm } from './update-password-form'
import { AuthShell } from '../auth-shell'

export const metadata: Metadata = {
  title: 'New password',
}

export default function UpdatePasswordPage() {
  return (
    <AuthShell
      eyebrow="Account Security"
      title="Set A New Password"
      feature="Choose a strong password to protect your Spotify archive and personal vault."
      footer="Private & encrypted · Safe Auth"
      coverSrc="/vibe-cards/ringed-planets-moons-space.webp"
    >
      <UpdatePasswordForm />
    </AuthShell>
  )
}
