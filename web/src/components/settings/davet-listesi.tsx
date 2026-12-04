'use client'

import { useState, useTransition } from 'react'
import {
  Check,
  Copy,
  ExternalLink,
  Eye,
  EyeOff,
  KeyRound,
  RefreshCw,
  ShieldCheck,
  UserPlus,
  Trash2,
} from 'lucide-react'
import {
  arkadasHesapOlustur,
  arkadasKur,
  arkadasSpotifyAyarla,
  arkadasSpotifySil,
  davetKaldir,
} from '@/lib/auth/davet-action'
import type { DavetliDetay } from '@/lib/auth/davet'
import styles from './davet-listesi.module.css'

interface Props {
  davetliler: DavetliDetay[]
  redirectUri: string
  maxDavet: number
}

function rastgeleSifreUret(): string {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz23456789!@#$%'
  const arr = new Uint32Array(14)
  if (typeof crypto !== 'undefined' && crypto.getRandomValues) {
    crypto.getRandomValues(arr)
    return Array.from(arr, (n) => chars[n % chars.length]).join('')
  }
  return 'Rosso2026!Giris'
}

function hataMetni(kod: string, maxDavet: number): string {
  switch (kod) {
    case 'forbidden':
      return 'Bu işlemi yalnızca sistem sahibi yapabilir.'
    case 'invalid':
      return 'Geçerli bir e-posta adresi gir.'
    case 'exists':
      return 'Bu e-posta zaten davet listesinde.'
    case 'limit':
      return `Davet sınırına ulaşıldı (en fazla ${maxDavet} arkadaş).`
    case 'weak_password':
      return 'Şifre en az 8 karakter olmalı.'
    case 'account_exists':
      return 'Bu e-posta için zaten bir hesap var.'
    case 'account_missing':
      return 'Özel Spotify anahtarı eklemek için önce hesap oluşturulmalı (yukarıda geçici bir şifre gir).'
    case 'gecersiz_bicim':
      return 'Client ID ve Client Secret 32 karakterlik hexadecimal biçimde olmalı.'
    case 'spotify_reddetti':
      return 'Spotify bu Client ID / Secret çiftini reddetti. Bilgileri kontrol et.'
    case 'ag_hatasi':
      return 'Spotify doğrulama sunucusuna ulaşılamadı. Tekrar dene.'
    case 'db_hatasi':
      return 'Veritabanına kaydedilemedi. Tekrar dene.'
    default:
      return 'İşlem tamamlanamadı. Biraz sonra tekrar dene.'
  }
}

function maskClientId(id: string): string {
  if (id.length <= 10) return id
  return `${id.slice(0, 6)}••••${id.slice(-4)}`
}

/**
 * Sahibin telefondan tek ekranda arkadaş ekleme, hesap açma ve Spotify
 * Client ID/Secret tanımlama paneli (yalnız sahip görür).
 */
export function DavetListesi({ davetliler, redirectUri, maxDavet }: Props) {
  const [eposta, setEposta] = useState('')
  const [gorunenAd, setGorunenAd] = useState('')
  const [sifre, setSifre] = useState('')
  const [sifreGoster, setSifreGoster] = useState(true)
  const [spotifyMode, setSpotifyMode] = useState<'shared' | 'byoc'>('shared')
  const [clientId, setClientId] = useState('')
  const [clientSecret, setClientSecret] = useState('')
  const [secretGoster, setSecretGoster] = useState(false)

  const [copiedUri, setCopiedUri] = useState(false)
  const [acikPanel, setAcikPanel] = useState<{ email: string; tur: 'hesap' | 'spotify' } | null>(null)
  const [panelSifre, setPanelSifre] = useState('')
  const [panelAd, setPanelAd] = useState('')
  const [panelClientId, setPanelClientId] = useState('')
  const [panelClientSecret, setPanelClientSecret] = useState('')

  const [mesaj, setMesaj] = useState<{ tur: 'ok' | 'hata'; metin: string } | null>(null)
  const [bekliyor, basla] = useTransition()

  async function kopyalaUri() {
    try {
      await navigator.clipboard.writeText(redirectUri)
      setCopiedUri(true)
      setTimeout(() => setCopiedUri(false), 2000)
    } catch {
      setMesaj({ tur: 'hata', metin: 'Pano erişilemedi; adresi seçerek kopyala.' })
    }
  }

  function yeniArkadasEkle(e: React.FormEvent) {
    e.preventDefault()
    if (bekliyor) return
    setMesaj(null)

    basla(async () => {
      const sonuc = await arkadasKur({
        email: eposta,
        displayName: gorunenAd || undefined,
        password: sifre || undefined,
        spotifyMode,
        clientId: spotifyMode === 'byoc' ? clientId : undefined,
        clientSecret: spotifyMode === 'byoc' ? clientSecret : undefined,
      })

      if (sonuc.ok) {
        const parcalar = ['Davet eklendi']
        if (sonuc.hesapOlusturuldu) parcalar.push('hesap anında açıldı')
        if (sonuc.byocKaydedildi) parcalar.push('Spotify anahtarı doğrulandı ve şifreli kaydedildi')
        setMesaj({
          tur: 'ok',
          metin: `${parcalar.join(' · ')}. Spotify Developer Dashboard → User Management bölümüne arkadaşının Spotify e-postasını eklemeyi unutma.`,
        })
        setEposta('')
        setGorunenAd('')
        setSifre('')
        setClientId('')
        setClientSecret('')
        setSpotifyMode('shared')
      } else {
        setMesaj({ tur: 'hata', metin: hataMetni(sonuc.kod, maxDavet) })
      }
    })
  }

  function panelHesapAc(e: React.FormEvent, email: string) {
    e.preventDefault()
    if (bekliyor) return
    setMesaj(null)
    basla(async () => {
      const sonuc = await arkadasHesapOlustur({
        email,
        displayName: panelAd || undefined,
        password: panelSifre,
      })
      if (sonuc.ok) {
        setMesaj({ tur: 'ok', metin: `${email} için Rosso hesabı oluşturuldu. Arkadaşın verdiğin şifreyle hemen giriş yapabilir.` })
        setAcikPanel(null)
        setPanelSifre('')
        setPanelAd('')
      } else {
        setMesaj({ tur: 'hata', metin: hataMetni(sonuc.kod, maxDavet) })
      }
    })
  }

  function panelSpotifyKaydet(e: React.FormEvent, email: string) {
    e.preventDefault()
    if (bekliyor) return
    setMesaj(null)
    basla(async () => {
      const sonuc = await arkadasSpotifyAyarla({
        email,
        clientId: panelClientId,
        clientSecret: panelClientSecret,
      })
      if (sonuc.ok) {
        setMesaj({
          tur: 'ok',
          metin: `${email} için Spotify Client ID & Secret doğrulandı ve şifreli kaydedildi. Arkadaşın /data sayfasından tek dokunuşla bağlanabilir.`,
        })
        setAcikPanel(null)
        setPanelClientId('')
        setPanelClientSecret('')
      } else {
        setMesaj({ tur: 'hata', metin: hataMetni(sonuc.kod, maxDavet) })
      }
    })
  }

  function panelSpotifyTemizle(email: string) {
    if (bekliyor) return
    setMesaj(null)
    basla(async () => {
      const sonuc = await arkadasSpotifySil(email)
      setMesaj(
        sonuc.ok
          ? { tur: 'ok', metin: `${email} ortak Spotify uygulamasına döndürüldü.` }
          : { tur: 'hata', metin: hataMetni(sonuc.kod, maxDavet) },
      )
    })
  }

  function kaldir(adres: string) {
    if (bekliyor) return
    setMesaj(null)
    basla(async () => {
      const sonuc = await davetKaldir(adres)
      setMesaj(
        sonuc.ok
          ? { tur: 'ok', metin: 'Davet listesinden çıkarıldı. Mevcut hesabı silinmedi; yeni kayıt engellendi.' }
          : { tur: 'hata', metin: hataMetni(sonuc.kod, maxDavet) },
      )
    })
  }

  const kapasiteDolu = davetliler.length >= maxDavet

  return (
    <div className={styles.kutu}>
      {/* Üst bilgi: kapasite + Spotify Dashboard kısayolu + Redirect URI kopyala */}
      <div className={styles.ustSerit}>
        <span className={styles.kapasiteRozet}>
          {davetliler.length} / {maxDavet} arkadaş
        </span>
        <a
          href="https://developer.spotify.com/dashboard"
          target="_blank"
          rel="noopener noreferrer"
          className={styles.disLink}
        >
          <span>Spotify Dashboard</span>
          <ExternalLink size={13} aria-hidden />
        </a>
      </div>

      <p className={styles.aciklama}>
        Telefondan arkadaşının hesabını anında açabilir, istersen ortak Spotify dev uygulamanı istersen ona özel{' '}
        <strong>Client ID &amp; Secret</strong> atayabilirsin. Ardından arkadaşının Spotify e-postasını{' '}
        <strong>Spotify Dashboard → User Management</strong> listesine eklemen yeterli.
      </p>

      <div className={styles.uriKutu}>
        <span className={styles.uriEtiket}>Callback URI</span>
        <code className={styles.uriDeger}>{redirectUri}</code>
        <button type="button" className={styles.kucukDugme} onClick={kopyalaUri}>
          {copiedUri ? <Check size={13} aria-hidden /> : <Copy size={13} aria-hidden />}
          <span>{copiedUri ? 'Kopyalandı' : 'Kopyala'}</span>
        </button>
      </div>

      {/* Yeni arkadaş ekleme formu */}
      <form className={styles.form} onSubmit={yeniArkadasEkle} autoComplete="off">
        <div className={styles.ikiSutun}>
          <div className={styles.alan}>
            <label className={styles.etiket} htmlFor="davet-eposta">
              Arkadaş e-postası
            </label>
            <input
              id="davet-eposta"
              className={styles.girdi}
              type="email"
              inputMode="email"
              autoComplete="off"
              placeholder="arkadas@ornek.com"
              value={eposta}
              onChange={(e) => setEposta(e.target.value)}
              required
              disabled={bekliyor || kapasiteDolu}
            />
          </div>

          <div className={styles.alan}>
            <label className={styles.etiket} htmlFor="davet-ad">
              Görünen ad <span className={styles.opsiyonel}>(isteğe bağlı)</span>
            </label>
            <input
              id="davet-ad"
              className={styles.girdi}
              type="text"
              autoComplete="off"
              placeholder="Örn. Emre"
              value={gorunenAd}
              onChange={(e) => setGorunenAd(e.target.value)}
              disabled={bekliyor || kapasiteDolu}
            />
          </div>
        </div>

        <div className={styles.alan}>
          <div className={styles.etiketSatir}>
            <label className={styles.etiket} htmlFor="davet-sifre">
              Geçici şifre <span className={styles.opsiyonel}>(doldurursan hesabı şimdi açılır)</span>
            </label>
            <button
              type="button"
              className={styles.metinDugme}
              onClick={() => setSifre(rastgeleSifreUret())}
              disabled={bekliyor || kapasiteDolu}
            >
              <RefreshCw size={12} aria-hidden />
              <span>Şifre üret</span>
            </button>
          </div>
          <div className={styles.girdiSarmal}>
            <input
              id="davet-sifre"
              name="friend-temp-password"
              className={styles.girdi}
              type={sifreGoster ? 'text' : 'password'}
              autoComplete="new-password"
              placeholder="Boş bırakırsan sadece davet eklenir (min 8 karakter)"
              value={sifre}
              onChange={(e) => setSifre(e.target.value)}
              disabled={bekliyor || kapasiteDolu}
            />
            <button
              type="button"
              className={styles.gozDugme}
              onClick={() => setSifreGoster((v) => !v)}
              aria-label={sifreGoster ? 'Şifreyi gizle' : 'Şifreyi göster'}
            >
              {sifreGoster ? <EyeOff size={15} aria-hidden /> : <Eye size={15} aria-hidden />}
            </button>
          </div>
        </div>

        {/* Spotify uygulama modu seçici */}
        <div className={styles.modSecici} role="radiogroup" aria-label="Spotify uygulaması seçimi">
          <button
            type="button"
            role="radio"
            aria-checked={spotifyMode === 'shared'}
            className={`${styles.modDugme} ${spotifyMode === 'shared' ? styles.modDugmeAktif : ''}`}
            onClick={() => setSpotifyMode('shared')}
            disabled={bekliyor}
          >
            Ortak Dev Uygulamam
          </button>
          <button
            type="button"
            role="radio"
            aria-checked={spotifyMode === 'byoc'}
            className={`${styles.modDugme} ${spotifyMode === 'byoc' ? styles.modDugmeAktif : ''}`}
            onClick={() => setSpotifyMode('byoc')}
            disabled={bekliyor}
          >
            Özel Client ID &amp; Secret
          </button>
        </div>

        {spotifyMode === 'byoc' && (
          <div className={styles.byocKutu}>
            <div className={styles.ikiSutun}>
              <div className={styles.alan}>
                <label className={styles.etiket} htmlFor="davet-client-id">
                  Spotify Client ID
                </label>
                <input
                  id="davet-client-id"
                  name="friend-spotify-client-id"
                  className={styles.girdi}
                  type="text"
                  autoComplete="off"
                  spellCheck={false}
                  placeholder="32 karakterlik Client ID"
                  value={clientId}
                  onChange={(e) => setClientId(e.target.value)}
                  disabled={bekliyor}
                />
              </div>

              <div className={styles.alan}>
                <label className={styles.etiket} htmlFor="davet-client-secret">
                  Spotify Client Secret
                </label>
                <div className={styles.girdiSarmal}>
                  <input
                    id="davet-client-secret"
                    name="friend-spotify-client-secret"
                    className={styles.girdi}
                    type={secretGoster ? 'text' : 'password'}
                    autoComplete="new-password"
                    spellCheck={false}
                    placeholder="32 karakterlik Client Secret"
                    value={clientSecret}
                    onChange={(e) => setClientSecret(e.target.value)}
                    disabled={bekliyor}
                  />
                  <button
                    type="button"
                    className={styles.gozDugme}
                    onClick={() => setSecretGoster((v) => !v)}
                    aria-label={secretGoster ? 'Secret gizle' : 'Secret göster'}
                  >
                    {secretGoster ? <EyeOff size={15} aria-hidden /> : <Eye size={15} aria-hidden />}
                  </button>
                </div>
              </div>
            </div>
            <p className={styles.ipucu}>
              Client Secret kaydedilmeden önce Spotify’a karşı test edilir ve veritabanında AES-256 ile şifrelenir.
            </p>
          </div>
        )}

        <button
          type="submit"
          className={styles.dugme}
          disabled={bekliyor || kapasiteDolu || eposta.trim().length === 0}
        >
          <UserPlus size={15} aria-hidden />
          <span>
            {bekliyor
              ? 'Kaydediliyor…'
              : sifre.trim().length > 0
                ? 'Arkadaşı Ekle ve Hesabını Aç'
                : 'Davet Listesine Ekle'}
          </span>
        </button>
      </form>

      {mesaj && (
        <p
          className={mesaj.tur === 'hata' ? styles.hata : styles.basarili}
          role={mesaj.tur === 'hata' ? 'alert' : 'status'}
        >
          {mesaj.metin}
        </p>
      )}

      {/* Mevcut arkadaşlar listesi */}
      {davetliler.length === 0 ? (
        <p className={styles.bos}>Henüz eklenmiş bir arkadaş yok.</p>
      ) : (
        <ul className={styles.liste}>
          {davetliler.map((d) => {
            const hesapPanelAcik = acikPanel?.email === d.email && acikPanel.tur === 'hesap'
            const spotifyPanelAcik = acikPanel?.email === d.email && acikPanel.tur === 'spotify'
            return (
              <li key={d.email} className={styles.oge}>
                <div className={styles.ogeUst}>
                  <div className={styles.ogeKimlik}>
                    <span className={styles.adres}>
                      {d.displayName ? `${d.displayName} · ${d.email}` : d.email}
                    </span>
                    <div className={styles.rozetler}>
                      <span className={d.userId ? styles.rozetYesil : styles.rozetNotr}>
                        {d.userId ? 'Hesap hazır' : 'Henüz kayıt olmadı'}
                      </span>
                      <span className={d.spotifyConnected ? styles.rozetSpotify : styles.rozetNotr}>
                        {d.spotifyConnected
                          ? `Spotify bağlı${d.spotifyEmail ? ` (${d.spotifyEmail})` : ''}`
                          : 'Spotify bekleniyor'}
                      </span>
                      <span className={d.byocVerified ? styles.rozetMor : styles.rozetNotr}>
                        {d.byocVerified && d.byocClientId
                          ? `Özel App · ${maskClientId(d.byocClientId)}`
                          : 'Ortak Dev App'}
                      </span>
                    </div>
                  </div>

                  <div className={styles.ogeAksiyonlar}>
                    {!d.userId ? (
                      <button
                        type="button"
                        className={styles.kucukDugme}
                        disabled={bekliyor}
                        onClick={() => {
                          setAcikPanel(hesapPanelAcik ? null : { email: d.email, tur: 'hesap' })
                          setPanelSifre(rastgeleSifreUret())
                          setPanelAd('')
                        }}
                      >
                        <UserPlus size={13} aria-hidden />
                        <span>Hesap aç</span>
                      </button>
                    ) : (
                      <button
                        type="button"
                        className={styles.kucukDugme}
                        disabled={bekliyor}
                        onClick={() => {
                          setAcikPanel(spotifyPanelAcik ? null : { email: d.email, tur: 'spotify' })
                          setPanelClientId(d.byocClientId ?? '')
                          setPanelClientSecret('')
                        }}
                      >
                        <KeyRound size={13} aria-hidden />
                        <span>Spotify Key</span>
                      </button>
                    )}

                    <button
                      type="button"
                      className={styles.kaldir}
                      onClick={() => kaldir(d.email)}
                      disabled={bekliyor}
                      aria-label={`${d.email} davetini kaldır`}
                    >
                      <Trash2 size={14} aria-hidden />
                    </button>
                  </div>
                </div>

                {/* Satır içi hızlı hesap açma paneli */}
                {hesapPanelAcik && (
                  <form className={styles.icPanel} onSubmit={(e) => panelHesapAc(e, d.email)}>
                    <div className={styles.ikiSutun}>
                      <input
                        className={styles.girdi}
                        type="text"
                        placeholder="Görünen ad (isteğe bağlı)"
                        value={panelAd}
                        onChange={(e) => setPanelAd(e.target.value)}
                        disabled={bekliyor}
                      />
                      <input
                        className={styles.girdi}
                        type="text"
                        placeholder="Geçici şifre (min 8 karakter)"
                        value={panelSifre}
                        onChange={(e) => setPanelSifre(e.target.value)}
                        required
                        disabled={bekliyor}
                      />
                    </div>
                    <div className={styles.icPanelAlt}>
                      <button type="submit" className={styles.kucukBirincil} disabled={bekliyor || panelSifre.length < 8}>
                        Hesabı Şimdi Oluştur
                      </button>
                      <button type="button" className={styles.kucukDugme} onClick={() => setAcikPanel(null)}>
                        Vazgeç
                      </button>
                    </div>
                  </form>
                )}

                {/* Satır içi Spotify Client ID & Secret paneli */}
                {spotifyPanelAcik && (
                  <form className={styles.icPanel} onSubmit={(e) => panelSpotifyKaydet(e, d.email)} autoComplete="off">
                    <div className={styles.ikiSutun}>
                      <input
                        className={styles.girdi}
                        type="text"
                        spellCheck={false}
                        placeholder="Spotify Client ID (32 hex)"
                        value={panelClientId}
                        onChange={(e) => setPanelClientId(e.target.value)}
                        required
                        disabled={bekliyor}
                      />
                      <input
                        className={styles.girdi}
                        type="password"
                        autoComplete="new-password"
                        spellCheck={false}
                        placeholder="Spotify Client Secret (32 hex)"
                        value={panelClientSecret}
                        onChange={(e) => setPanelClientSecret(e.target.value)}
                        required
                        disabled={bekliyor}
                      />
                    </div>
                    <div className={styles.icPanelAlt}>
                      <button
                        type="submit"
                        className={styles.kucukBirincil}
                        disabled={bekliyor || !panelClientId.trim() || !panelClientSecret.trim()}
                      >
                        <ShieldCheck size={13} aria-hidden />
                        <span>Doğrula ve Kaydet</span>
                      </button>
                      {d.byocVerified && (
                        <button
                          type="button"
                          className={styles.kucukDugme}
                          disabled={bekliyor}
                          onClick={() => panelSpotifyTemizle(d.email)}
                        >
                          Ortak App’e Dön
                        </button>
                      )}
                      <button type="button" className={styles.kucukDugme} onClick={() => setAcikPanel(null)}>
                        Kapat
                      </button>
                    </div>
                  </form>
                )}
              </li>
            )
          })}
        </ul>
      )}
    </div>
  )
}
