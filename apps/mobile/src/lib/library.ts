import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { supabase } from './supabase'
import { cacheFor } from './cache-policy'


/**
 * Kütüphane ve hesap verisi — çalma listeleri, platform bağlantıları,
 * otomasyon kuralları. Web'in `/playlists`, `/data`, `/settings/automations`
 * sayfalarıyla AYNI tabloları okur (karar-8: tek veri kaynağı).
 *
 * 🔒 GÜVENLİK KIRMIZI ÇİZGİSİ — `platform_connections` tablosunda
 * `access_token`, `refresh_token`, `music_user_token` kolonları var.
 * Bunlar mobil istemciye ASLA seçilmez. RLS "kendi satırın" der, yani
 * `select('*')` yazsak sorgu ÇALIŞIR ve token'lar telefona iner — hata
 * vermez, sessizce sızar. Bu yüzden her sorgu kolonlarını AÇIKÇA sayar.
 */

async function currentUserId(): Promise<string | null> {
  const { data } = await supabase.auth.getUser()
  return data.user?.id ?? null
}

// ── Çalma listeleri ──

export interface PlaylistRow {
  id: string
  name: string
  platform: string
  trackCount: number
  coverUrl: string | null
  syncedAt: string | null
  /** Son değişiklik — `syncedAt` NULL olduğunda "yeni" sıralamasının ölçüsü. */
  updatedAt: string | null
  platformId: string | null
  isPublic: boolean
  description: string | null
}

/**
 * Kullanıcının çalma listeleri. Web `/playlists` ile aynı alanlar.
 * Ada göre sıralı — web de öyle sıralıyor, iki taraf aynı görünsün.
 */
export function usePlaylists() {
  return useQuery({
    queryKey: ['playlists'],
    queryFn: async (): Promise<PlaylistRow[]> => {
      const userId = await currentUserId()
      if (!userId) return []

      const { data, error } = await supabase
        .from('playlists')
        /*
         * ⚠ §14 kırmızı çizgisi: kolonlar TEK TEK sayılır, `select('*')` yasak.
         *
         * `updated_at` FAZ 11.5'te eklendi: ölçüldü (2026-08-09, canlı DB)
         * 142 listenin **28'inde `synced_at` NULL**. "Yeni" sıralaması yalnız
         * `synced_at`'e bakınca o 28 liste sessizce listenin dibine düşüyordu
         * — sıralama "çalışıyor" görünüp yanlış sonuç veriyordu.
         */
        .select(
          'id, name, platform, track_count, cover_url, image_url, synced_at, updated_at, platform_id, is_public, description',
        )
        .eq('user_id', userId)
        .order('name')

      if (error) throw error

      type Row = {
        id: string
        name: string | null
        platform: string | null
        track_count: number | null
        cover_url: string | null
        image_url: string | null
        synced_at: string | null
        updated_at: string | null
        platform_id: string | null
        is_public: boolean | null
        description: string | null
      }

      return ((data ?? []) as Row[]).map((p) => ({
        id: p.id,
        name: p.name ?? 'Untitled playlist',
        platform: p.platform ?? 'spotify',
        trackCount: Number(p.track_count ?? 0),
        // Katalogda iki kapak kolonu var; hangisi doluysa o kullanılır.
        coverUrl: p.cover_url ?? p.image_url ?? null,
        syncedAt: p.synced_at,
        /**
         * "Yeni" sıralamasının yedek ölçüsü. `synced_at` NULL olan 28 liste
         * için bu dolu — ikisinin en yenisi alınır (bkz. `PlaylistsScreen`).
         */
        updatedAt: p.updated_at,
        platformId: p.platform_id,
        isPublic: Boolean(p.is_public),
        description: p.description,
      }))
    },
    staleTime: cacheFor('library').staleTime,
    gcTime: cacheFor('library').gcTime,
  })
}

export interface CreatePlaylistInput {
  name: string
  description?: string
  isPublic?: boolean
}

/**
 * Çalma listesi oluşturma mutation'ı — anında iyimser (optimistic) ekleme.
 */
export function useCreatePlaylist() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: async (input: CreatePlaylistInput): Promise<PlaylistRow> => {
      const userId = await currentUserId()
      if (!userId) throw new Error('Not authenticated')

      const { data, error } = await supabase
        .from('playlists')
        .insert({
          user_id: userId,
          name: input.name.trim(),
          description: input.description?.trim() ?? null,
          is_public: input.isPublic ?? false,
          platform: 'spotify',
          track_count: 0,
        })
        .select(
          'id, name, platform, track_count, cover_url, image_url, synced_at, updated_at, platform_id, is_public, description',
        )
        .single()

      if (error) throw error

      return {
        id: data.id,
        name: data.name ?? input.name,
        platform: data.platform ?? 'spotify',
        trackCount: Number(data.track_count ?? 0),
        coverUrl: data.cover_url ?? data.image_url ?? null,
        syncedAt: data.synced_at,
        updatedAt: data.updated_at ?? new Date().toISOString(),
        platformId: data.platform_id,
        isPublic: Boolean(data.is_public),
        description: data.description,
      }
    },
    onMutate: async (newPlaylist) => {
      await qc.cancelQueries({ queryKey: ['playlists'] })
      const previousPlaylists = qc.getQueryData<PlaylistRow[]>(['playlists'])

      const optimisticPlaylist: PlaylistRow = {
        id: `temp-${Date.now()}`,
        name: newPlaylist.name,
        platform: 'spotify',
        trackCount: 0,
        coverUrl: null,
        syncedAt: null,
        updatedAt: new Date().toISOString(),
        platformId: null,
        isPublic: Boolean(newPlaylist.isPublic),
        description: newPlaylist.description ?? null,
      }

      if (previousPlaylists) {
        qc.setQueryData<PlaylistRow[]>(['playlists'], [optimisticPlaylist, ...previousPlaylists])
      }

      return { previousPlaylists }
    },
    onError: (_err, _newPlaylist, context) => {
      if (context?.previousPlaylists) {
        qc.setQueryData(['playlists'], context.previousPlaylists)
      }
    },
    onSettled: () => {
      void qc.invalidateQueries({ queryKey: ['playlists'] })
    },
  })
}

/**
 * Çalma listesi silme mutation'ı — iyimser (optimistic) çıkarma.
 */
export function useDeletePlaylist() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: async (playlistId: string): Promise<void> => {
      const userId = await currentUserId()
      if (!userId) throw new Error('Not authenticated')

      const { error } = await supabase
        .from('playlists')
        .delete()
        .eq('id', playlistId)
        .eq('user_id', userId)

      if (error) throw error
    },
    onMutate: async (playlistId) => {
      await qc.cancelQueries({ queryKey: ['playlists'] })
      const previousPlaylists = qc.getQueryData<PlaylistRow[]>(['playlists'])

      if (previousPlaylists) {
        qc.setQueryData<PlaylistRow[]>(
          ['playlists'],
          previousPlaylists.filter((p) => p.id !== playlistId),
        )
      }

      return { previousPlaylists }
    },
    onError: (_err, _playlistId, context) => {
      if (context?.previousPlaylists) {
        qc.setQueryData(['playlists'], context.previousPlaylists)
      }
    },
    onSettled: () => {
      void qc.invalidateQueries({ queryKey: ['playlists'] })
    },
  })
}


// ── Çalma listesi şarkıları ──

export interface PlaylistTrackRow {
  key: string
  /**
   * Gerçek şarkı kimliği — detay ekranına gitmek için (FAZ 3, B2).
   *
   * ⚠ `key`'den AYRI: `key` katalogda karşılığı olmayan satırlarda
   *   `row-{i}` fallback'i taşır. Ona güvenip `TrackDetail`'e göndermek
   *   var olmayan bir şarkıyı açmaya çalışırdı — bu yüzden ayrı alan.
   */
  trackId: string | null
  title: string
  artist: string | null
  imageUrl: string | null
  durationMs: number | null
  position: number
}

/**
 * Bir listenin şarkıları. `playlist_tracks_page` RPC'si listeyi sırasıyla
 * döner — mobil aynı RPC'yi kullanır ki web'le sıra ve içerik birebir aynı olsun.
 *
 * ⚠ Sözleşme canlıdan ÖLÇÜLDÜ (2026-08-04, migration 0211 — 201 şarkılık
 * listede 201 satır, sıralı):
 * `TABLE(track_id uuid, title text, artist_name text, image_url text,
 *        duration_ms integer, track_pos integer)`
 *
 * Sıra kolonu `position` DEĞİL **`track_pos`**. Tahminle `position` yazılsaydı
 * her satır `i+1`'e düşer, liste sırası sessizce bozulurdu (hata vermeden).
 * Playlist bir DİZİdir, küme değil — sıra ürünün kendisi.
 *
 * `album` kolonu RPC'de YOK; bu yüzden arayüzde de yok (uydurulmuş boş alan
 * taşımıyoruz).
 */
export function usePlaylistTracks(playlistId: string | null) {
  return useQuery({
    queryKey: ['playlist-tracks', playlistId],
    enabled: Boolean(playlistId),
    queryFn: async (): Promise<PlaylistTrackRow[]> => {
      const userId = await currentUserId()
      if (!userId || !playlistId) return []

      const { data, error } = await supabase.rpc('playlist_tracks_page', {
        p_user_id: userId,
        p_playlist_id: playlistId,
      })
      if (error) throw error

      type Row = {
        track_id: string | null
        title: string | null
        artist_name: string | null
        image_url: string | null
        duration_ms: number | null
        track_pos: number | null
      }

      const rows = ((data ?? []) as Row[]).map((r, i) => ({
        key: r.track_id ?? `row-${i}`,
        trackId: r.track_id ?? null,
        title: r.title ?? 'Unknown song',
        artist: r.artist_name,
        imageUrl: r.image_url,
        durationMs: Number.isFinite(Number(r.duration_ms)) ? Number(r.duration_ms) : null,
        position: Number.isFinite(Number(r.track_pos)) ? Number(r.track_pos) : i + 1,
      }))

      // RPC sıralı döner; yine de sırayı açıkça garantiye alıyoruz.
      return rows.sort((a, b) => a.position - b.position)
    },
    staleTime: cacheFor('library').staleTime,
    gcTime: cacheFor('library').gcTime,
  })
}

// ── Platform bağlantıları (Veri ekranı) ──

export interface PlatformConnection {
  platform: string
  displayName: string
  connected: boolean
  lastSyncedAt: string | null
}

/**
 * Bağlı platformlar. Web `/data` ile aynı mantık: 2026-07-28 planı gereği
 * Rosso saf Spotify — liste tek elemanlı ama yapı çoklu platformu taşıyor.
 *
 * 🔒 `access_token` / `refresh_token` / `music_user_token` SEÇİLMEZ.
 */
export function usePlatformConnections() {
  return useQuery({
    queryKey: ['platform-connections'],
    queryFn: async (): Promise<PlatformConnection[]> => {
      const userId = await currentUserId()
      if (!userId) return []

      const { data, error } = await supabase
        .from('platform_connections')
        .select('platform, is_active, last_synced_at')
        .eq('user_id', userId)

      if (error) throw error

      type Row = { platform: string | null; is_active: boolean | null; last_synced_at: string | null }
      const rows = (data ?? []) as Row[]
      const spotify = rows.find((r) => r.platform === 'spotify')

      // ⚠ `platform_connections.last_synced_at` canlıda NULL (ölçüldü
      // 2026-08-05) — senkron akışı bu alanı güncellemiyor. Buna körü körüne
      // güvenince Veri ekranı "Bağlı — ilk eşitleme bekleniyor" diyordu, oysa
      // AYNI ekranda 8.319 şarkı ve 112 liste sayılıyordu. Kullanıcı açısından
      // apaçık bir çelişki.
      //
      // Gerçek senkron zamanı playlist'lerde duruyor (ölçüldü: bugün 00:01).
      // Alan dolduğunda bu yedek kendiliğinden devre dışı kalır.
      let lastSyncedAt = spotify?.last_synced_at ?? null
      if (!lastSyncedAt) {
        const { data: p } = await supabase
          .from('playlists')
          .select('synced_at')
          .eq('user_id', userId)
          .not('synced_at', 'is', null)
          .order('synced_at', { ascending: false })
          .limit(1)
        lastSyncedAt = (p?.[0] as { synced_at: string } | undefined)?.synced_at ?? null
      }

      return [
        {
          platform: 'spotify',
          displayName: 'Spotify',
          connected: Boolean(spotify?.is_active),
          lastSyncedAt,
        },
      ]
    },
    staleTime: cacheFor('live').staleTime,
    gcTime: cacheFor('live').gcTime,
  })
}

// ── Otomasyon kuralları ──

export interface AutoPlaylistRule {
  id: string
  ruleType: 'top_month' | 'top_year'
  trackCount: number
  enabled: boolean
  lastRunAt: string | null
  targetPlatforms: string[]
}

export interface AutomationsData {
  monthly: AutoPlaylistRule | null
  yearly: AutoPlaylistRule | null
}

/**
 * Otomasyonlar ekranı verisi — web `/settings/automations` ile aynı kaynak:
 * `auto_playlist_rules` (aylık/yıllık).
 *
 * ⚠ Denetim dersi (web, 2026-07-21): eski kod yalnız `top_month` çekiyordu,
 * yıllık motor UI'da hiç görünmüyordu. Mobil ikisini de çeker.
 *
 * 🗑 `sync_rules` (liste eşitleme) 2026-08-26'da kaldırıldı — Rosso saf
 * Spotify olduğundan beri işlevsizdi (worker `nightly_sync.py` aynı Spotify
 * playlistini hem kaynak hem hedef olarak okuyordu, fark her zaman boş
 * çıkıyordu). Detay: `worker/RAILWAY.md` §6.
 */
export function useAutomations() {
  return useQuery({
    queryKey: ['automations'],
    queryFn: async (): Promise<AutomationsData> => {
      const userId = await currentUserId()
      if (!userId) return { monthly: null, yearly: null }

      const rulesRes = await supabase
        .from('auto_playlist_rules')
        .select('id, rule_type, track_count, enabled, last_run_at, target_platforms')
        .eq('user_id', userId)
        .in('rule_type', ['top_month', 'top_year'])

      if (rulesRes.error) throw rulesRes.error

      type RuleRow = {
        id: string
        rule_type: string
        track_count: number | null
        enabled: boolean | null
        last_run_at: string | null
        target_platforms: string[] | null
      }

      const toRule = (r: RuleRow | undefined): AutoPlaylistRule | null =>
        r
          ? {
              id: r.id,
              ruleType: r.rule_type === 'top_year' ? 'top_year' : 'top_month',
              trackCount: Number(r.track_count ?? 50),
              enabled: Boolean(r.enabled),
              lastRunAt: r.last_run_at,
              targetPlatforms: r.target_platforms ?? [],
            }
          : null

      const rules = (rulesRes.data ?? []) as RuleRow[]

      return {
        monthly: toRule(rules.find((r) => r.rule_type === 'top_month')),
        yearly: toRule(rules.find((r) => r.rule_type === 'top_year')),
      }
    },
    staleTime: cacheFor('library').staleTime,
    gcTime: cacheFor('library').gcTime,
  })
}

// ── Hesap özeti (Ayarlar ekranı) ──

export interface AccountSummary {
  email: string | null
  username: string | null
  displayName: string | null
  createdAt: string | null
}

/**
 * Ayarlar ekranı üst kartı. E-posta auth oturumundan gelir (ekstra sorgu yok);
 * kullanıcı adı/görünen ad `social_profiles`'tan.
 */
export function useAccountSummary() {
  return useQuery({
    queryKey: ['account-summary'],
    queryFn: async (): Promise<AccountSummary | null> => {
      const { data: userRes } = await supabase.auth.getUser()
      const user = userRes.user
      if (!user) return null

      const { data, error } = await supabase
        .from('social_profiles')
        .select('username, display_name')
        .eq('user_id', user.id)
        .maybeSingle()

      if (error) throw error

      const profile = data as { username: string | null; display_name: string | null } | null
      return {
        email: user.email ?? null,
        username: profile?.username ?? null,
        displayName: profile?.display_name ?? null,
        createdAt: user.created_at ?? null,
      }
    },
    staleTime: cacheFor('library').staleTime,
    gcTime: cacheFor('library').gcTime,
  })
}
