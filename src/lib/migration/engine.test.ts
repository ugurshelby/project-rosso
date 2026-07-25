import { describe, it, expect, vi, beforeEach } from 'vitest'

vi.mock('server-only', () => ({}))

// Mock Supabase
const mockSupabase = {
  from: vi.fn(),
  auth: { getUser: vi.fn() },
}
vi.mock('@/lib/supabase/server', () => ({
  createClient: vi.fn(() => Promise.resolve(mockSupabase)),
}))

// Mock platform services
vi.mock('@/lib/services/apple-music', () => ({
  createPlaylist: vi.fn(),
  searchCatalog: vi.fn(),
}))
vi.mock('@/lib/services/apple-music/jwt', () => ({
  getAppleDeveloperToken: vi.fn(() => Promise.resolve('dev-token')),
}))
vi.mock('@/lib/services/yt-music/client', () => ({
  createYtPlaylistOfficial: vi.fn(),
  addYtPlaylistItemOfficial: vi.fn(),
  searchYtVideoOfficial: vi.fn(),
}))
vi.mock('@/lib/crypto/token-cipher', () => ({
  encrypt: vi.fn((v: string) => `enc:${v}`),
  decrypt: vi.fn((v: string) => v.replace('enc:', '')),
}))
vi.mock('@/lib/services/token-refresh', () => ({
  ensureValidToken: vi.fn(),
}))

import {
  getMigrationJob,
  listMigrationJobs,
  createSyncRuleIfRequested,
  getUserTokens,
  migratePlaylist,
  addTracksToTarget,
  createTargetPlaylist,
  YT_MUSIC_MAX_TRACKS,
  ytMusicLimitMessage,
} from './engine'

// Helper: chainable Supabase mock builder
// `range` eklendi (2026-07-18 gece oturumu): getPlaylistTracks/enqueueMigration
// §1.65 sayfalama düzeltmesiyle .range() çağırır — ilk sayfada returnValue
// döner, ikinci çağrıda boş (döngü durur), diğer .from() zincirleri (range
// çağırmayanlar) etkilenmez çünkü hâlâ chain'i döner.
function makeMock(returnValue: unknown) {
  const chain: Record<string, unknown> = {}
  const methods = ['select', 'insert', 'update', 'eq', 'order', 'limit', 'single']
  methods.forEach((m) => {
    chain[m] = vi.fn(() => chain)
  })
  let rangeCallCount = 0
  chain.range = vi.fn(() => {
    const isFirstPage = rangeCallCount === 0
    rangeCallCount += 1
    if (isFirstPage) return chain
    const emptyPage = { data: [], error: null }
    return { ...chain, then: (resolve: (v: unknown) => unknown) => Promise.resolve(resolve(emptyPage)) }
  })
  ;(chain as { then: (resolve: (v: unknown) => unknown) => Promise<unknown> }).then = (resolve) =>
    Promise.resolve(resolve(returnValue))
  return chain
}

describe('getMigrationJob', () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  it('returns null when job not found', async () => {
    mockSupabase.from.mockReturnValue({
      select: vi.fn().mockReturnThis(),
      eq: vi.fn().mockReturnThis(),
      single: vi.fn().mockResolvedValue({ data: null, error: { message: 'not found' } }),
    })
    const result = await getMigrationJob('non-existent-id')
    expect(result).toBeNull()
  })

  it('returns job data when found', async () => {
    const job = { id: 'job-1', status: 'completed', matched: 10, total: 10, unmatched: [] }
    mockSupabase.from.mockReturnValue({
      select: vi.fn().mockReturnThis(),
      eq: vi.fn().mockReturnThis(),
      single: vi.fn().mockResolvedValue({ data: job, error: null }),
    })
    const result = await getMigrationJob('job-1')
    expect(result).toEqual(job)
    expect(result?.status).toBe('completed')
  })
})

describe('listMigrationJobs', () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  it('returns empty array when no jobs', async () => {
    mockSupabase.from.mockReturnValue({
      select: vi.fn().mockReturnThis(),
      order: vi.fn().mockReturnThis(),
      limit: vi.fn().mockResolvedValue({ data: null }),
    })
    const result = await listMigrationJobs()
    expect(result).toEqual([])
  })

  it('returns sorted job list', async () => {
    const jobs = [
      { id: 'job-2', status: 'partial', matched: 8, total: 10 },
      { id: 'job-1', status: 'completed', matched: 5, total: 5 },
    ]
    mockSupabase.from.mockReturnValue({
      select: vi.fn().mockReturnThis(),
      order: vi.fn().mockReturnThis(),
      limit: vi.fn().mockResolvedValue({ data: jobs }),
    })
    const result = await listMigrationJobs()
    expect(result).toHaveLength(2)
    expect(result[0].id).toBe('job-2')
  })
})

describe('getUserTokens', () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  it('uses ensureValidToken (auto-refresh) for yt_music access_token', async () => {
    const { ensureValidToken } = await import('@/lib/services/token-refresh')
    vi.mocked(ensureValidToken).mockResolvedValue('fresh-yt-access')

    mockSupabase.from.mockReturnValue({
      select: vi.fn().mockReturnThis(),
      eq: vi.fn().mockReturnThis(),
      single: vi.fn().mockResolvedValue({
        data: {
          access_token: 'enc:yt-access-stale',
          refresh_token: 'enc:yt-refresh',
          music_user_token: null,
          is_active: true,
        },
        error: null,
      }),
    })

    const tokens = await getUserTokens('user-1', 'yt_music')

    expect(ensureValidToken).toHaveBeenCalledWith('user-1', 'yt_music')
    expect(tokens.access_token).toBe('fresh-yt-access')
    expect(tokens.refresh_token).toBe('yt-refresh')
  })

  /**
   * BUG'DI (Efendim bildirdi 2026-07-11, canlı: `401 Invalid access token`):
   * Bu test eskiden "spotify token'ı ÇÖZÜLMEZ, ham döner" diye yazılmıştı ve
   * yorumunda "stored unencrypted for this platform" diyordu. Bu YANLIŞ:
   * canlıda Spotify access_token'ı AES-256-GCM ile ŞİFRELİ (510 karakter,
   * iv:tag:data). Yani Spotify'a token diye şifreli metin gidiyordu → 401.
   * Test, bug'ı "doğru davranış" diye kilitlemişti.
   *
   * Doğrusu: her platform ensureValidToken'dan geçer (süresi dolduysa yeniler,
   * şifreyi çözer).
   */
  it('spotify token’ını ensureValidToken ile ÇÖZER ve yeniler (ham göndermez)', async () => {
    const { ensureValidToken } = await import('@/lib/services/token-refresh')
    vi.mocked(ensureValidToken).mockResolvedValue('fresh-spotify-access')

    mockSupabase.from.mockReturnValue({
      select: vi.fn().mockReturnThis(),
      eq: vi.fn().mockReturnThis(),
      single: vi.fn().mockResolvedValue({
        data: {
          access_token: 'enc:spotify-access-encrypted',
          refresh_token: 'enc:spotify-refresh',
          music_user_token: null,
          is_active: true,
        },
        error: null,
      }),
    })

    const tokens = await getUserTokens('user-1', 'spotify')

    expect(ensureValidToken).toHaveBeenCalledWith('user-1', 'spotify')
    // Şifreli ham değer ASLA dönmemeli
    expect(tokens.access_token).toBe('fresh-spotify-access')
    expect(tokens.access_token).not.toContain('enc:')
    expect(tokens.refresh_token).toBe('spotify-refresh')
  })
})

/**
 * createTargetPlaylist — Spotify KÜTÜPHANE (follow) düzeltmesi (2026-07-25).
 *
 * 🔴 Efendim canlıda gördü: /me/playlists POST playlist'i OLUŞTURUR ve sahiplik
 * verir ama kullanıcının KÜTÜPHANESİNE eklemez — ayrıca PUT .../followers
 * gerekir, yoksa "Kitaplığım" altında görünmez. Bu iki test o düzeltmeyi
 * kalıcılaştırır: (1) follow gerçekten çağrılıyor, (2) follow BAŞARISIZ olsa
 * bile playlist ID döner — follow ikincil, taşımayı düşürmez.
 */
describe('createTargetPlaylist — Spotify kütüphaneye ekleme (follow)', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    // Spotify token'ı çözülür (ham gönderilmez).
    // ensureValidToken mock'u getUserTokens içinde kullanılır.
  })

  async function primeSpotifyTokens() {
    const { ensureValidToken } = await import('@/lib/services/token-refresh')
    vi.mocked(ensureValidToken).mockResolvedValue('spotify-access')
    mockSupabase.from.mockReturnValue({
      select: vi.fn().mockReturnThis(),
      eq: vi.fn().mockReturnThis(),
      single: vi.fn().mockResolvedValue({
        data: {
          access_token: 'enc:acc',
          refresh_token: 'enc:ref',
          music_user_token: null,
          is_active: true,
        },
        error: null,
      }),
    })
  }

  it('oluşturduktan SONRA followers PUT çağırır (kütüphaneye ekler)', async () => {
    await primeSpotifyTokens()
    const fetchMock = vi
      .fn()
      // 1) create playlist → 200 + id
      .mockResolvedValueOnce({
        ok: true,
        json: async () => ({ id: 'pl-new' }),
      })
      // 2) follow → 200
      .mockResolvedValueOnce({ ok: true, text: async () => '' })
    vi.stubGlobal('fetch', fetchMock)

    const id = await createTargetPlaylist('user-1', 'spotify', 'Test')

    expect(id).toBe('pl-new')
    // İkinci çağrı follow olmalı: doğru URL + PUT.
    const followCall = fetchMock.mock.calls[1]
    expect(followCall[0]).toContain('/playlists/pl-new/followers')
    expect(followCall[1].method).toBe('PUT')
  })

  it('follow BAŞARISIZ olsa bile playlist ID döner (follow ikincil)', async () => {
    await primeSpotifyTokens()
    const fetchMock = vi
      .fn()
      .mockResolvedValueOnce({ ok: true, json: async () => ({ id: 'pl-2' }) })
      // follow 403 (Dev Mode kısıtı gibi) — taşımayı DÜŞÜRMEMELİ.
      .mockResolvedValueOnce({ ok: false, status: 403, text: async () => 'Forbidden' })
    vi.stubGlobal('fetch', fetchMock)

    const id = await createTargetPlaylist('user-1', 'spotify', 'Test')
    expect(id).toBe('pl-2') // follow patladı ama playlist yine döndü
  })
})

/**
 * FAZ YT-2: "50'den uzunsa REDDET" kapısı KALDIRILDI.
 *
 * Eski test bu reddi doğruluyordu — ve o red, Efendim'in 233 şarkılık
 * playlist'inin HİÇ taşınamamasının sebebiydi. Artık `/api/migrate` kapasiteyi
 * ölçüp uzun playlist'i KUYRUĞA alıyor; `migratePlaylist` yalnızca tek seferde
 * biten taşımalar için çağrılıyor ve boyuta BAKMIYOR.
 */
describe('migratePlaylist — uzun playlist artık REDDEDİLMEZ', () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  it('50 şarkıdan uzun yt_music taşımasını REDDETMEZ (kuyruk devreye girer)', async () => {
    const tracks = Array.from({ length: YT_MUSIC_MAX_TRACKS + 1 }, (_, i) => ({
      position: i,
      tracks: {
        id: `track-${i}`,
        isrc: null,
        title: `Song ${i}`,
        artists: ['Artist'],
        duration_ms: 200000,
        spotify_id: `sp-${i}`,
        yt_video_id: `cached-${i}`, // önbellekli → arama yapılmaz
      },
    }))

    const { createYtPlaylistOfficial, addYtPlaylistItemOfficial } =
      await import('@/lib/services/yt-music/client')
    const { ensureValidToken } = await import('@/lib/services/token-refresh')

    vi.mocked(ensureValidToken).mockResolvedValue('tok')
    vi.mocked(createYtPlaylistOfficial).mockResolvedValue({
      available: true,
      data: { playlistId: 'yt-pl-1' },
    } as never)
    vi.mocked(addYtPlaylistItemOfficial).mockResolvedValue({
      available: true,
      data: { status: 'added' },
    } as never)

    mockSupabase.from.mockImplementation((table: string) => {
      if (table === 'migration_jobs') {
        return {
          insert: vi.fn().mockReturnThis(),
          select: vi.fn().mockReturnThis(),
          single: vi.fn().mockResolvedValue({ data: { id: 'job-1' }, error: null }),
          update: vi.fn().mockReturnThis(),
          eq: vi.fn().mockResolvedValue({ error: null }),
        }
      }
      if (table === 'playlist_tracks') {
        // getPlaylistTracks artık sayfalıyor (§1.65): zincir .order().range() ile
        // biter; veri PAGE'den küçük olduğu için döngü ilk sayfada durur.
        return {
          select: vi.fn().mockReturnThis(),
          eq: vi.fn().mockReturnThis(),
          order: vi.fn().mockReturnThis(),
          range: vi.fn().mockResolvedValue({ data: tracks, error: null }),
        }
      }
      if (table === 'platform_connections') {
        return {
          select: vi.fn().mockReturnThis(),
          eq: vi.fn().mockReturnThis(),
          single: vi.fn().mockResolvedValue({
            data: {
              access_token: 'enc:tok',
              refresh_token: 'enc:ref',
              is_active: true,
              subscription_active: true,
            },
            error: null,
          }),
        }
      }
      if (table === 'tracks') {
        return { update: vi.fn(() => ({ eq: vi.fn().mockReturnThis(), is: vi.fn().mockResolvedValue({ error: null }) })) }
      }
      return {
        select: vi.fn().mockReturnThis(),
        eq: vi.fn().mockReturnThis(),
        single: vi.fn().mockResolvedValue({ data: null, error: null }),
        update: vi.fn().mockReturnThis(),
      }
    })

    // ASIL İDDİA: artık PATLAMIYOR.
    const result = await migratePlaylist(
      'user-1', 'playlist-1', 'spotify', 'yt_music', 'Big Playlist',
    )

    expect(result.total).toBe(YT_MUSIC_MAX_TRACKS + 1)
    expect(result.status).not.toBe('failed')
  })
})

/**
 * Kota sınırını kullanıcıya SEBEBİYLE söylemek (2026-07-12, NotebookLM raporu).
 *
 * "Desteklenmiyor" demek kullanıcıyı çıkmaza sokar — bunun bizim bir eksiğimiz mi,
 * yoksa YouTube'un kuralı mı olduğunu bilemez. Rapor gerçek maliyeti verdi:
 * şarkı başına 150 birim (100 arama + 50 ekleme), günlük kota 10.000 → ~66 şarkı.
 */
describe('ytMusicLimitMessage — dürüst kota mesajı', () => {
  it('kaç şarkı olduğunu ve sınırı söyler', () => {
    const msg = ytMusicLimitMessage(120)
    expect(msg).toContain('120')
    expect(msg).toContain(String(YT_MUSIC_MAX_TRACKS))
  })

  it('SEBEBİ söyler — sınır bizde değil, YouTube kotasında', () => {
    const msg = ytMusicLimitMessage(120)
    expect(msg).toMatch(/kota/i)
    expect(msg).toMatch(/YouTube/i)
  })

  it('kullanıcıya NE YAPABİLECEĞİNİ söyler (çıkmaz sokak bırakmaz)', () => {
    expect(ytMusicLimitMessage(120)).toMatch(/böl|küçük/i)
  })
})

/**
 * SIRA BÜTÜNLÜĞÜ (NotebookLM raporu §3 uyarısı, 2026-07-12).
 *
 * Rapor: "POST /playlists/{id}/tracks çağrılarını paralelleştirmek şarkı sırasını
 * bozar." Denetledik — kodumuz ZATEN sıralı (for + await, Promise.all YOK).
 * Düzeltilecek bir şey yoktu.
 *
 * Bu test o doğruluğu KİLİTLER: ileride biri "hızlandıralım" diye Promise.all
 * koyarsa, taşınan playlist'in sırası sessizce bozulurdu — kullanıcı bunu ancak
 * playlist'i açıp bakınca fark ederdi. Test şimdi patlar.
 */
describe('addTracksToTarget — sıra bütünlüğü', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    vi.stubGlobal('fetch', vi.fn(async () => new Response('{}', { status: 201 })))
  })

  it('Spotify: şarkılar KAYNAK SIRASIYLA, 100lük partiler hâlinde yazılır', async () => {
    mockSupabase.from.mockReturnValue({
      select: vi.fn().mockReturnThis(),
      eq: vi.fn().mockReturnThis(),
      single: vi.fn().mockResolvedValue({
        data: { access_token: 'enc:tok', is_active: true }, error: null,
      }),
    })
    const { ensureValidToken } = await import('@/lib/services/token-refresh')
    vi.mocked(ensureValidToken).mockResolvedValue('tok')

    // 150 şarkı → 2 parti (100 + 50). Sıra bozulursa yakalanır.
    const ids = Array.from({ length: 150 }, (_, i) => `t${String(i).padStart(3, '0')}`)
    await addTracksToTarget('u1', 'spotify', 'pl1', ids)

    const calls = vi.mocked(fetch).mock.calls
    expect(calls).toHaveLength(2)

    const sent = calls.flatMap(
      (c) => (JSON.parse((c[1] as RequestInit).body as string) as { uris: string[] }).uris,
    )
    // Gönderilen URI'ler kaynak sırasıyla BİREBİR aynı olmalı
    expect(sent).toEqual(ids.map((id) => `spotify:track:${id}`))
  })
})

describe('migration status logic', () => {
  it('partial: when matched < total but > 0', () => {
    const matched = 5 as number
    const total = 10 as number
    const status = matched === total ? 'completed' : matched > 0 ? 'partial' : 'failed'
    expect(status).toBe('partial')
  })

  it('completed: when matched === total', () => {
    const matched = 10 as number
    const total = 10 as number
    const status = matched === total ? 'completed' : matched > 0 ? 'partial' : 'failed'
    expect(status).toBe('completed')
  })

  it('failed: when matched === 0', () => {
    const matched = 0 as number
    const total = 10 as number
    const status = matched === total ? 'completed' : matched > 0 ? 'partial' : 'failed'
    expect(status).toBe('failed')
  })

  it('unmatched reason is no_isrc when isrc is null', () => {
    const track = { isrc: null, name: 'Song', artist_name: 'Artist' }
    const reason = track.isrc ? 'not_found' : 'no_isrc'
    expect(reason).toBe('no_isrc')
  })

  it('unmatched reason is not_found when isrc exists but lookup failed', () => {
    const track = { isrc: 'USAT12345678', name: 'Song', artist_name: 'Artist' }
    const reason = track.isrc ? 'not_found' : 'no_isrc'
    expect(reason).toBe('not_found')
  })
})

describe('createSyncRuleIfRequested', () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  it('inserts a sync_rule when autoSync is true and migration succeeded', async () => {
    const insertMock = vi.fn().mockResolvedValue({ error: null })
    mockSupabase.from.mockReturnValue({ insert: insertMock })

    await createSyncRuleIfRequested({
      userId: 'u1',
      playlistId: 'pl-db-1',
      target: 'yt_music',
      autoSync: true,
      migrationStatus: 'completed',
    })

    expect(mockSupabase.from).toHaveBeenCalledWith('sync_rules')
    expect(insertMock).toHaveBeenCalledWith({
      user_id: 'u1',
      playlist_id: 'pl-db-1',
      target_platforms: ['yt_music'],
      conflict_policy: 'source_wins',
      enabled: true,
    })
  })

  it('does not insert when autoSync is false', async () => {
    await createSyncRuleIfRequested({
      userId: 'u1',
      playlistId: 'pl-db-1',
      target: 'yt_music',
      autoSync: false,
      migrationStatus: 'completed',
    })

    expect(mockSupabase.from).not.toHaveBeenCalled()
  })

  it('does not insert when migration failed (even if autoSync is true)', async () => {
    await createSyncRuleIfRequested({
      userId: 'u1',
      playlistId: 'pl-db-1',
      target: 'yt_music',
      autoSync: true,
      migrationStatus: 'failed',
    })

    expect(mockSupabase.from).not.toHaveBeenCalled()
  })

  it('does not insert when autoSync is undefined (default off)', async () => {
    await createSyncRuleIfRequested({
      userId: 'u1',
      playlistId: 'pl-db-1',
      target: 'spotify',
      migrationStatus: 'completed',
    })

    expect(mockSupabase.from).not.toHaveBeenCalled()
  })

  it('swallows insert errors silently (sync rule is a bonus, not critical to migration)', async () => {
    const insertMock = vi.fn().mockResolvedValue({ error: { message: 'unique violation' } })
    mockSupabase.from.mockReturnValue({ insert: insertMock })

    await expect(
      createSyncRuleIfRequested({
        userId: 'u1',
        playlistId: 'pl-db-1',
        target: 'yt_music',
        autoSync: true,
        migrationStatus: 'completed',
      }),
    ).resolves.not.toThrow()
  })
})

/**
 * EŞLEŞME ÖNBELLEĞİ (FAZ YT-2) — kotanın en büyük kazancı.
 *
 * Canlı ölçüm: `tracks.yt_video_id` sütunu ZATEN VARDI ama 0/11.692 doluydu.
 * Motor şarkıyı buluyor, playlist'e ekliyor, video kimliğini ATIYORDU. Aynı
 * şarkı ertesi gün yine 100 birim harcayıp aranıyordu.
 *
 * Arama = 100 birim (kotanın %99'u). Önbellek isabeti bunu SIFIRA indirir:
 * 150 → 50 birim → 66 şarkı/gün → ~200 şarkı/gün.
 */
describe('resolveOnYT — eşleşme önbelleği', () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  function mockTracks(rows: Array<{ id: string; yt_video_id: string | null }>) {
    const updateEq = vi.fn().mockReturnThis()
    const updateIs = vi.fn().mockResolvedValue({ error: null })

    mockSupabase.from.mockImplementation((table: string) => {
      if (table === 'migration_jobs') {
        return {
          insert: vi.fn().mockReturnThis(),
          select: vi.fn().mockReturnThis(),
          single: vi.fn().mockResolvedValue({ data: { id: 'job-1' }, error: null }),
          update: vi.fn().mockReturnThis(),
          eq: vi.fn().mockResolvedValue({ error: null }),
        }
      }
      if (table === 'playlist_tracks') {
        // getPlaylistTracks sayfalaması: .order() zinciri sürdürür, .range() veriyi döndürür.
        return {
          select: vi.fn().mockReturnThis(),
          eq: vi.fn().mockReturnThis(),
          order: vi.fn().mockReturnThis(),
          range: vi.fn().mockResolvedValue({
            data: rows.map((r, i) => ({
              position: i,
              tracks: {
                id: r.id,
                isrc: null,
                title: `Song ${i}`,
                artists: ['Artist'],
                duration_ms: 200000,
                spotify_id: `sp-${i}`,
                yt_video_id: r.yt_video_id,
              },
            })),
            error: null,
          }),
        }
      }
      if (table === 'tracks') {
        return { update: vi.fn(() => ({ eq: updateEq, is: updateIs })) }
      }
      if (table === 'platform_connections') {
        // createTargetPlaylist token arar; yoksa "YT Music not connected" atar.
        return {
          select: vi.fn().mockReturnThis(),
          eq: vi.fn().mockReturnThis(),
          single: vi.fn().mockResolvedValue({
            // is_active ZORUNLU — getUserTokens yoksa "not connected" atar.
            data: {
              access_token: 'enc:tok',
              refresh_token: 'enc:ref',
              is_active: true,
              subscription_active: true,
              storefront: 'tr',
            },
            error: null,
          }),
        }
      }
      return {
        select: vi.fn().mockReturnThis(),
        eq: vi.fn().mockReturnThis(),
        single: vi.fn().mockResolvedValue({ data: null, error: null }),
        update: vi.fn().mockReturnThis(),
      }
    })

    return { updateIs }
  }

  it('önbellekte video varsa ARAMA YAPMAZ (100 birim tasarruf)', async () => {
    const { searchYtVideoOfficial, createYtPlaylistOfficial, addYtPlaylistItemOfficial } =
      await import('@/lib/services/yt-music/client')
    const { ensureValidToken } = await import('@/lib/services/token-refresh')

    vi.mocked(ensureValidToken).mockResolvedValue('tok')
    vi.mocked(createYtPlaylistOfficial).mockResolvedValue({
      available: true,
      data: { playlistId: 'yt-pl-1' },
    } as never)
    vi.mocked(addYtPlaylistItemOfficial).mockResolvedValue({
      available: true,
      data: { status: 'added' },
    } as never)

    mockTracks([{ id: 't1', yt_video_id: 'cached-vid-1' }])

    await migratePlaylist('user-1', 'pl-1', 'spotify', 'yt_music', 'Test')

    // ASIL İDDİA: arama HİÇ çağrılmadı.
    expect(searchYtVideoOfficial).not.toHaveBeenCalled()
  })

  it('önbellek boşsa ARAR ve sonucu ÖNBELLEĞE YAZAR', async () => {
    const { searchYtVideoOfficial, createYtPlaylistOfficial, addYtPlaylistItemOfficial } =
      await import('@/lib/services/yt-music/client')
    const { ensureValidToken } = await import('@/lib/services/token-refresh')

    vi.mocked(ensureValidToken).mockResolvedValue('tok')
    vi.mocked(searchYtVideoOfficial).mockResolvedValue({
      available: true,
      data: { video_id: 'found-vid-9' },
    } as never)
    vi.mocked(createYtPlaylistOfficial).mockResolvedValue({
      available: true,
      data: { playlistId: 'yt-pl-1' },
    } as never)
    vi.mocked(addYtPlaylistItemOfficial).mockResolvedValue({
      available: true,
      data: { status: 'added' },
    } as never)

    const { updateIs } = mockTracks([{ id: 't1', yt_video_id: null }])

    await migratePlaylist('user-1', 'pl-1', 'spotify', 'yt_music', 'Test')

    expect(searchYtVideoOfficial).toHaveBeenCalled()
    // Bulunan kimlik KALICI yazıldı → bir daha aranmayacak.
    expect(updateIs).toHaveBeenCalledWith('yt_video_id', null)
  })
})
