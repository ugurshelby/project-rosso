import type { Metadata } from 'next'
import { ForgotPasswordForm } from './forgot-password-form'
import { AuthShell } from '../auth-shell'

export const metadata: Metadata = {
  title: 'Password reset',
}

export default function ForgotPasswordPage() {
  return (
    <AuthShell
      eyebrow="Password recovery"
      title={<>Reset<br />your password</>}
      feature="We’ll send a secure reset link to your email."
    >
      <ForgotPasswordForm />
    </AuthShell>
  )
}
