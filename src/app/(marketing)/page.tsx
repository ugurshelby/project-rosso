import { redirect } from 'next/navigation'
import { getCurrentUser } from '@/lib/auth'

export const metadata = {
  title: { absolute: 'Rosso' },
}

export default async function HomePage() {
  const user = await getCurrentUser()
  
  if (user) {
    redirect('/dashboard')
  }

  return (
    <main className="flex min-h-[100dvh] flex-col items-center justify-center p-8 text-center">
      <h1 className="mb-4 text-4xl font-bold tracking-tight text-white">Rosso'ya Hoş Geldin</h1>
      <p className="mb-8 text-lg text-zinc-400 max-w-2xl">Müzik dinleme geçmişini tam sahiplikle analiz eden kişisel alan.</p>
      <a 
        href="/login" 
        className="rounded-full bg-white px-8 py-3 text-sm font-semibold text-black transition-transform hover:scale-105 active:scale-95"
      >
        Giriş Yap
      </a>
    </main>
  )
}
