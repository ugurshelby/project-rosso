import { MarketingThemeScope } from '@/components/marketing/marketing-theme-scope'
import '@/styles/marketing-theme.css'
import '@/styles/marketing-surfaces.css'

export default function AuthLayout({
  children,
}: {
  children: React.ReactNode
}) {
  return (
    <>
      <MarketingThemeScope />
      {children}
    </>
  )
}
