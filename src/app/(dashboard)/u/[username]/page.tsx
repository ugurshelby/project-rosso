import { permanentRedirect } from 'next/navigation'

export default function PublicProfilePage() {
  permanentRedirect('/dashboard')
}
