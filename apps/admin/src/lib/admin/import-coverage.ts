import type { SupabaseClient } from '@supabase/supabase-js'

/**
 * A10 — SoundCapsule ile import bütünlüğü doğrulaması (migration 0184).
 *
 * Plan: docs/plans/02-zip-verisi-urune-baglama.md → P4/A10
 * *"arka plan DOĞRULAMA sinyali; kullanıcıya gösterilmez."*
 *
 * ── NEDEN VAR ──────────────────────────────────────────────────────────────
 * Import "başarılı" dönebilir ve yine de eksik olabilir — `{"outcome":"success"}`
 * logu çalıştığını kanıtlamaz (§4.1). SoundCapsule bize DIŞ bir referans verir:
 * Spotify'ın kendi haftalık `secondsPlayed` sayısı. Kendi verimizi kendi
 * verimizle değil, onunla sınarız.
 *
 * İlk ölçüm (2026-08-02): 4 hafta %99,5+ (sağlam), 1 hafta %37,1 — ve o düşük
 * hafta gerçek bir boşluğu ortaya çıkardı: ZIP 23 Haziran'da bitiyor, canlı API
 * 2 Temmuz'da başlıyor → **8 gün hiçbir kaynakta yok**. Bu boşluk A10 olmadan
 * görünmezdi; recap "Haziran" derken 5 günü eksik sayıyordu.
 */

export interface CoverageRow {
  userId: string
  weeksChecked: number
  weeksOk: number
  weeksPartial: number
  weeksMissing: number
  /** En kötü haftanın kapsama yüzdesi — null ise referans yok. */
  worstPct: number | null
}

export interface ImportCoverageSummary {
  rows: CoverageRow[]
  /** Kapsama sorunu olan kullanıcı sayısı (partial veya missing). */
  usersWithGaps: number
  /**
   * Sorgu başarısız olduysa panel "sorun yok" sanmasın.
   * (system-logs.ts'teki aynı ders: boş sonuç ≠ temiz sonuç.)
   */
  failed: boolean
}

interface RawRow {
  user_id: string
  weeks_checked: number
  weeks_ok: number
  weeks_partial: number
  weeks_missing: number
  worst_pct: number | string | null
}

export async function getImportCoverage(
  supabase: SupabaseClient,
): Promise<ImportCoverageSummary> {
  const { data, error } = await supabase.rpc('soundcapsule_coverage_audit')

  if (error) {
    return { rows: [], usersWithGaps: 0, failed: true }
  }

  const rows: CoverageRow[] = ((data as RawRow[] | null) ?? []).map((r) => ({
    userId: r.user_id,
    weeksChecked: Number(r.weeks_checked),
    weeksOk: Number(r.weeks_ok),
    weeksPartial: Number(r.weeks_partial),
    weeksMissing: Number(r.weeks_missing),
    worstPct: r.worst_pct == null ? null : Number(r.worst_pct),
  }))

  // Sorunlu olan önce: panelde aranmadan görünmeli.
  rows.sort((a, b) => {
    const ga = a.weeksPartial + a.weeksMissing
    const gb = b.weeksPartial + b.weeksMissing
    if (ga !== gb) return gb - ga
    return (a.worstPct ?? 100) - (b.worstPct ?? 100)
  })

  return {
    rows,
    usersWithGaps: rows.filter((r) => r.weeksPartial + r.weeksMissing > 0).length,
    failed: false,
  }
}

/**
 * Satırın tek kelimelik durumu — panelde rozet metni.
 *
 * ⚠ "partial" mutlaka arıza demek DEĞİL: ZIP'in kesme noktasına denk gelen
 * hafta her zaman kısmi görünür. Panel bunu "incele" olarak okumalı,
 * "bozuk" olarak değil.
 */
export function coverageVerdict(row: CoverageRow): 'temiz' | 'incele' | 'eksik' {
  if (row.weeksMissing > 0) return 'eksik'
  if (row.weeksPartial > 0) return 'incele'
  return 'temiz'
}
