import { permanentRedirect } from 'next/navigation'

/**
 * `/messages` → `/social` (301/308 kalıcı yönlendirme).
 * Keşif ve Mesajlar `/social` altında birleşti.
 */
export default function MessagesRedirect() {
  permanentRedirect('/social?tab=chats')
}
