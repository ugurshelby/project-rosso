import type { Metadata } from 'next'
import { redirect } from 'next/navigation'
import dynamic from 'next/dynamic'
import { requireAuth } from '@/lib/auth'
import { hasOnboarded } from '@/lib/social/onboarding'

// B2.5 (2026-07-19, gece oturumu performans turu): wizard'ın motion/react
// ağırlığı kendi chunk'ına ayrıldı.
const OnboardingWizard = dynamic(() => import('./onboarding-wizard').then(m => ({ default: m.OnboardingWizard })))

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
