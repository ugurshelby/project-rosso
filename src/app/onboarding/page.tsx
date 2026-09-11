import type { Metadata } from 'next'
import { redirect } from 'next/navigation'
import dynamic from 'next/dynamic'
import { requireAuth } from '@/lib/auth'
import { hasOnboarded } from '@/lib/social/onboarding'

const OnboardingWizard = dynamic(() => import('./onboarding-wizard').then(m => ({ default: m.OnboardingWizard })))

export const metadata: Metadata = {
  title: 'Set up profile',
}

export default async function OnboardingPage() {
  const user = await requireAuth('/onboarding')

  if (await hasOnboarded(user.id)) {
    redirect('/dashboard')
  }

  const suggestedName =
    (user.user_metadata?.display_name as string | undefined) ??
    user.email?.split('@')[0] ??
    ''

  return <OnboardingWizard suggestedDisplayName={suggestedName} />
}
