import type { Metadata } from 'next'
import { ForgotPasswordForm } from './forgot-password-form'
import { AuthShell } from '../auth-shell'

export const metadata: Metadata = {
  title: 'Password reset',
}

export default async function ForgotPasswordPage({
  searchParams,
}: {
  searchParams: Promise<{ error?: string }>
}) {
  const { error } = await searchParams
  return (
    <AuthShell
      eyebrow="Account Recovery"
      title="Reset Your Password"
      feature="We’ll send a secure password reset link directly to your email."
      footer="Private & encrypted · Safe Auth"
      coverSrc="/vibe-cards/cloud-spiral-staircase.webp"
    >
      <ForgotPasswordForm linkInvalid={error === 'link_invalid'} />
    </AuthShell>
  )
}
