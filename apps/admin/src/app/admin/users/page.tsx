import Link from 'next/link'
import { createServiceClient } from '@/lib/supabase/server'
import { sayfaPenceresi, aramaTerimi, kullaniciEslesiyorMu } from '@/lib/admin/sayfalama'

export const dynamic = 'force-dynamic'

/**
 * FAZ ADMIN-V2 — ölçekleme (2026-08-13).
 *
 * ─── Önceki hâlin kusuru ────────────────────────────────────────────────
 * Sayfa `listUsers({ perPage: 500 })` ile SABİT bir sınır kullanıyordu ve
 * sayfalama yoktu. 34 kullanıcıda sorun değil; 500'ü aştığı gün liste
 * **sessizce kırpılır** ve kimse fark etmez — panel "hepsi bu" der,
 * gerçek başkadır. Bu, `supabase-rest-1000-satir-kirpma` dersinin aynısı.
 *
 * Ayrıca üç yardımcı tablo (`platform_connections`, `export_jobs`,
 * `social_profiles`) **tamamen** çekilip bellekte birleştiriliyordu:
 * kullanıcı sayısıyla değil, TOPLAM satır sayısıyla büyüyen bir maliyet.
 *
 * ─── Şimdi ──────────────────────────────────────────────────────────────
 * • `?page=N` ile sayfalama (jobs sayfasındaki desenin aynısı)
 * • `?q=` ile e-posta araması
 * • Yardımcı tablolar YALNIZ görünen sayfanın kullanıcıları için
 *   çekiliyor (`.in('user_id', ids)`)
 * • Kırpma sınırına dayanıldığında panel bunu SÖYLÜYOR
 */
const PAGE_SIZE = 50

/**
 * Supabase Auth API'sinin tek seferde döndürdüğü üst sınır.
 *
 * ⚠ `auth.admin.listUsers` bir REST tablosu değil — `.range()` yok,
 * kendi `page`/`perPage` parametreleri var ve **arama desteklemiyor**.
 * Bu yüzden arama, çekilen sayfa üzerinde yapılıyor ve bu sınırın
 * ötesine bakamaz. Kullanıcı sayısı buraya dayandığında panel uyarır;
 * gerçek çözüm (DB-taraflı arama görünümü) o gün ayrı bir iştir.
 */
const AUTH_FETCH_LIMIT = 1000

export default async function AdminUsersPage({
  searchParams,
}: {
  searchParams: Promise<{ page?: string; q?: string }>
}) {
  const client = await createServiceClient()

  const { page: pageRaw, q: qRaw } = await searchParams
  const query = aramaTerimi(qRaw)

  const { data: usersData } = await client.auth.admin.listUsers({
    perPage: AUTH_FETCH_LIMIT,
  })
  const allUsers = usersData?.users ?? []
  // Sınıra dayandıysak liste eksik olabilir — aşağıda kullanıcıya söylenir.
  const authLimitReached = allUsers.length >= AUTH_FETCH_LIMIT

  const matched = allUsers.filter((u) => kullaniciEslesiyorMu(u, query))
  const totalMatched = matched.length

  const {
    page: safePage,
    totalPages,
    from,
    to,
  } = sayfaPenceresi(pageRaw, totalMatched, PAGE_SIZE)
  const users = matched.slice(from, to)

  /*
   * Yardımcı veriler YALNIZ görünen sayfa için.
   * Önceden bu üç sorgu tabloların TAMAMINI çekiyordu.
   */
  const pageUserIds = users.map((u) => u.id)

  const { data: connections } = pageUserIds.length
    ? await client
        .from('platform_connections')
        .select('user_id, platform, is_active')
        .in('user_id', pageUserIds)
    : { data: [] }
  const connMap = new Map<string, string[]>()
  for (const c of connections ?? []) {
    if (!c.is_active) continue
    const list = connMap.get(c.user_id as string) ?? []
    list.push(c.platform as string)
    connMap.set(c.user_id as string, list)
  }

  const { data: jobs } = pageUserIds.length
    ? await client.from('export_jobs').select('user_id').in('user_id', pageUserIds)
    : { data: [] }
  const jobCount = new Map<string, number>()
  for (const j of jobs ?? []) {
    jobCount.set(j.user_id as string, (jobCount.get(j.user_id as string) ?? 0) + 1)
  }

  // Sosyal profiller (username + keşfedilebilirlik + silinmiş işareti).
  const { data: socials } = pageUserIds.length
    ? await client
        .from('social_profiles')
        .select('user_id, username, is_discoverable, deleted_at')
        .in('user_id', pageUserIds)
    : { data: [] }
  const socialMap = new Map<
    string,
    { username: string; discoverable: boolean; deletedAt: string | null }
  >()
  for (const s of socials ?? []) {
    socialMap.set(s.user_id, {
      username: s.username,
      discoverable: s.is_discoverable,
      deletedAt: s.deleted_at,
    })
  }

  // Organik kullanıcılar test verisi içinde kaybolmasın: önce onlar (Aşama D / D2).
  const isTestUser = (u: (typeof users)[number]) =>
    Boolean((u.user_metadata as Record<string, unknown>)?.is_test)
  const organic = users.filter((u) => !isTestUser(u))
  const test = users.filter(isTestUser)

  return (
    <div style={{ maxWidth: '900px' }}>
      <h1 style={{ fontSize: '18px', fontWeight: 600, marginBottom: '4px' }}>
        Kullanıcılar ({totalMatched})
      </h1>
      <div style={{ fontSize: '12px', color: 'var(--admin-text-dim)', marginBottom: '16px' }}>
        {organic.length} gerçek · {test.length} test
        {totalPages > 1 && ` · sayfa ${safePage}/${totalPages}`}
        {query && ` · "${query}" aramasında`}
      </div>

      {/* ⚠ Sınır uyarısı: sessizce kırpılmış bir liste "hepsi bu" sanılır. */}
      {authLimitReached && (
        <div
          style={{
            fontSize: '12px',
            color: 'var(--admin-warn)',
            border: '1px solid var(--admin-warn)',
            borderRadius: '6px',
            padding: '8px 10px',
            marginBottom: '16px',
          }}
        >
          Auth listesi {AUTH_FETCH_LIMIT} kayıt sınırına dayandı — bu liste EKSİK
          olabilir. DB-taraflı arama görünümü gerekiyor.
        </div>
      )}

      {/*
        Arama — GET formu, JavaScript gerektirmez.
        Sayfa numarası bilinçli olarak taşınmıyor: yeni aramada 1. sayfadan
        başlanmalı, yoksa kullanıcı boş bir sayfaya düşer.
      */}
      <form method="get" style={{ display: 'flex', gap: '8px', marginBottom: '20px' }}>
        <input
          type="search"
          name="q"
          defaultValue={query}
          placeholder="E-posta veya kullanıcı ID"
          aria-label="Kullanıcı ara"
          style={{
            flex: 1,
            padding: '8px 10px',
            fontSize: '13px',
            borderRadius: '6px',
            border: '1px solid var(--admin-border)',
            background: 'var(--admin-surface)',
            color: 'inherit',
          }}
        />
        <button
          type="submit"
          style={{
            padding: '8px 14px',
            fontSize: '13px',
            borderRadius: '6px',
            border: '1px solid var(--admin-border)',
            background: 'var(--admin-surface)',
            color: 'inherit',
            cursor: 'pointer',
          }}
        >
          Ara
        </button>
        {query && (
          <Link
            href="/admin/users"
            style={{
              padding: '8px 14px',
              fontSize: '13px',
              color: 'var(--admin-text-dim)',
              textDecoration: 'none',
              alignSelf: 'center',
            }}
          >
            Temizle
          </Link>
        )}
      </form>
      <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '13px' }}>
        <thead>
          <tr style={{ color: 'var(--admin-text-dim)', borderBottom: '1px solid var(--admin-border)' }}>
            {['E-posta', 'Sosyal', 'Rol', 'Platformlar', 'Export', 'Kayıt'].map((h) => (
              <th key={h} style={{ textAlign: 'left', padding: '6px 8px', fontWeight: 400 }}>{h}</th>
            ))}
          </tr>
        </thead>
        <tbody>
          {organic.map((u) => (
            <UserRow
              key={u.id}
              user={u}
              isTest={false}
              social={socialMap.get(u.id)}
              platforms={connMap.get(u.id) ?? []}
              exportCount={jobCount.get(u.id) ?? 0}
            />
          ))}

          {test.length > 0 && (
            <tr>
              <td
                colSpan={6}
                style={{
                  padding: '20px 8px 6px',
                  fontSize: '11px',
                  color: 'var(--admin-text-dim)',
                  borderBottom: '1px solid var(--admin-border)',
                }}
              >
                TEST VERİSİ ({test.length})
              </td>
            </tr>
          )}

          {test.map((u) => (
            <UserRow
              key={u.id}
              user={u}
              isTest
              social={socialMap.get(u.id)}
              platforms={connMap.get(u.id) ?? []}
              exportCount={jobCount.get(u.id) ?? 0}
            />
          ))}
        </tbody>
      </table>

      {/* Sayfalama — tek sayfa varken hiç gösterilmez (gereksiz gürültü). */}
      {totalPages > 1 && (
        <nav
          aria-label="Sayfalama"
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            marginTop: '16px',
            fontSize: '13px',
          }}
        >
          <PageLink
            page={safePage - 1}
            query={query}
            disabled={safePage <= 1}
            label="← Önceki"
          />
          <span style={{ color: 'var(--admin-text-dim)' }}>
            {safePage} / {totalPages}
          </span>
          <PageLink
            page={safePage + 1}
            query={query}
            disabled={safePage >= totalPages}
            label="Sonraki →"
          />
        </nav>
      )}

      {totalMatched === 0 && (
        <div
          style={{
            padding: '24px 8px',
            fontSize: '13px',
            color: 'var(--admin-text-dim)',
          }}
        >
          {query
            ? `"${query}" ile eşleşen kullanıcı yok.`
            : 'Hiç kullanıcı bulunamadı.'}
        </div>
      )}
    </div>
  )
}

/**
 * Sayfalama bağlantısı.
 *
 * Devre dışıyken `<span>` render edilir, tıklanamayan bir `<a>` değil —
 * ekran okuyucu "bağlantı" diye duyurmasın ve klavye sırasına girmesin.
 */
function PageLink({
  page,
  query,
  disabled,
  label,
}: {
  page: number
  query: string
  disabled: boolean
  label: string
}) {
  if (disabled) {
    return <span style={{ color: 'var(--admin-text-dim)', opacity: 0.4 }}>{label}</span>
  }

  const params = new URLSearchParams()
  params.set('page', String(page))
  if (query) params.set('q', query)

  return (
    <Link
      href={`/admin/users?${params.toString()}`}
      style={{ color: 'var(--admin-accent)', textDecoration: 'none' }}
    >
      {label}
    </Link>
  )
}

type AdminUser = {
  id: string
  email?: string
  created_at?: string
  user_metadata?: Record<string, unknown>
}

function UserRow({
  user,
  isTest,
  social,
  platforms,
  exportCount,
}: {
  user: AdminUser
  isTest: boolean
  social?: { username: string; discoverable: boolean; deletedAt: string | null }
  platforms: string[]
  exportCount: number
}) {
  const role = user.user_metadata?.role as string | undefined
  const deleted = Boolean(social?.deletedAt)

  return (
    <tr style={{ borderBottom: '1px solid var(--admin-border)', opacity: isTest || deleted ? 0.55 : 1 }}>
      <td style={{ padding: '10px 8px' }}>
        <Link
          href={`/admin/users/${user.id}`}
          style={{
            color: 'var(--admin-accent)',
            textDecoration: deleted ? 'line-through' : 'none',
          }}
        >
          {user.email ?? '—'}
        </Link>
        {isTest && (
          <span style={{ marginLeft: '6px', fontSize: '10px', color: 'var(--admin-accent)' }}>TEST</span>
        )}
        {deleted && (
          <span style={{ marginLeft: '6px', fontSize: '10px', color: 'var(--admin-err)' }}>SİLİNMİŞ</span>
        )}
      </td>
      <td style={{ padding: '10px 8px', fontSize: '12px' }}>
        {social ? (
          <span style={{ color: social.discoverable ? 'var(--admin-text)' : 'var(--admin-text-dim)' }}>
            @{social.username}
            {!social.discoverable && ' (gizli)'}
          </span>
        ) : (
          <span style={{ color: 'var(--admin-text-dim)' }}>—</span>
        )}
      </td>
      <td style={{ padding: '10px 8px', color: role === 'admin' ? 'var(--admin-err)' : 'var(--admin-text-dim)' }}>
        {role ?? 'user'}
      </td>
      <td style={{ padding: '10px 8px', fontFamily: 'monospace', fontSize: '12px' }}>
        {platforms.join(', ') || '—'}
      </td>
      <td style={{ padding: '10px 8px' }}>{exportCount}</td>
      <td style={{ padding: '10px 8px', color: 'var(--admin-text-dim)', fontSize: '12px' }}>
        {user.created_at ? new Date(user.created_at).toLocaleDateString('tr-TR') : '—'}
      </td>
    </tr>
  )
}
