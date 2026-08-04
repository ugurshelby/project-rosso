/**
 * Rosetta — Müzik İşletim Sistemi tipleri (Beta)
 *
 * Şema: migration 0196 · Motor: 0197/0198 · Taslak üretici: 0199/0200
 * Plan: docs/plans/05-rosetta-muzik-isletim-sistemi.md
 *
 * ⚠ Audio Features YOK (ölçüldü 2026-08-03: energy/valence/tempo için sıfır
 * kolon). "Kirli gitar", "bassline" gibi tercihler doğrudan ölçülemez; imza
 * kullanıcının işaretlediği MİHENK TAŞI şarkılardan çıkar. Bu yüzden burada
 * bir `AudioFeatures` tipi yoktur ve eklenmemelidir — olmayan veriyi tipe
 * yazmak, ilerideki bir geliştiriciyi var sanmaya iter.
 */

/** Playlist sınıfı — her sınıfın FARKLI başarı ölçütü var (0196 §2). */
export type PlaylistClass =
  | 'mood' // Ruh hali/atmosfer — iç tutarlılık aranır
  | 'activity' // Spor/araba/ders — enerji sürekliliği
  | 'collection' // Koleksiyon/dönem — düşük çeşitlilik ERDEM
  | 'artist' // Sanatçı arşivi — düşük çeşitlilik ERDEM
  | 'dynamic' // Güncel/akış — iç tutarlılık ARANMAZ
  | 'genre' // Tür — prodüksiyon kalıbı

/**
 * Çip yüzü (facet) — UI'da panel başlıkları.
 *
 * ⚠ MEVSİM BURADA YOK ve eklenmemeli (0203). Mevsim `annotation.season`
 * sütununda tutulur — TEK kaynak. Önceden hem çip hem sütun vardı ve ölçüldü:
 * gerçekten çakıştılar (bir şarkıda çip "kış+sonbahar", sütun "sonbahar").
 * İki kaynak birbirini yalanlayınca hangisinin doğru olduğu bilinemez.
 */
export type TagFacet = 'emotion' | 'context' | 'atmosphere' | 'sound'

export type Season = 'yaz' | 'sonbahar' | 'kis' | 'ilkbahar'

export type AnnotationTarget = 'track' | 'artist' | 'playlist'

/** Bekçi kararı. `unknown` = karar verilemedi (ret DEĞİL). */
export type GateVerdict = 'accepted' | 'weak' | 'rejected' | 'unknown'

/** Kırmızı çizgi tipleri — hepsi KESİN red üretir, skora çevrilmez. */
export type RedLineType = 'artist' | 'genre' | 'year_before' | 'year_after' | 'tag'

export interface RedLine {
  type: RedLineType
  value: string
  note?: string
}

/** Aranan his — olasılıksal skor katkısı. */
export interface SeekingTag {
  tag: string
  weight: number
}

export interface SiblingRef {
  playlist_id: string
  overlap_pct: number
  difference?: string
}

/**
 * Etiket imzası — 0197 üretir, ELLE yazılmaz.
 * `anchor_n = 0` ise etiket skorlamaya girmez (0196 sözleşmesi).
 */
export interface TagSignature {
  artists: Record<string, number>
  genres: Record<string, number>
  year_p25: number | null
  year_p75: number | null
  dur_med: number | null
  anchor_n: number
}

export interface RosettaTag {
  tag_key: string
  facet: TagFacet
  label: string
  is_system: boolean
  signature: TagSignature | null
  anchor_count: number
  computed_at: string | null
}

/**
 * Global manifesto — tüm playlist'lerin üstünde geçerli.
 *
 * ⚠ `vocal_pref` YOK ve eklenmemeli (0204). Ölçüldü 2026-08-03: `gender`
 * kolonu yalnız `social_profiles`'ta var ve o KULLANICILARIN cinsiyeti —
 * şarkıcıların değil. Sanatçı vokal cinsiyeti verisi bu veritabanında yok.
 * Alanı tipte tutmak ileride birini "veri var" sanmaya iter; motor da onu
 * hiç okumadığı için sessizce hiçbir şey yapmayan bir ayar üretirdi.
 *
 * `era_bias` EĞİLİMDİR, sınır değil: bekçi skoru 0.75 çarpar, sıfırlamaz
 * (0204). Sert sınır isteyen `year_before`/`year_after` kırmızı çizgisini
 * kullanır.
 */
export interface ManifestoPayload {
  audio_prefs?: { tag: string; note?: string }[]
  hard_filters?: RedLine[]
  era_bias?: { from?: number; to?: number }
}

export interface RosettaManifesto {
  user_id: string
  payload: ManifestoPayload
  updated_at: string
}

/**
 * Playlist anayasası.
 * ⚠ `purpose` ve `red_lines` ÜRETİLMEZ — ölçümden çıkarılamaz, kullanıcı
 * doldurur. Boş olmaları normaldir, eksik veri değildir.
 */
export interface RosettaConstitution {
  playlist_id: string
  class: PlaylistClass
  purpose: string | null
  red_lines: RedLine[]
  seeking: SeekingTag[]
  dna_statement: string | null
  siblings: SiblingRef[]
  updated_at: string
}

export interface RosettaAnnotation {
  id: string
  target_type: AnnotationTarget
  target_id: string
  tags: string[]
  energy: number | null
  hour_hint: number | null
  season: Season | null
  story: string | null
  /** Mihenk taşı — imza bundan çıkar. */
  is_anchor: boolean
  /** Aykırı/köprü şarkı — genel zevke uymaz ama listede yeri var. */
  is_exception: boolean
  exception_note: string | null
}

/**
 * `rosetta_gate` çıktısı.
 *
 * `red_line_source` yalnız `verdict === 'rejected'` iken gelir (0204) ve
 * sınırın NEREDE tanımlı olduğunu söyler: `'manifesto'` = global, tüm
 * listelerde geçerli · `'liste'` = yalnız bu playlist'e özel. Kullanıcı 39
 * listeden birinde ret görünce sınırı doğru yerde arayabilsin diye var.
 */
export interface GateResult {
  verdict: GateVerdict
  score: number | null
  threshold?: number
  class?: PlaylistClass
  red_line_source?: 'manifesto' | 'liste'
  matched_tags: { tag: string; label: string; affinity: number }[]
  reasons: string[]
}

/** `rosetta_suggest` satırı. */
export interface SuggestRow {
  track_id: string
  title: string
  artist_name: string | null
  play_count: number
  score: number | null
  verdict: GateVerdict
}

/* ── ATÖLYE (0205) ─────────────────────────────────────────────────────────
 * Efendim'in yön değişikliği (2026-08-04): soru sorulmuyor, SEÇİM yaptırılıyor.
 * Playlist ızgarası → detay sayfası → öner/kaldır → senkron et.
 */

/**
 * Kullanıcının bir şarkı hakkındaki kararı.
 * ⚠ `add`/`remove` dış dünyaya uygulanır (iki aşamalı); `keep`/`never_suggest`
 * yalnız algoritmaya girdi olur, Spotify'a dokunmaz.
 */
export type TrackDecision = 'never_suggest' | 'keep' | 'remove' | 'add'

/** Haftalık Discover karışım kovası — Efendim'in oranları (2026-08-04). */
export type DiscoverBucket = 'fresh' | 'adjacent' | 'revisit' | 'release'

export const BUCKET_LABELS: Record<DiscoverBucket, { label: string; share: number }> = {
  fresh: { label: 'Hiç dinlemediklerin', share: 40 },
  adjacent: { label: 'Sevdiklerine benzeyenler', share: 30 },
  revisit: { label: 'Şans hak edenler', share: 20 },
  release: { label: 'Yeni çıkanlar', share: 10 },
}

/** Atölye ızgarası satırı — `rosetta_workshop_playlists` çıktısı. */
export interface WorkshopPlaylist {
  playlist_id: string
  name: string
  image_url: string | null
  track_count: number | null
  class: PlaylistClass | null
  purpose: string | null
  /** Son 90 günün gürültü filtreli dinlemesi — liste canlı mı arşiv mi. */
  recent_plays: number
  /** İşaretlenmiş ama Spotify'a uygulanmamış karar sayısı. */
  pending_sync: number
  decided_count: number
}

/** Senkron bekleyen şarkı — `rosetta_pending_sync` çıktısı. */
export interface PendingSyncRow {
  track_id: string
  /** ⚠ NULL ise Spotify'a gönderilemez; kullanıcıya SÖYLENMELİ, atlanmamalı. */
  spotify_track_id: string | null
  title: string
  artist_name: string | null
  decision: 'add' | 'remove'
}

/** Playlist içindeki bir şarkı (detay sayfası). */
export interface PlaylistTrackRow {
  track_id: string
  title: string
  artist_name: string | null
  image_url: string | null
  duration_ms: number | null
  /** Bekçi bu şarkıyı listenin havasına uygun buluyor mu? */
  verdict?: GateVerdict
  score?: number | null
  /** Kullanıcının verdiği karar (varsa). */
  decision?: TrackDecision
}

/** Sınıf etiketleri ve başarı ölçütü açıklamaları (UI'da gösterilir). */
export const CLASS_LABELS: Record<PlaylistClass, { label: string; criterion: string }> = {
  mood: { label: 'Ruh Hali', criterion: 'İç tutarlılık ve duygusal rezonans aranır' },
  activity: { label: 'Aktivite', criterion: 'Enerji sürekliliği ve tempo odağı ölçülür' },
  collection: {
    label: 'Koleksiyon',
    criterion: 'Kişisel seçki — düşük çeşitlilik kusur değil, kasıtlı tercih',
  },
  artist: {
    label: 'Sanatçı Arşivi',
    criterion: 'Sevilen seçki (külliyat değil) — düşük çeşitlilik beklenir',
  },
  dynamic: { label: 'Dinamik', criterion: 'Zamansal akış önemli, iç tutarlılık aranmaz' },
  genre: { label: 'Tür', criterion: 'Prodüksiyon ve ses kalıpları kontrol edilir' },
}

/**
 * Panel başlıkları ve altlarındaki soru.
 *
 * Soru metni süs değil: kullanıcı 37 çipi eşit ağırlıkta görünce hepsini
 * basıyordu (ölçüldü: ortalama 10,25 çip/şarkı). Her panelin ne sorduğu
 * yazılınca seçim daralır, imza keskinleşir.
 */
export const FACET_LABELS: Record<TagFacet, string> = {
  emotion: 'Duygu',
  context: 'Ortam',
  atmosphere: 'Atmosfer',
  sound: 'Ses',
}

export const FACET_QUESTIONS: Record<TagFacet, string> = {
  emotion: 'Sende ne bırakıyor?',
  context: 'Nerede dinlersin?',
  atmosphere: 'Hangi sahnede geçiyor?',
  sound: 'Nasıl duyuluyor?',
}

/**
 * Çip sayısı uyarı eşiği.
 *
 * Bunun üstünde uyarı gösterilir ama KAYDETME ENGELLENMEZ — kullanıcı gerçekten
 * çok yönlü bir şarkı işaretliyor olabilir. Ölçüm (2026-08-03): ortalama 10,25
 * çip/şarkı; 4 şarkının hiçbiri mihenk taşı değildi, yani bu çiplerin hiçbiri
 * motora geçmiyordu. Sayı değil davranış kuralı: az çip = keskin imza.
 */
export const CHIP_WARN_THRESHOLD = 5
