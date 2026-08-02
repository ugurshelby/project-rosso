import type { SupabaseClient } from '@supabase/supabase-js'

/**
 * FAZ ADMIN-GÖRÜNÜRLÜK v1 — `system_logs` hata akışı.
 *
 * Efendim (2026-07-29): *"Admin servisimizin göremeyeceği bir hata olması
 * inanılmaz büyük bir sorun. Benim admin panelinden her şeyi görebilmem,
 * özellikle hataları eksikleri görebilmem lazım."*
 *
 * Tetikleyen canlı olay: `system_logs` 331 kayıt biriktirmişti (2026-08-02
 * ölçümü) ve panel bu tabloya **hiç bakmıyordu**. En büyüğü Yankı'nın
 * allowlist 403'ü — **126 kez** tekrarlamış, kimse görmedi.
 *
 * Neden tekil satır değil, GRUPLU görünüm:
 * 126 satırlık bir liste tek bir sorunu 126 kez gösterir; asıl mesele
 * "kaç farklı sorun var". Bu yüzden `operation + error_code` ile gruplanır,
 * tekrar sayısı ve son görülme zamanı yanında durur. Aynı ders playlist
 * uyarı rozetlerinde de çıkmıştı (2026-08-01): bir sorun bir kez uyarır.
 */

/** Panelde tek satır: bir sorunun özeti. */
export interface LogGroup {
  operation: string
  errorCode: string | null
  severity: string
  /** Kaç kez tekrarladı (pencere içinde) */
  count: number
  /** Kaç FARKLI kullanıcıyı etkiledi — 1 ise büyük ihtimalle tekil hesap sorunu */
  affectedUsers: number
  firstSeen: string
  lastSeen: string
  /** Örnek mesaj (en son görülen) — teşhis için */
  sampleMessage: string | null
}

export interface SystemLogsSummary {
  /** Kaç gün geriye bakıldı */
  windowDays: number
  totalRows: number
  errorCount: number
  warnCount: number
  groups: LogGroup[]
  /** Sorgu başarısız olduysa panel boş sanmasın */
  failed: boolean
}

/** severity değerleri canlıda karışık yazılmış olabilir — normalize et. */
function normSeverity(s: string | null): string {
  const v = (s ?? '').toLowerCase()
  if (v.startsWith('err') || v === 'fatal' || v === 'critical') return 'error'
  if (v.startsWith('warn')) return 'warn'
  return v || 'info'
}

/** En ciddi severity kazanır (bir grupta karışık gelirse). */
function worseSeverity(a: string, b: string): string {
  const rank: Record<string, number> = { error: 3, warn: 2, info: 1 }
  return (rank[a] ?? 0) >= (rank[b] ?? 0) ? a : b
}

interface LogRow {
  created_at: string
  user_id: string | null
  operation: string | null
  error_code: string | null
  error_message: string | null
  severity: string | null
}

/**
 * Son N günün hata/uyarı akışını gruplayarak döndürür.
 *
 * ⚠ `info` seviyesi DIŞARIDA bırakılır — panelin işi arıza göstermek, akış
 * dökmek değil. `info` kayıtları (ör. `stale_playlists_removed`) normal
 * çalışmanın parçası; listeye girerse gerçek hatayı gömer.
 *
 * ⚠ `.limit()` bilinçli: `system_logs` büyüyen bir tablo ve Supabase REST
 * ~1000 satırda sessizce kırpar (project rules §4.3). Burada tekil kullanıcı
 * listesi ÇIKARMIYORUZ — yalnız son pencereyi özetliyoruz, o yüzden kırpma
 * riski kabul edilebilir; ama üst sınır AÇIKÇA yazılır ki "hepsi bu" sanılmasın.
 */
export async function getSystemLogsSummary(
  client: SupabaseClient,
  { windowDays = 7, maxRows = 1000 }: { windowDays?: number; maxRows?: number } = {},
): Promise<SystemLogsSummary> {
  const since = new Date(Date.now() - windowDays * 24 * 60 * 60 * 1000).toISOString()

  const { data, error } = await client
    .from('system_logs')
    .select('created_at, user_id, operation, error_code, error_message, severity')
    .gte('created_at', since)
    .in('severity', ['error', 'warn', 'ERROR', 'WARN', 'warning', 'WARNING'])
    .order('created_at', { ascending: false })
    .limit(maxRows)

  if (error) {
    return {
      windowDays,
      totalRows: 0,
      errorCount: 0,
      warnCount: 0,
      groups: [],
      failed: true,
    }
  }

  const rows = (data ?? []) as LogRow[]
  const byKey = new Map<string, LogGroup & { _users: Set<string> }>()

  for (const r of rows) {
    const operation = r.operation ?? '(bilinmiyor)'
    const errorCode = r.error_code
    const severity = normSeverity(r.severity)
    const key = `${operation}::${errorCode ?? ''}`

    const existing = byKey.get(key)
    if (existing) {
      existing.count += 1
      existing.severity = worseSeverity(existing.severity, severity)
      if (r.created_at < existing.firstSeen) existing.firstSeen = r.created_at
      if (r.created_at > existing.lastSeen) {
        existing.lastSeen = r.created_at
        existing.sampleMessage = r.error_message
      }
      if (r.user_id) existing._users.add(r.user_id)
    } else {
      byKey.set(key, {
        operation,
        errorCode,
        severity,
        count: 1,
        affectedUsers: 0,
        firstSeen: r.created_at,
        lastSeen: r.created_at,
        sampleMessage: r.error_message,
        _users: new Set(r.user_id ? [r.user_id] : []),
      })
    }
  }

  const groups = [...byKey.values()]
    .map(({ _users, ...g }) => ({ ...g, affectedUsers: _users.size }))
    // Önce ciddiyet, sonra TAZELİK: hâlâ devam eden bir sorun, çoktan durmuş
    // ama daha çok tekrarlamış bir sorundan önce gelir. Sıralamayı yalnız
    // `count` yapmak, dün bitmiş 126'lık bir kaydı bugünkü yeni hatanın
    // üstünde tutardı.
    .sort((a, b) => {
      const rank: Record<string, number> = { error: 3, warn: 2, info: 1 }
      const sev = (rank[b.severity] ?? 0) - (rank[a.severity] ?? 0)
      if (sev !== 0) return sev
      return b.lastSeen.localeCompare(a.lastSeen)
    })

  return {
    windowDays,
    totalRows: rows.length,
    errorCount: rows.filter((r) => normSeverity(r.severity) === 'error').length,
    warnCount: rows.filter((r) => normSeverity(r.severity) === 'warn').length,
    groups,
    failed: false,
  }
}
