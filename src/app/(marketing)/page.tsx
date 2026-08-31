import { redirect } from 'next/navigation'
import { getCurrentUser } from '@/lib/auth'

export const metadata = {
  title: { absolute: 'Rosso' },
}

/** Kişisel Rosso — landing yok; oturum varsa dashboard, yoksa giriş. */
export default async function HomePage() {
  const user = await getCurrentUser()
  redirect(user ? '/dashboard' : '/login')
}
