import type { Metadata } from 'next'
import { UpdatePasswordForm } from './update-password-form'
import { AuthShell } from '../auth-shell'

export const metadata: Metadata = {
  title: 'New password',
}

export default function UpdatePasswordPage() {
  return (
    <AuthShell
      eyebrow="New password"
      title={<>Choose<br />a new<br />password</>}
      feature="Pick a strong password — keep your account yours."
    >
      <UpdatePasswordForm />
    </AuthShell>
  )
}
