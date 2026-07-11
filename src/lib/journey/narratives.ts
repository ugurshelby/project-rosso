import modulesData from '../../../data/narrative-modules.json'

/**
 * Musical Journey anlatı motoru — YIL BAZLI + ÇOKLU SEÇİM (2026-07-12).
 *
 * ── Neden yeniden yazıldı ──
 * Eski motor `core[career_love]` ile ÇAPRAZ ÇARPIM kullanıyordu: 4 kariyer × 4 aşk
 * = 16 metin. Bu ölçeklenmiyordu — 6 seçeneğe çıkınca 36 çift, çoklu seçimle
 * yüzlerce kombinasyon gerekirdi. Her kombinasyon için elle metin yazmak imkânsız.
 *
 * Yeni mimari: her eksen BAĞIMSIZ (6+6+6+6 = 24 metin). Çoklu seçimde iki metin
 * bağlaçla harmanlanır. Hem ölçeklenir hem "Kaotik AMA arayışta" gibi çift cevabı
 * doğal karşılar.
 *
 * ── Sınır (Efendim kararı, Gizli Matris) ──
 * Anket cevapları anlatıda BİREBİR tekrarlanmaz — motor onları edebi metne çevirir.
 * Ama hiçbir yerde "bunu müziğinden okuduk" diye AÇIK bir iddiada da bulunmayız:
 * yanılsama ≠ yalan.
 */

export type CareerPreset =
  | 'focused' | 'chaotic' | 'static' | 'searching' | 'new_start' | 'burnt_out'
export type LovePreset =
  | 'stormy' | 'peaceful' | 'lone_wolf' | 'complicated' | 'new_love' | 'healing'
export type SocialPreset =
  | 'lone_ranger' | 'crowded' | 'safe_harbor' | 'selective' | 'drifting' | 'rebuilding'
export type VibePreset =
  | 'transformation' | 'struggle' | 'pause' | 'discovery' | 'momentum' | 'reckoning'

export interface NarrativeModules {
  vibe: Record<VibePreset, string>
  career: Record<CareerPreset, string>
  love: Record<LovePreset, string>
  social: Record<SocialPreset, string>
}

/** Bir yılın anket cevabı. Her eksende 1-2 seçim (DB CHECK ile de zorlanır). */
export interface JourneySelection {
  career: CareerPreset[]
  love: LovePreset[]
  social: SocialPreset[]
  vibe: VibePreset[]
}

export interface AssembledJourneyNarrative {
  narrative: string
  parts: { opening: string; career: string; love: string; closing: string }
}

export const NARRATIVE_MODULES = modulesData as NarrativeModules

/**
 * İki modül metnini birleştirir (çoklu seçim).
 *
 * Metinler tam cümlelerden oluşuyor; yan yana koymak yeterli DEĞİL — okuyucu iki
 * ayrı iddia görür ("kaotikti" + "arayıştaydı") ve bağ kuramaz. Bağlaç ikisinin
 * AYNI ANDA doğru olduğunu söyler; kullanıcının çift seçim yapmasının sebebi de bu.
 */
function blend(a: string, b: string | undefined): string {
  if (!b || a === b) return a
  // İlk metnin sonundaki noktayı düşür, ikinciyi bağlaçla ekle.
  const head = a.trimEnd().replace(/\.$/, '')
  const tail = b.trimStart()
  return `${head}. Aynı zamanda, ${tail.charAt(0).toLowerCase()}${tail.slice(1)}`
}

function pick<K extends string>(
  modules: Record<K, string>,
  keys: readonly K[],
  axis: string,
): string {
  if (keys.length === 0) throw new Error(`Empty selection for axis: ${axis}`)
  const first = modules[keys[0]!]
  if (!first) throw new Error(`Missing narrative module: ${axis}.${keys[0]}`)
  if (keys.length === 1) return first
  const second = modules[keys[1]!]
  if (!second) throw new Error(`Missing narrative module: ${axis}.${keys[1]}`)
  return blend(first, second)
}

/**
 * Yılın anlatısı: vibe (açılış) → career → love → social (kapanış).
 *
 * Sıra bilinçli: yılın havası sahneyi kurar, işler ve duygular gövdeyi doldurur,
 * insanlar kapatır. Kapanış her zaman "geriye dönünce" perspektifi taşır.
 */
export function assembleJourneyNarrative(sel: JourneySelection): AssembledJourneyNarrative {
  const opening = pick(NARRATIVE_MODULES.vibe, sel.vibe, 'vibe')
  const career = pick(NARRATIVE_MODULES.career, sel.career, 'career')
  const love = pick(NARRATIVE_MODULES.love, sel.love, 'love')
  const closing = pick(NARRATIVE_MODULES.social, sel.social, 'social')

  return {
    narrative: [opening, career, love, closing].join(' '),
    parts: { opening, career, love, closing },
  }
}
