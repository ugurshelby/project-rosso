import { describe, it, expect, vi, beforeEach } from 'vitest'
import { render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MigratePanel, type MigratablePlaylist } from './migrate-panel'

/**
 * Taşıma paneli (FAZ UI-3, Parça 3-4).
 *
 * En kritik test: API'ye gönderilen alan adı `autoSync` OLMALI.
 * Eski istemci `syncEnabled` + `conflictPolicy` gönderiyordu; API Zod ile
 * `autoSync` bekliyor ve bilinmeyen alanları YOK SAYIYOR → kullanıcı "otomatik
 * senkron"u açsa bile hiçbir şey olmuyordu (sessiz başarısızlık, B19 deseni).
 */

// jsdom'da <dialog>.showModal() yok — Modal bileşeni bunu çağırıyor.
beforeEach(() => {
  HTMLDialogElement.prototype.showModal = vi.fn(function (this: HTMLDialogElement) {
    this.open = true
  })
  HTMLDialogElement.prototype.close = vi.fn(function (this: HTMLDialogElement) {
    this.open = false
  })
  vi.stubGlobal(
    'fetch',
    vi.fn(async () =>
      new Response(JSON.stringify({ matched: 40, total: 45, status: 'partial' }), { status: 201 }),
    ),
  )
})

const pl = (over: Partial<MigratablePlaylist> = {}): MigratablePlaylist => ({
  id: 'p1',
  name: 'Nowadays',
  platform: 'spotify',
  track_count: 45,
  ...over,
})

async function runToMigration(user: ReturnType<typeof userEvent.setup>) {
  await user.click(screen.getByRole('button', { name: /YouTube Music/i }))
  await user.click(screen.getByRole('button', { name: 'Devam' }))
  await user.click(screen.getByRole('button', { name: 'Taşı' }))
}

describe('MigratePanel', () => {
  it('API’ye `autoSync` gönderir (eski `syncEnabled` sessizce yok sayılıyordu)', async () => {
    const user = userEvent.setup()
    render(
      <MigratePanel
        open
        onClose={() => {}}
        playlists={[pl()]}
        connectedPlatforms={['spotify', 'yt_music']}
      />,
    )

    // Otomatik senkronu AÇ
    await user.click(screen.getByRole('checkbox'))
    await runToMigration(user)

    await waitFor(() => expect(fetch).toHaveBeenCalled())
    const [, init] = vi.mocked(fetch).mock.calls[0]!
    const body = JSON.parse((init as RequestInit).body as string)

    expect(body.autoSync).toBe(true)
    // Eski (yok sayılan) alan adları GÖNDERİLMEMELİ
    expect(body).not.toHaveProperty('syncEnabled')
    expect(body).not.toHaveProperty('conflictPolicy')
  })

  it('kaynakla aynı platform hedef olarak SUNULMAZ', () => {
    render(
      <MigratePanel
        open
        onClose={() => {}}
        playlists={[pl({ platform: 'spotify' })]}
        connectedPlatforms={['spotify', 'yt_music']}
      />,
    )
    expect(screen.queryByRole('button', { name: /^Spotify$/i })).not.toBeInTheDocument()
    expect(screen.getByRole('button', { name: /YouTube Music/i })).toBeInTheDocument()
  })

  it('taşınacak başka platform yoksa dürüstçe söyler (boş seçim sunmaz)', () => {
    render(
      <MigratePanel
        open
        onClose={() => {}}
        playlists={[pl({ platform: 'spotify' })]}
        connectedPlatforms={['spotify']}
      />,
    )
    expect(screen.getByText(/başka bir platform bağlamalısın/i)).toBeInTheDocument()
    expect(screen.queryByRole('button', { name: 'Devam' })).not.toBeInTheDocument()
  })

  it('çoklu playlist: her biri için AYRI istek atar', async () => {
    const user = userEvent.setup()
    render(
      <MigratePanel
        open
        onClose={() => {}}
        playlists={[pl(), pl({ id: 'p2', name: 'SummerHits', track_count: 30 })]}
        connectedPlatforms={['spotify', 'yt_music']}
      />,
    )

    await runToMigration(user)

    await waitFor(() => expect(fetch).toHaveBeenCalledTimes(2))
    const names = vi
      .mocked(fetch)
      .mock.calls.map((c) => JSON.parse((c[1] as RequestInit).body as string).playlistName)
    expect(names).toEqual(['Nowadays', 'SummerHits'])
  })

  it('sonuç ekranı eşleşmeyi DÜRÜSTÇE gösterir (40/45 → kısmi)', async () => {
    const user = userEvent.setup()
    render(
      <MigratePanel
        open
        onClose={() => {}}
        playlists={[pl()]}
        connectedPlatforms={['spotify', 'yt_music']}
      />,
    )

    await runToMigration(user)

    await waitFor(() => expect(screen.getByText('40/45 şarkı')).toBeInTheDocument())
  })

  it('istek patlarsa hatayı GİZLEMEZ', async () => {
    vi.stubGlobal('fetch', vi.fn(async () => { throw new Error('offline') }))
    const user = userEvent.setup()
    render(
      <MigratePanel
        open
        onClose={() => {}}
        playlists={[pl()]}
        connectedPlatforms={['spotify', 'yt_music']}
      />,
    )

    await runToMigration(user)

    await waitFor(() => expect(screen.getByText('Bağlantı hatası')).toBeInTheDocument())
  })

  /**
   * BUG'DI (Efendim bildirdi 2026-07-11, ekran görüntüsü): sunucu hata dönünce
   * sonuç paneli BOMBOŞ açılıyordu. Sebep: hata dalında `continue` vardı ve
   * döngü sonundaki `setOutcomes`'u ATLIYORDU. Tüm playlist'ler hata verince
   * (ör. token ölü) hiçbir satır yazılmıyordu.
   *
   * İronik: hatayı dürüstçe göstermek için yazılan kod, hatayı gizliyordu.
   */
  it('TÜM playlist’ler hata verse bile sonuç satırları GÖRÜNÜR (boş panel bug’ı)', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn(async () =>
        new Response(JSON.stringify({ error: 'Spotify create playlist error: 401' }), {
          status: 500,
        }),
      ),
    )
    const user = userEvent.setup()
    render(
      <MigratePanel
        open
        onClose={() => {}}
        playlists={[pl(), pl({ id: 'p2', name: 'SummerHits', track_count: 30 })]}
        connectedPlatforms={['spotify', 'yt_music']}
      />,
    )

    await runToMigration(user)

    await waitFor(() => expect(screen.getByText('Taşıma sonucu')).toBeInTheDocument())

    // İkisi de BAŞARISIZ — ama ikisi de LİSTEDE görünmeli, sebebiyle birlikte.
    expect(screen.getByText('Nowadays')).toBeInTheDocument()
    expect(screen.getByText('SummerHits')).toBeInTheDocument()
    expect(screen.getAllByText(/401/).length).toBe(2)
  })
})
