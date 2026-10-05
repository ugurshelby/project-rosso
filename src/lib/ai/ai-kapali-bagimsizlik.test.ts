import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest'
import { z } from 'zod'

/**
 * 17 Aralık 2026 sonrası: AI tamamen kapalıyken sistem AI'dan bağımsız çalışır.
 *
 * Kapanış tarihi env ile GEÇMİŞE çekilir; kimlik bilgileri geçerli görünür (Vercel'de anahtar
 * duruyor senaryosu). Beklenen: hiçbir AI yolu ağa/DB'ye çıkmaz, hepsi sessizce `disabled`/`null`
 * döner ve çağıranlar deterministik yedeğe düşer.
 */

const createServiceClient = vi.fn()
vi.mock('@/lib/supabase/server', () => ({ createServiceClient }))
vi.mock('@/lib/observability/logger', () => ({ systemLog: vi.fn(async () => undefined) }))

const SAHTE_SERVIS_HESABI = JSON.stringify({
  type: 'service_account',
  project_id: 'sahte-proje',
  private_key_id: 'sahte',
  private_key: '-----BEGIN PRIVATE KEY-----\nsahte\n-----END PRIVATE KEY-----\n',
  client_email: 'sahte@sahte-proje.iam.gserviceaccount.com',
  client_id: '1',
})

describe('AI kapalı (tarih geçti, anahtar duruyor) — sistem AI’dan bağımsız', () => {
  beforeEach(() => {
    createServiceClient.mockReset()
    vi.stubEnv('AI_KAPANIS_TARIHI', '2020-01-01')
    vi.stubEnv('GCP_PROJECT_ID', 'sahte-proje')
    vi.stubEnv('GCP_SERVICE_ACCOUNT_JSON', SAHTE_SERVIS_HESABI)
  })
  afterEach(() => {
    vi.unstubAllEnvs()
  })

  it('Vertex yapılandırması null, aiKullanilabilir false', async () => {
    const { vertexYapilandirmasi, aiKullanilabilir } = await import('./vertex-core')
    expect(vertexYapilandirmasi()).toBeNull()
    expect(aiKullanilabilir()).toBe(false)
  })

  it('callVertexJson ağa ve veritabanına hiç çıkmadan null döner', async () => {
    const { callVertexJson } = await import('./vertex-core')
    const sonuc = await callVertexJson({
      model: 'gemini-2.5-flash',
      prompt: 'merhaba',
      schema: z.object({ a: z.string() }),
      feature: 'test',
    } as never)
    expect(sonuc).toBeNull()
    expect(createServiceClient).not.toHaveBeenCalled()
  })

  it('editoryal tur, katalog zenginleştirme ve kullanıcı zekâsı "disabled" döner, DB’ye dokunmaz', async () => {
    const { runEditorial } = await import('./editorial')
    const { runCatalogEnrichment } = await import('./catalog-enrichment')
    const { runUserIntelligence } = await import('./user-intelligence')

    expect((await runEditorial(['u1'])).outcome).toBe('disabled')
    expect((await runCatalogEnrichment()).outcome).toBe('disabled')
    expect((await runUserIntelligence(['u1'])).outcome).toBe('disabled')
    expect(createServiceClient).not.toHaveBeenCalled()
  })

  it('mood küratörlüğü AI kapalıyken null döner (çağıran deterministik seçime düşer)', async () => {
    const { curateMoodPlaylistWithAi } = await import('./gemini-client')
    const sonuc = await curateMoodPlaylistWithAi({
      mood: 'sakin',
      candidates: [],
      hardRules: {},
    } as never)
    expect(sonuc).toBeNull()
    expect(createServiceClient).not.toHaveBeenCalled()
  })
})
