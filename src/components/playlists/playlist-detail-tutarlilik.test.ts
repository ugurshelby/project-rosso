import { describe, expect, it } from 'vitest'
import { readFileSync } from 'node:fs'
import { join } from 'node:path'

/**
 * Tutarlılık nöbetçisi — 3 yüzey (web playlist, web mood, mobil) aynı
 * hero tasarımını kullanıyor (FAZ PLAYLIST-DETAY-BIRLESTIRME, 2026-08-12
 * Efendim kararı). Kod BİRLEŞTİRME kendisi bitti; bu test yalnız gelecekte
 * biri güncellenip diğerinin unutulmasını (sessiz sapma) yakalar.
 *
 * Kaynak dosyaları render etmez — statik metin taraması yapar. RN
 * component'lerini bu projede render test eden bir altyapı yok (mobil
 * testleri yalnız `lib/` katmanında); ekranları burada import etmek yeni
 * bir test-runner kurulumu gerektirirdi. Statik tarama daha ucuz ve
 * "aynı sabiti mi kullanıyorlar" sorusuna yeter.
 */

const root = join(__dirname, '..', '..', '..')

function read(relPath: string): string {
  return readFileSync(join(root, relPath), 'utf-8')
}

describe('playlist-detay üç yüzey tutarlılığı', () => {
  it('web: MoodHero, PlaylistDetailHero ile AYNI CSS modülünü kullanır', () => {
    const moodHero = read('src/components/mood/mood-hero.tsx')
    expect(moodHero).toContain("from '@/components/playlists/playlist-detail.module.css'")
  })

  it('mobil: PlaylistDetailScreen ve MoodDetailScreen aynı kapak boyutunu kullanır', () => {
    const playlistScreen = read('apps/mobile/src/screens/PlaylistDetailScreen.tsx')
    const moodScreen = read('apps/mobile/src/screens/MoodDetailScreen.tsx')

    const playlistSize = playlistScreen.match(/size=\{(\d+)\}/)?.[1]
    const moodSize = moodScreen.match(/size=\{(\d+)\}/)?.[1]

    expect(playlistSize).toBeDefined()
    expect(moodSize).toBeDefined()
    expect(moodSize).toBe(playlistSize)
  })

  it('mobil: PlaylistDetailScreen ve MoodDetailScreen ortak `Screen artworkUrl` hiyerarşisini kullanır', () => {
    const playlistScreen = read('apps/mobile/src/screens/PlaylistDetailScreen.tsx')
    const moodScreen = read('apps/mobile/src/screens/MoodDetailScreen.tsx')

    expect(playlistScreen).toMatch(/<Screen\s+artworkUrl=/)
    expect(moodScreen).toMatch(/<Screen\s+artworkUrl=/)
  })
})
