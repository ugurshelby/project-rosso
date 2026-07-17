import type { VibeCardId } from './data'

/**
 * Vibe Kartı hikâye metinleri — Taste hero'sundaki "bu kart neden bana
 * seçildi?" açıklaması. Efendim 2026-07-17: "görselin altındaki açıklama
 * kartın hikâyesini anlatsın, kullanıcı için neden seçildi anlatsın."
 *
 * Sabit, elle küratlı 10 metin (kart sayısı kadar) — LLM üretmez, bu dosya
 * yalnız seçer (identity-word-meanings.ts ile aynı ilke). match.ts'teki
 * SIGNATURES tanımlarından türetildi: her metin o arketipin imza sinyalini
 * ("gece kuşu", "niyetli", "keşifçi" vb.) ikinci tekil şahıs sesle anlatır.
 */
export const VIBE_CARD_NARRATIVE: Record<VibeCardId, string> = {
  'night-melancholist':
    'Gece geç saatlerde, sessizlik çöktüğünde dinlersin — ve dinlerken rastgele değil, niyetle seçersin. Popüler listeler seni pek çekmiyor; sana ait, az bilinen bir köşen var.',
  'synthwave-romantic':
    'Geceye ait bir dinleyicisin ama kaosa değil, tanıdık bir akışa dönüyorsun. Sevdiğin şarkıları bitirmeden bırakmazsın — orta yolda değil, sadakatte buluyorsun huzuru.',
  'twilight-seeker':
    'Akşamüstü saatleri senin avlanma vaktin. Yeniyi arıyorsun, ama dar bir coğrafyada — geniş değil, derin geziyorsun.',
  'neon-drifter':
    'Kontrolü bırakıp akışa teslim oluyorsun — shuffle senin doğal hâlin. Popüler olan seni rahatsız etmez, akıp gitmek yeter.',
  'analog-collector':
    "Her şarkıyı bilerek seçiyorsun, shuffle'a güvenmiyorsun. Niş bir zevkin var ve bir kez sevdiğini bırakmıyorsun — bu senin koleksiyonun, rastgele değil.",
  'quiet-minimalist':
    'Genişlemek yerine derinleşiyorsun. Az sayıda şarkıya, az sayıda türe sadıksın — gürültüden çok, tanıdık bir sessizliği tercih ediyorsun.',
  firehearted:
    'Enerjin yüksek: çok dinliyorsun, sık keşfediyorsun, akışa da açıksın. Müziğin seni bir yerde tutmuyor — sürekli hareket hâlindesin.',
  'memory-collector':
    'Yeniye pek uğramıyorsun — eski, tanıdık şarkılara dönüyorsun ve onları sonuna kadar dinliyorsun. Müziğin senin için bir nostalji arşivi.',
  stormbearer:
    'Coğrafi olarak geniş bir yelpazede dinliyorsun, sık keşfediyorsun — dünyanın farklı köşelerinden sesler senin listende yan yana duruyor.',
  'light-chaser':
    'Gündüz dinleyicisisin, sürekli yeni bir şey arıyorsun ve bulduğunu paylaşmaktan çekinmiyorsun. Açık, keşifçi, ileri bakan bir kulağın var.',
}

export function getVibeCardNarrative(id: VibeCardId): string {
  return (
    VIBE_CARD_NARRATIVE[id] ??
    'Dinleme geçmişin bu vibe\'ı taşıyor — uzun vadeli dinleyici kimliğin, zaman içinde değişebilir.'
  )
}
