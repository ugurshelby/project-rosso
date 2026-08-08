import { notFound } from 'next/navigation'
import { createServiceClient } from '@/lib/supabase/server'
import { AdminUserActions } from './user-actions'

export const dynamic = 'force-dynamic'

const BUCKET = 'profile-photos'

/** Soft-delete → kalıcı silme bekleme süresi. API tarafıyla aynı olmalı
 *  (`api/admin/users/[id]/purge/route.ts`). */
const PURGE_AFTER_DAYS = 30

export default async function AdminUserDetailPage({
  params,
}: {
  params: Promise<{ id: string }>
}) {
  const { id } = await params
  const client = await createServiceClient()

  const { data: userData } = await client.auth.admin.getUserById(id)
  if (!userData?.user) notFound()
  const user = userData.user

  const [connRes, jobRes, peRes, spRes, photoRes, tasteRes, genreRes, weightRes, consentRes] =
    await Promise.all([
      client.from('platform_connections').select('platform, is_active, token_expires').eq('user_id', id),
      client.from('export_jobs').select('id, status, file_name, error_count, created_at').eq('user_id', id).order('created_at', { ascending: false }),
      client.from('play_events').select('id', { count: 'exact', head: true }).eq('user_id', id),
      client.from('social_profiles').select('username, display_name, bio, gender, gender_pref, birth_date, is_discoverable, onboarded_at, deleted_at, deleted_by, deleted_reason').eq('user_id', id).maybeSingle(),
      client.from('profile_photos').select('storage_path, is_main, position').eq('user_id', id).order('position', { ascending: true }),
      client.from('user_taste_profile').select('*').eq('user_id', id).maybeSingle(),
      client.from('user_genre_vectors').select('vector, dominant_genre, contributing_tracks').eq('user_id', id).maybeSingle(),
      client.from('user_track_weights').select('title, artist, final_weight, is_evergreen').eq('user_id', id).order('final_weight', { ascending: false }).limit(8),
      client.from('user_consents').select('consent_type, granted').eq('user_id', id),
    ])

  const connections = connRes.data ?? []
  const jobs = jobRes.data ?? []
  const playEventCount = peRes.count ?? 0
  const social = spRes.data
  const photos = photoRes.data ?? []
  const taste = tasteRes.data
  const genre = genreRes.data
  const weights = weightRes.data ?? []
  const consents = consentRes.data ?? []

  // Ana foto signed URL (admin görüntüleme).
  let mainPhotoUrl: string | null = null
  const mainPath = photos.find((p) => p.is_main)?.storage_path ?? photos[0]?.storage_path
  if (mainPath) {
    const { data: signed } = await client.storage.from(BUCKET).createSignedUrl(mainPath, 3600)
    mainPhotoUrl = signed?.signedUrl ?? null
  }

  const age = computeAge(social?.birth_date ?? null)

  const isTest = Boolean((user.user_metadata as Record<string, unknown>)?.is_test)

  // Tür vektörü → sıralı ilk 6.
  const genreEntries: [string, number][] = genre?.vector
    ? Object.entries(genre.vector as Record<string, number>).sort((a, b) => b[1] - a[1]).slice(0, 6)
    : []

  return (
    <div style={{ maxWidth: '760px' }}>
      <div style={{ display: 'flex', alignItems: 'center', gap: '12px', marginBottom: '4px' }}>
        <h1 style={{ fontSize: '18px', fontWeight: 600 }}>{user.email}</h1>
        {isTest && (
          <span style={{ fontSize: '11px', color: 'var(--admin-accent)', border: '1px solid var(--admin-accent)', borderRadius: '4px', padding: '1px 6px' }}>
            TEST
          </span>
        )}
        {social?.deleted_at && (
          <span style={{ fontSize: '11px', color: 'var(--admin-err)', border: '1px solid var(--admin-err)', borderRadius: '4px', padding: '1px 6px' }}>
            SİLİNMİŞ
          </span>
        )}
      </div>
      <div style={{ fontSize: '12px', color: 'var(--admin-text-dim)', marginBottom: '28px', fontFamily: 'monospace' }}>{user.id}</div>

      {social?.deleted_at && (
        <div style={{ border: '1px solid var(--admin-err)', borderRadius: '4px', padding: '12px', marginBottom: '28px', fontSize: '13px' }}>
          <div style={{ marginBottom: '4px' }}>
            {new Date(social.deleted_at).toLocaleString('tr-TR')} tarihinde silinmiş olarak işaretlendi.
          </div>
          <div style={{ fontSize: '12px', color: 'var(--admin-text-dim)' }}>
            Veri duruyor, geri alınabilir.
            {social.deleted_reason ? ` Sebep: ${social.deleted_reason}` : ''}
          </div>
        </div>
      )}

      {/* ── Sosyal Profil ── */}
      <Section title="Sosyal Profil">
        {!social ? (
          <Dim>Sosyal profil yok (onboarding tamamlanmamış).</Dim>
        ) : (
          <div style={{ display: 'flex', gap: '16px', alignItems: 'flex-start' }}>
            {mainPhotoUrl ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={mainPhotoUrl} alt="" style={{ width: '84px', height: '84px', borderRadius: '8px', objectFit: 'cover', border: '1px solid var(--admin-border)' }} />
            ) : (
              <div style={{ width: '84px', height: '84px', borderRadius: '8px', border: '1px solid var(--admin-border)', display: 'grid', placeItems: 'center', color: 'var(--admin-text-dim)', fontSize: '11px' }}>foto yok</div>
            )}
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '8px', flex: 1 }}>
              <Field k="Kullanıcı adı" v={`@${social.username}`} />
              <Field k="Görünen ad" v={social.display_name ?? '—'} />
              <Field k="Cinsiyet" v={social.gender} />
              <Field k="Tercih" v={(social.gender_pref ?? []).join(', ') || '—'} />
              <Field k="Yaş" v={age != null ? String(age) : '—'} />
              <Field k="Keşfedilebilir" v={social.is_discoverable ? 'Evet' : 'Hayır'} />
              <Field k="Foto sayısı" v={String(photos.length)} />
              <Field k="Onboarded" v={social.onboarded_at ? new Date(social.onboarded_at).toLocaleDateString('tr-TR') : '—'} />
            </div>
          </div>
        )}
        {social?.bio && (
          <div style={{ marginTop: '10px', fontSize: '13px', color: 'var(--admin-text-dim)', fontStyle: 'italic' }}>“{social.bio}”</div>
        )}
      </Section>

      {/* ── Taste / Eşleşme Kriterleri ── */}
      {(taste || genre || weights.length > 0) && (
        <Section title="Taste & Eşleşme Kriterleri">
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '8px', marginBottom: '12px' }}>
            <Field k="Dominant tür" v={genre?.dominant_genre ?? '—'} />
            <Field k="Katkı track" v={genre?.contributing_tracks != null ? String(genre.contributing_tracks) : '—'} />
            {taste && <>
              <Field k="Zirve saat" v={taste.peak_hour != null ? `${taste.peak_hour}:00` : '—'} />
              <Field k="Gece kuşu" v={taste.is_night_owl ? 'Evet' : 'Hayır'} />
              <Field k="Shuffle eğilimi" v={fmt(taste.shuffle_reliance)} />
              <Field k="Tamamlama sadakati" v={fmt(taste.completion_loyalty)} />
              <Field k="Keşif oranı" v={fmt(taste.exploration_rate)} />
              <Field k="Mainstream" v={fmt(taste.mainstream_ness)} />
            </>}
          </div>

          {genreEntries.length > 0 && (
            <div style={{ marginBottom: '12px' }}>
              <Dim>Tür vektörü</Dim>
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: '6px', marginTop: '6px' }}>
                {genreEntries.map(([g, w]) => (
                  <span key={g} style={{ fontSize: '12px', fontFamily: 'monospace', border: '1px solid var(--admin-border)', borderRadius: '4px', padding: '2px 8px', color: 'var(--admin-text-dim)' }}>
                    {g} · {fmt(w)}
                  </span>
                ))}
              </div>
            </div>
          )}

          {taste?.identity_words && (taste.identity_words as string[]).length > 0 && (
            <div style={{ marginBottom: '12px' }}>
              <Dim>Kimlik kelimeleri</Dim>
              <div style={{ marginTop: '4px', fontSize: '13px' }}>{(taste.identity_words as string[]).join(' · ')}</div>
            </div>
          )}

          {weights.length > 0 && (
            <div>
              <Dim>Top ağırlıklı şarkılar</Dim>
              <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '12px', marginTop: '6px' }}>
                <tbody>
                  {weights.map((w, i) => (
                    <tr key={i} style={{ borderBottom: '1px solid var(--admin-border)' }}>
                      <td style={{ padding: '5px 8px' }}>{w.title}</td>
                      <td style={{ padding: '5px 8px', color: 'var(--admin-text-dim)' }}>{w.artist}</td>
                      <td style={{ padding: '5px 8px', fontFamily: 'monospace', color: 'var(--admin-text-dim)' }}>{fmt(w.final_weight)}</td>
                      <td style={{ padding: '5px 8px', fontSize: '11px', color: 'var(--admin-text-dim)' }}>{w.is_evergreen ? 'evergreen' : 'now'}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </Section>
      )}

      {/* ── Rıza ── */}
      {consents.length > 0 && (
        <Section title="Rıza (Consent)">
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: '8px' }}>
            {consents.map((c) => (
              <span key={c.consent_type} style={{ fontSize: '12px', border: '1px solid var(--admin-border)', borderRadius: '4px', padding: '2px 8px', color: c.granted ? 'var(--admin-text)' : 'var(--admin-text-dim)' }}>
                {c.consent_type}: {c.granted ? '✓' : '✗'}
              </span>
            ))}
          </div>
        </Section>
      )}

      {/* ── Yönetim ── */}
      {social && (
        <Section title="Yönetim">
          <AdminUserActions
            userId={id}
            isDiscoverable={social.is_discoverable}
            isTest={isTest}
            label={social.username}
            email={user.email ?? ''}
            deletedAt={social.deleted_at}
            purgeAfterDays={PURGE_AFTER_DAYS}
            playEventCount={playEventCount}
          />
        </Section>
      )}

      {/* ── Meta ── */}
      <Section title="Meta">
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '8px' }}>
          <Field k="Kayıt" v={user.created_at ? new Date(user.created_at).toLocaleString('tr-TR') : '—'} />
          <Field k="Son giriş" v={user.last_sign_in_at ? new Date(user.last_sign_in_at).toLocaleString('tr-TR') : '—'} />
          <Field k="Rol" v={(user.user_metadata as Record<string, unknown>)?.role as string ?? 'user'} />
          <Field k="Play Events" v={playEventCount.toLocaleString('tr-TR')} />
        </div>
      </Section>

      {/* ── Platform Bağlantıları ── */}
      <Section title="Platform Bağlantıları">
        {connections.length === 0 ? (
          <Dim>Bağlantı yok</Dim>
        ) : (
          <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '13px' }}>
            <thead>
              <tr style={{ color: 'var(--admin-text-dim)', borderBottom: '1px solid var(--admin-border)' }}>
                {['Platform', 'Aktif', 'Token son kullanma'].map((h) => (
                  <th key={h} style={{ textAlign: 'left', padding: '6px 8px', fontWeight: 400 }}>{h}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {connections.map((c) => (
                <tr key={c.platform as string} style={{ borderBottom: '1px solid var(--admin-border)' }}>
                  <td style={{ padding: '8px', fontFamily: 'monospace' }}>{c.platform as string}</td>
                  <td style={{ padding: '8px' }}>{c.is_active ? 'Evet' : 'Hayır'}</td>
                  <td style={{ padding: '8px', color: 'var(--admin-text-dim)' }}>
                    {c.token_expires ? new Date(c.token_expires as string).toLocaleString('tr-TR') : '—'}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </Section>

      {/* ── Export Geçmişi ── */}
      <Section title={`Export Geçmişi (${jobs.length})`}>
        {jobs.length === 0 ? (
          <Dim>Export yok</Dim>
        ) : (
          <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '13px' }}>
            <thead>
              <tr style={{ color: 'var(--admin-text-dim)', borderBottom: '1px solid var(--admin-border)' }}>
                {['Durum', 'Dosya', 'Hata', 'Tarih'].map((h) => (
                  <th key={h} style={{ textAlign: 'left', padding: '6px 8px', fontWeight: 400 }}>{h}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {jobs.map((j) => (
                <tr key={j.id as string} style={{ borderBottom: '1px solid var(--admin-border)' }}>
                  <td style={{ padding: '8px' }}>{j.status as string}</td>
                  <td style={{ padding: '8px', color: 'var(--admin-text-dim)', fontSize: '12px' }}>{j.file_name as string ?? '—'}</td>
                  <td style={{ padding: '8px' }}>{j.error_count as number ?? 0}</td>
                  <td style={{ padding: '8px', color: 'var(--admin-text-dim)', fontSize: '12px' }}>
                    {new Date(j.created_at as string).toLocaleString('tr-TR')}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </Section>
    </div>
  )
}

// ── küçük sunum yardımcıları ──
function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <section style={{ marginBottom: '28px' }}>
      <h2 style={{ fontSize: '13px', color: 'var(--admin-text-dim)', marginBottom: '10px' }}>{title}</h2>
      {children}
    </section>
  )
}
function Field({ k, v }: { k: string; v: string }) {
  return (
    <div style={{ border: '1px solid var(--admin-border)', borderRadius: '4px', padding: '10px 12px', backgroundColor: 'var(--admin-surface)' }}>
      <div style={{ fontSize: '11px', color: 'var(--admin-text-dim)', marginBottom: '4px' }}>{k}</div>
      <div style={{ fontSize: '13px' }}>{v}</div>
    </div>
  )
}
function Dim({ children }: { children: React.ReactNode }) {
  return <div style={{ color: 'var(--admin-text-dim)', fontSize: '13px' }}>{children}</div>
}
function fmt(n: number | null | undefined): string {
  return n == null ? '—' : (Math.round(Number(n) * 100) / 100).toString()
}
function computeAge(birthDate: string | null): number | null {
  if (!birthDate) return null
  const ms = Date.now() - new Date(birthDate).getTime()
  return Math.floor(ms / (365.25 * 24 * 3600 * 1000))
}
