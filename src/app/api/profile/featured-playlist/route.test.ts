// @vitest-environment node
import { describe, it, expect, vi, beforeEach } from 'vitest'
import type { NextRequest } from 'next/server'
import type { User } from '@supabase/supabase-js'

vi.mock('@/lib/auth', () => ({
  apiAuth: vi.fn(),
}))
vi.mock('@/lib/supabase/server', () => ({
  createClient: vi.fn(),
}))

import { POST, DELETE } from './route'
import { apiAuth } from '@/lib/auth'
import { createClient } from '@/lib/supabase/server'

/**
 * FAZ SBA-1 (2026-07-21) — sabitlenen playlist'in AYNASI.
 *
 * Arıza: seçim yalnız auth `user_metadata`'ya yazılıyordu; public profil
 * `social_profiles_public` view'ından tablo sütununu okuyor. Sonuç: kullanıcı
 * playlist'i sabitliyor, KENDİSİ görüyor, ziyaretçi boş görüyor. Hata
 * vermediği için aylarca sessiz kaldı.
 *
 * Bu testler aynanın iki yönünü de kilitler — sabitleme VE kaldırma.
 */

type SocialUpdate = { featured_playlist_id: string | null; userId: string }

/** Supabase zincirini taklit eder: playlist sahiplik sorgusu + iki yazım yolu. */
function mockSupabase(opts: { playlistFound: boolean }) {
  const socialUpdates: SocialUpdate[] = []
  const metadataUpdates: Array<string | null> = []

  const client = {
    auth: {
      updateUser: vi.fn(async (arg: { data: { featured_playlist_id: string | null } }) => {
        metadataUpdates.push(arg.data.featured_playlist_id)
        return { error: null }
      }),
    },
    from: vi.fn((table: string) => {
      if (table === 'playlists') {
        return {
          select: () => ({
            eq: () => ({
              eq: () => ({
                maybeSingle: async () => ({
                  data: opts.playlistFound ? { id: 'pl1' } : null,
                }),
              }),
            }),
          }),
        }
      }
      // social_profiles
      return {
        update: (payload: { featured_playlist_id: string | null }) => ({
          eq: async (_col: string, userId: string) => {
            socialUpdates.push({ ...payload, userId })
            return { error: null }
          },
        }),
      }
    }),
  }

  vi.mocked(createClient).mockResolvedValue(client as unknown as Awaited<ReturnType<typeof createClient>>)
  return { socialUpdates, metadataUpdates }
}

function makeRequest(body: unknown): NextRequest {
  return new Request('http://localhost/api/profile/featured-playlist', {
    method: 'POST',
    body: JSON.stringify(body),
  }) as unknown as NextRequest
}

describe('featured-playlist — ayna', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    vi.mocked(apiAuth).mockResolvedValue({ ok: true, user: { id: 'u1' } as User })
  })

  it('sabitleme HEM metadata HEM social_profiles aynasına yazar', async () => {
    const { socialUpdates, metadataUpdates } = mockSupabase({ playlistFound: true })

    const res = await POST(makeRequest({ playlistId: 'pl1' }))

    expect(res.status).toBe(200)
    expect(metadataUpdates).toEqual(['pl1'])
    // Asıl kilit: ziyaretçi görünümü de yazılmalı.
    expect(socialUpdates).toEqual([{ featured_playlist_id: 'pl1', userId: 'u1' }])
  })

  it('kaldırma İKİ yeri birden temizler', async () => {
    const { socialUpdates, metadataUpdates } = mockSupabase({ playlistFound: true })

    const res = await DELETE()

    expect(res.status).toBe(200)
    expect(metadataUpdates).toEqual([null])
    // Ayna temizlenmezse kullanıcı "kaldırdım" der ama ziyaretçi eskisini görür.
    expect(socialUpdates).toEqual([{ featured_playlist_id: null, userId: 'u1' }])
  })

  it('başkasının playlist‘i aynaya YAZILMAZ (404, sahiplik reddi)', async () => {
    const { socialUpdates, metadataUpdates } = mockSupabase({ playlistFound: false })

    const res = await POST(makeRequest({ playlistId: 'baskasinin' }))

    expect(res.status).toBe(404)
    expect(metadataUpdates).toEqual([])
    expect(socialUpdates).toEqual([])
  })

  it('playlistId yoksa 400 — hiçbir yere yazılmaz', async () => {
    const { socialUpdates, metadataUpdates } = mockSupabase({ playlistFound: true })

    const res = await POST(makeRequest({}))

    expect(res.status).toBe(400)
    expect(metadataUpdates).toEqual([])
    expect(socialUpdates).toEqual([])
  })
})
