import { permanentRedirect } from 'next/navigation'

/**
 * `/discover` → `/social` (301/308 kalıcı yönlendirme).
 * Keşif ve Mesajlar `/social` altında birleşti.
 */
export default function DiscoverRedirect() {
  permanentRedirect('/social?tab=match')
}
