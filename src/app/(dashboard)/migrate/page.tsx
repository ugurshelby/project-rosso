import { redirect } from 'next/navigation'

// Taşı sayfası artık Playlists sayfasının bir section'ıdır.
// Eski /migrate linkleri /playlists#tasi'ye yönlendirilir.
export default function MigratePage() {
  redirect('/playlists#tasi')
}
