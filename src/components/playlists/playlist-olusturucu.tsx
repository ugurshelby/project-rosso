'use client'

import { useMemo, useState, useTransition } from 'react'
import { useRouter } from 'next/navigation'
import { Loader2, Sparkles, Image as ImageIcon } from 'lucide-react'
import { Toggle } from '@/components/ui/toggle'
import { useToast } from '@/components/ui/toast'
import { SecimPaneli } from './secim-paneli'
import { ZamanPaneli } from './zaman-paneli'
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

  const gecerli = from <= to && sayi >= 1 && sayi <= 500 && spotifyBagli

  function kapakSec(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0]
    if (!file) return
    // Spotify kapak sınırı 256KB (base64 sonrası); büyük dosyayı baştan reddet.
    if (file.size > 256 * 1024) {
      toast('error', 'Kapak görseli en fazla 256 KB olabilir.')
      e.target.value = ''
      return
    }
    const reader = new FileReader()
    reader.onload = () => {
      setKapak(typeof reader.result === 'string' ? reader.result : null)
      setKapakAdi(file.name)
    }
    reader.readAsDataURL(file)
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

      if (!res.ok) {
        toast('error', data?.error ?? 'Playlist oluşturulamadı.')
        return
      }
      const okCount =
        (data?.result?.outcomes ?? []).filter(
          (o: { status: string }) => o.status !== 'failed',
        ).length
      if (okCount === 0) {
        toast('error', 'Playlist hiçbir platformda oluşturulamadı.')
        return
      }
      toast('success', `“${data.result.name}” oluşturuldu.`)
      router.push('/playlists')
      router.refresh()
    })
  }

  return (
    <div className={styles.wrap}>
      {/* ── Neyi seçelim ── */}
      <section className={styles.group}>
        <h2 className={styles.groupTitle}>Neyden seçelim</h2>
        <p className={styles.groupHint}>
          Boş bıraktıkların süzgeç uygulamaz — “Hepsi” demektir.
        </p>

        <ZamanPaneli from={from} to={to} onChange={(f, t) => { setFrom(f); setTo(t) }} />

        <SecimPaneli
          label="Tür"
          options={turler}
          selected={secilenTurler}
          onChange={setSecilenTurler}
          searchPlaceholder="Tür ara…"
        />

        <SecimPaneli
          label="Sanatçı"
          options={sanatcilar}
          selected={secilenSanatcilar}
          onChange={setSecilenSanatcilar}
          searchPlaceholder="Sanatçı ara…"
        />
      </section>

      {/* ── Nasıl sıralansın ── */}
      <section className={styles.group}>
        <h2 className={styles.groupTitle}>Nasıl seçelim</h2>

        <div className={styles.row}>
          <label htmlFor="sarki-sayisi" className={styles.rowLabel}>
            Şarkı sayısı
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
            Süreye göre sırala
            <span className={styles.rowHint}>
              {sureyeGore
                ? 'En çok vakit ayırdığın şarkılar'
                : 'Kapalı: en çok çaldığın şarkılar'}
            </span>
          </span>
          <Toggle
            label="Süreye göre sırala"
            checked={sureyeGore}
            onChange={(e) => setSureyeGore(e.target.checked)}
          />
        </div>
      </section>

      {/* ── Kimliği ── */}
      <section className={styles.group}>
        <h2 className={styles.groupTitle}>Listenin kimliği</h2>

        <div className={styles.field}>
          <label htmlFor="pl-ad" className={styles.fieldLabel}>Ad</label>
          <input
            id="pl-ad"
            type="text"
            value={ad}
            onChange={(e) => setAd(e.target.value)}
            maxLength={120}
            placeholder="Boş bırakırsan dönemden türetilir"
            className={styles.textInput}
          />
        </div>

        <div className={styles.field}>
          <label htmlFor="pl-aciklama" className={styles.fieldLabel}>Açıklama</label>
          <textarea
            id="pl-aciklama"
            value={aciklama}
            onChange={(e) => setAciklama(e.target.value)}
            maxLength={300}
            rows={2}
            placeholder="İsteğe bağlı"
            className={styles.textArea}
          />
        </div>

        <div className={styles.field}>
          <span className={styles.fieldLabel}>Kapak görseli</span>
          <label className={styles.coverPicker}>
            {kapak ? (
              /* Kullanıcının kendi dosyası, data: URI — next/image gereksiz. */
              // eslint-disable-next-line @next/next/no-img-element
              <img src={kapak} alt="" className={styles.coverPreview} />
            ) : (
              <span className={styles.coverPlaceholder} aria-hidden>
                <ImageIcon size={18} strokeWidth={1.5} />
              </span>
            )}
            <span className={styles.coverText}>
              {kapakAdi ?? 'Görsel seç (en fazla 256 KB)'}
            </span>
            <input
              type="file"
              accept="image/jpeg,image/png"
              onChange={kapakSec}
              className={styles.coverInput}
            />
          </label>
        </div>
      </section>

      {/* ── Üret ── */}
      <div className={styles.footer}>
        {!spotifyBagli && (
          <p className={styles.warn}>
            Liste oluşturmak için önce Spotify bağlantın gerekiyor.
          </p>
        )}
        <button
          type="button"
          className={styles.submit}
          onClick={olustur}
          disabled={!gecerli || pending}
        >
          {pending ? (
            <><Loader2 size={16} className={styles.spin} aria-hidden /> Oluşturuluyor…</>
          ) : (
            <><Sparkles size={16} strokeWidth={1.75} aria-hidden /> Playlist oluştur</>
          )}
        </button>
      </div>
    </div>
  )
}
