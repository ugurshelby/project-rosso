import type { Metadata } from 'next'
import { redirect } from 'next/navigation'
import { requireAuth } from '@/lib/auth'
import { hasOnboarded } from '@/lib/social/onboarding'
import { OnboardingWizard } from './onboarding-wizard'

export const metadata: Metadata = {
  title: 'Profilini kur — Rosso',
}

export default async function OnboardingPage() {
  const user = await requireAuth('/onboarding')

  // Zaten tamamlamışsa akışa geri sokma.
  if (await hasOnboarded(user.id)) {
    redirect('/dashboard')
  }

  const suggestedName =
    (user.user_metadata?.display_name as string | undefined) ??
    user.email?.split('@')[0] ??
    ''

  return <OnboardingWizard suggestedDisplayName={suggestedName} />
}
