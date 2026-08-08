import { permanentRedirect } from 'next/navigation'

/**
 * `/messages` → `/social` (301 kalıcı yönlendirme).
 *
 * Mesajlar ve Keşif 2026-08-07'de `/social` altında birleşti (Efendim kararı).
 * Yer imi ve paylaşılan linkler kırılmasın diye duruyor.
 *
 * ⚠ `/messages/[id]` (sohbet thread) TAŞINMADI — o hâlâ kendi rotasında.
 *   Sohbet açıkken URL paylaşılabilir olmalı; `/social` sekmeli bir kabuk,
 *   tek bir sohbeti adresleyemez.
 */
export default function MessagesRedirect() {
  permanentRedirect('/social')
}
