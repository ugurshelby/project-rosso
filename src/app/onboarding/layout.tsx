import { ToastProvider } from '@/components/ui/toast'

/**
 * Onboarding kendi minimal layout'u — BİLİNÇLİ olarak (dashboard) route
 * grubunun DIŞINDA. Böylece DashboardLayout'un "profil kurulmamışsa
 * /onboarding'e at" kapısı onboarding sayfasını SARMALAMAZ → sonsuz redirect
 * (boş sayfa) imkânsız. Yalnız ToastProvider gerekir (wizard useToast kullanır);
 * sidebar/nav istenmez (tam ekran kurulum akışı).
 */
export default function OnboardingLayout({
  children,
}: {
  children: React.ReactNode
}) {
  return <ToastProvider>{children}</ToastProvider>
}
