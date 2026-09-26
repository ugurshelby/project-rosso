'use client'

import { useMemo, useState, useTransition } from 'react'
import { useRouter } from 'next/navigation'
import { Loader2, Sparkles, Image as ImageIcon } from 'lucide-react'
import { Toggle } from '@/components/ui/toggle'
import { useToast } from '@/components/ui/toast'
import { SecimPaneli } from './secim-paneli'
import { ZamanPaneli } from './zaman-paneli'
import { PlaylistActionOverlay, type PlaylistActionState } from './playlist-action-overlay'
import { compressCoverImage } from '@/lib/playlists/client-image-compress'
import type { CreateOption } from '@/lib/playlists/create-options'
import styles from './playlist-olusturucu.module.css'

/**
 * `/playlists/create` — parametreli playlist üretimi (P4.2).
 *
 * Efendim'in tarifi = KABUL KRİTERİ (2026-08-14):
 *   tür · sanatçı · zaman aralığı → **tıklanınca panel açılır**
 *   şarkı sayısı                  → **elle girilir**
 *   çalma sayısı / süre           → **toggle**
 *   ad · açıklama · kapak görseli → panelden girilebilmeli
 *
 * Eski form yalnız "dönem + sayı + platform" soruyordu; kullanıcı kendi
 * verisinden seçerek liste kuramıyordu (kullanıcı testi Ş-33 bağlamı).
 */
export function PlaylistOlusturucu({
  turler,
  sanatcilar,
  spotifyBagli,
}: {
  turler: CreateOption[]
  sanatcilar: CreateOption[]
  spotifyBagli: boolean
}) {
  const router = useRouter()
  const { toast } = useToast()
  const [pending, startTransition] = useTransition()

  const bugun = useMemo(() => new Date().toISOString().slice(0, 10), [])
  const birYilOnce = useMemo(() => {
    const d = new Date()
    d.setFullYear(d.getFullYear() - 1)
    return d.toISOString().slice(0, 10)
  }, [])

  const [from, setFrom] = useState(birYilOnce)
  const [to, setTo] = useState(bugun)
  const [secilenTurler, setSecilenTurler] = useState<string[]>([])
  const [secilenSanatcilar, setSecilenSanatcilar] = useState<string[]>([])
  const [sayi, setSayi] = useState(50)
  /** Toggle AÇIK = süreye göre. Kapalı (varsayılan) = çalma sayısı. */
  const [sureyeGore, setSureyeGore] = useState(false)
  const [ad, setAd] = useState('')
  const [aciklama, setAciklama] = useState('')
  const [kapak, setKapak] = useState<string | null>(null)
  const [kapakAdi, setKapakAdi] = useState<string | null>(null)
  const [kapakIsleniyor, setKapakIsleniyor] = useState(false)
  const [sonuc, setSonuc] = useState<PlaylistActionState>(null)

  const gecerli = from <= to && sayi >= 1 && sayi <= 500 && spotifyBagli

  async function kapakSec(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0]
    if (!file) return
    setKapakIsleniyor(true)
    try {
      // Reddetmek yerine otomatik küçült — Spotify'ın 256 KB sınırı
      // yükseltilemez (üçüncü taraf kısıtı), o yüzden dosyayı sınıra
      // sığacak şekilde biz sıkıştırıyoruz (bkz. client-image-compress.ts).
      const compressed = await compressCoverImage(file)
      setKapak(compressed)
      setKapakAdi(file.name)
    } catch {
      toast('error', 'That image couldn’t be processed. Try another one.')
    } finally {
      setKapakIsleniyor(false)
      e.target.value = ''
    }
  }

  function olustur() {
    if (!gecerli) return
    startTransition(async () => {
      const res = await fetch('/api/playlists/generate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          from,
          to,
          count: sayi,
          platforms: ['spotify'],
          name: ad.trim() || undefined,
          description: aciklama.trim() || undefined,
          genres: secilenTurler.length ? secilenTurler : undefined,
          artists: secilenSanatcilar.length ? secilenSanatcilar : undefined,
          sortBy: sureyeGore ? 'duration' : 'plays',
          coverImage: kapak ?? undefined,
        }),
      })
      const data = await res.json().catch(() => null)

      const outcome = data?.result?.outcomes?.[0]
      const basarili = res.ok && outcome && outcome.status !== 'failed'

      if (!basarili) {
        setSonuc('error')
        toast('error', data?.error ?? 'Playlist couldn’t be created.')
        setTimeout(() => setSonuc(null), 1600)
        return
      }

      setSonuc('success')
      // Kısa bir onay anından sonra doğrudan yeni playlist'in detay sayfasına
      // git (Efendim: "playlists sayfasından direkt o playlistin detay
      // sayfasına yönlendirmeli bizi ki görelim"). DB senkronu başarısız
      // olduysa (nadiren) playlist listesine düş — hâlâ makul bir sonuç.
      setTimeout(() => {
        router.push(outcome.playlistDbId ? `/playlists/${outcome.playlistDbId}` : '/playlists')
        router.refresh()
      }, 900)
    })
  }

  return (
    <div className={styles.wrap}>
      {/* ── Kimlik: Spotify "Create playlist" gibi solda büyük kapak + ad + açıklama ── */}
      <section className={styles.identity} aria-label="The list’s identity">
        <label className={styles.coverPicker}>
          {kapak ? (
            /* Kullanıcının kendi dosyası, data: URI — next/image gereksiz. */
            // eslint-disable-next-line @next/next/no-img-element
            <img src={kapak} alt="" className={styles.coverPreview} />
          ) : (
            <span className={styles.coverPlaceholder} aria-hidden>
              <ImageIcon size={56} strokeWidth={1.25} />
            </span>
          )}
          <span className={styles.coverOverlay}>
            <ImageIcon size={32} strokeWidth={1.5} aria-hidden />
            <span>{kapakIsleniyor ? 'Processing…' : kapak ? 'Change photo' : 'Choose photo'}</span>
          </span>
          <input name="playlistCover"
            type="file"
            accept="image/jpeg,image/png"
            onChange={kapakSec}
            disabled={kapakIsleniyor}
            className={styles.coverInput}
          />
        </label>
        <p className={styles.coverHint}>
          {kapakAdi ?? 'No cover? We’ll build one from your top 4 tracks, like Spotify does.'}
        </p>

        <label htmlFor="pl-ad" className={styles.srOnly}>Name</label>
        <input
          id="pl-ad"
          type="text"
          value={ad}
          onChange={(e) => setAd(e.target.value)}
          maxLength={120}
          placeholder="My playlist"
          className={styles.titleInput}
        />
        <p className={styles.nameHint}>Leave blank to derive the name from the period.</p>

        <label htmlFor="pl-aciklama" className={styles.srOnly}>Description</label>
        <textarea
          id="pl-aciklama"
          value={aciklama}
          onChange={(e) => setAciklama(e.target.value)}
          maxLength={300}
          rows={3}
          placeholder="Add an optional description"
          className={styles.textArea}
        />
      </section>

      <div className={styles.filterCol}>
        {/* ── Neyi seçelim ── */}
        <section className={styles.group}>
          <h2 className={styles.groupTitle}>What to pick from</h2>
          <p className={styles.groupHint}>
            Empty filters don’t apply — they mean “all”.
          </p>

          <ZamanPaneli from={from} to={to} onChange={(f, t) => { setFrom(f); setTo(t) }} />

          <SecimPaneli
            label="Genre"
            options={turler}
            selected={secilenTurler}
            onChange={setSecilenTurler}
            searchPlaceholder="Search genres…"
          />

          <SecimPaneli
            label="Artist"
            options={sanatcilar}
            selected={secilenSanatcilar}
            onChange={setSecilenSanatcilar}
            searchPlaceholder="Search artists…"
          />
        </section>

        {/* ── Nasıl sıralansın ── */}
        <section className={styles.group}>
          <h2 className={styles.groupTitle}>How to pick</h2>

          <div className={styles.row}>
            <label htmlFor="sarki-sayisi" className={styles.rowLabel}>
              Track count
            </label>
            <input
              id="sarki-sayisi"
              type="number"
              inputMode="numeric"
              min={1}
              max={500}
              value={sayi}
              onChange={(e) => setSayi(Math.max(1, Math.min(500, Number(e.target.value) || 1)))}
              className={styles.numberInput}
            />
          </div>

          <div className={styles.row}>
            <span className={styles.rowLabel}>
              Sort by duration
              <span className={styles.rowHint}>
                {sureyeGore
                  ? 'The tracks you spent the most time with'
                  : 'Off: the tracks you played most'}
              </span>
            </span>
            <Toggle
              label="Sort by duration"
              checked={sureyeGore}
              onChange={(e) => setSureyeGore(e.target.checked)}
            />
          </div>
        </section>

        {/* ── Üret ── */}
        <div className={styles.footer}>
          {!spotifyBagli && (
            <p className={styles.warn}>
              Connect Spotify first to create a list.
            </p>
          )}
          <button
            type="button"
            className={styles.submit}
            onClick={olustur}
            disabled={!gecerli || pending || kapakIsleniyor}
          >
            {pending ? (
              <><Loader2 size={16} className={styles.spin} aria-hidden /> Creating…</>
            ) : (
              <><Sparkles size={16} strokeWidth={1.75} aria-hidden /> Create playlist</>
            )}
          </button>
        </div>

      </div>

      <PlaylistActionOverlay
        state={sonuc}
        successLabel="Playlist created"
        errorLabel="Couldn’t create playlist"
      />
    </div>
  )
}
