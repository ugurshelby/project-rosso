import { permanentRedirect } from 'next/navigation'

export default function MessagesRedirect() {
  permanentRedirect('/dashboard')
}
