import { ToastProvider } from '@/components/ui/toast'
import { I18nServerProvider } from '@/lib/i18n/server-provider'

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
  return (
    <I18nServerProvider namespaces={['common', 'onboarding']}>
      <ToastProvider>{children}</ToastProvider>
    </I18nServerProvider>
  )
}
