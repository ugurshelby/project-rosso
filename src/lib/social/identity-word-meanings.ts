/**
 * Müzikal Kimlik kelimelerinin anlamları — 2026-07-17, Efendim: "kelimeler
 * tıklanamıyor, ne anlama geldiklerini bilmiyorum." Kelime havuzu sabit ve
 * elle küratlü (bkz. migration 0035_taste_identity_rpc.sql, docs/superpowers/
 * specs/2026-07-05-taste-identity-kelimeleri-brief.md) — bu dosya LLM üretmez,
 * o havuzdaki her kelimeye tek seferlik, ritüelistik bir anlam metni bağlar.
 *
 * Üç eksen: E1 Davranış (müziği nasıl tüketir), E2 İlişki (müzikle bağı),
 * E3 Ritüel (dinleme ritmi). Metinler Rosso'nun "hatırlama" sesiyle yazıldı —
 * klinik ölçüm dili değil, kısa ve şiirsel.
 */

export interface IdentityWordMeaning {
  axis: 'Davranış' | 'İlişki' | 'Ritüel'
  meaning: string
}

export const IDENTITY_WORD_MEANINGS: Record<string, IdentityWordMeaning> = {
  // ── E1 Davranış ──
  Derin: {
    axis: 'Davranış',
    meaning: 'Yeniyi aramaktan çok, bulduğunu tüketirsin. Sevdiğin bir avuç şarkıya defalarca dönersin — genişlik değil, derinlik senin yolun.',
  },
  Keşfeden: {
    axis: 'Davranış',
    meaning: 'Durmadan yeni bir şey ararsın. Kütüphanen genişledikçe genişler; tanıdık olan seni uzun tutmaz.',
  },
  Sabırlı: {
    axis: 'Davranış',
    meaning: 'Bir şarkıya başladığında sonuna kadar kalırsın. Atlamak değil, dinlemek senin tavrın.',
  },
  Atlayan: {
    axis: 'Davranış',
    meaning: 'Bir şarkı seni yakalamazsa beklemezsin. Kulağın seçicidir, zamanın kıymetlidir.',
  },
  Akışta: {
    axis: 'Davranış',
    meaning: 'Kontrolü algoritmaya bırakırsın. Karışık çalma senin doğal hâlin — sırada ne geleceğini bilmemek rahatsız etmez.',
  },
  Yöneten: {
    axis: 'Davranış',
    meaning: 'Ne dinleyeceğine sen karar verirsin. Sırayı, anı, geçişi kendin kurarsın — rastgeleliğe bırakmazsın.',
  },

  // ── E2 İlişki ──
  Sadık: {
    axis: 'İlişki',
    meaning: 'Geçmişe bağlısın. Yıllardır aynı çekirdeğe dönüyorsun — o şarkılar seninle birlikte yaşlanıyor.',
  },
  'Gel Git': {
    axis: 'İlişki',
    meaning: 'Kökün sağlam ama kapın açık. Eskiyi bırakmadan yeniye yer açarsın — ikisi bir arada yaşar.',
  },
  'Hep İleri': {
    axis: 'İlişki',
    meaning: 'Sürekli yeni bir şey ararsın. Geçmişe az dönersin — müziğin de senin gibi hep ileri bakar.',
  },

  // ── E3 Ritüel ──
  Şafakçı: {
    axis: 'Ritüel',
    meaning: 'Günün senin için sabah başlar. Müzik, uyanışının ilk sesi.',
  },
  Günortası: {
    axis: 'Ritüel',
    meaning: 'Günün ortasında en çok dinlersin — öğlen molası, geçiş anı, senin ritmin.',
  },
  Alacakaranlık: {
    axis: 'Ritüel',
    meaning: 'Akşam saatleri senin saatlerin. Gün biterken müzik devreye girer.',
  },
  'Gece Kuşu': {
    axis: 'Ritüel',
    meaning: 'Şehir uyurken sen dinlersin. Gece, en dürüst müzik zevkinin ortaya çıktığı zaman.',
  },
  Daimi: {
    axis: 'Ritüel',
    meaning: 'Belirli bir saate bağlı değilsin. Müzik günün her anına eşit ölçüde eşlik eder.',
  },
}

export function getIdentityWordMeaning(word: string): IdentityWordMeaning | null {
  return IDENTITY_WORD_MEANINGS[word] ?? null
}
