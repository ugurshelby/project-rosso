import { permanentRedirect } from 'next/navigation'

/** Kişisel Rosso — yeni hesap yok. */
export default function RegisterPage() {
  permanentRedirect('/login')
}
