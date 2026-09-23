'use client'

import { useState } from 'react'
import {
  ExternalLink,
  Copy,
  Check,
  Eye,
  EyeOff,
  AlertTriangle,
  Loader2,
  ShieldCheck,
  Radio,
  Unplug,
} from 'lucide-react'
import styles from './spotify-byoc-wizard.module.css'

export const SPOTIFY_REDIRECT_URI = 'https://project-rosso.site/api/spotify/callback'

export interface SpotifyByocStatus {
  configured: boolean
  verified: boolean
  clientId: string | null
  verifiedAt: string | null
}

export interface SpotifyByocWizardProps {
  initialStatus: SpotifyByocStatus
  isSpotifyConnected: boolean
  errorCode?: string
  /** Ortama göre (prod/yerel) doğru callback — sayfa sunucuda getAppOrigin() ile verir. */
  redirectUri?: string
}

const HEX32_REGEX = /^[0-9a-f]{32}$/i

function formatDate(iso: string): string {
  try {
    const d = new Date(iso)
    return d.toLocaleDateString('tr-TR', {
      day: 'numeric',
      month: 'short',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    })
  } catch {
    return iso
  }
}

export function SpotifyByocWizard({
  initialStatus,
  isSpotifyConnected,
  errorCode,
  redirectUri = SPOTIFY_REDIRECT_URI,
}: SpotifyByocWizardProps) {
  const [status, setStatus] = useState<SpotifyByocStatus>(initialStatus)
  const [clientId, setClientId] = useState(initialStatus.clientId ?? '')
  const [clientSecret, setClientSecret] = useState('')
  const [showSecret, setShowSecret] = useState(false)
  const [copied, setCopied] = useState(false)
  const [isVerifying, setIsVerifying] = useState(false)
  const [isDisconnecting, setIsDisconnecting] = useState(false)
  const [errorMsg, setErrorMsg] = useState<string | null>(null)
  const [successMsg, setSuccessMsg] = useState<string | null>(null)

  // Plan §5.2 Adım 4 & 5: Doğrulama VE platform bağlantısı aktifse alan kilitlenir.
  // İstisna: redirect URI hatası varsa kullanıcı form ekranında tutulur.
  const isConnected =
    status.verified && isSpotifyConnected && errorCode !== 'spotify_byoc_redirect_uri'

  const isRedirectUriError = errorCode === 'spotify_byoc_redirect_uri'

  async function handleCopyRedirectUri() {
    try {
      await navigator.clipboard.writeText(redirectUri)
      setCopied(true)
      setTimeout(() => setCopied(false), 2000)
    } catch {
      // Pano erişilemezse sessiz fallback
    }
  }

  async function handleVerifyAndConnect(e: React.FormEvent) {
    e.preventDefault()
    setErrorMsg(null)
    setSuccessMsg(null)

    const trimmedClientId = clientId.trim()
    const trimmedSecret = clientSecret.trim()

    if (!trimmedClientId || !trimmedSecret) {
      setErrorMsg('Lütfen hem Client ID hem de Client Secret alanlarını doldurun.')
      return
    }

    if (!HEX32_REGEX.test(trimmedClientId) || !HEX32_REGEX.test(trimmedSecret)) {
      setErrorMsg(
        'Client ID veya Secret geçersiz biçimde. Spotify kimlik bilgileri 32 karakterlik hex dizeleri olmalıdır.',
      )
      return
    }

    setIsVerifying(true)
    try {
      const res = await fetch('/api/spotify/byoc', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          clientId: trimmedClientId,
          clientSecret: trimmedSecret,
        }),
      })

      if (!res.ok) {
        if (res.status === 429) {
          setErrorMsg('Çok sık denedin, lütfen birkaç dakika bekleyin.')
          return
        }

        const data = (await res.json().catch(() => ({}))) as { error?: string }
        switch (data.error) {
          case 'gecersiz_bicim':
            setErrorMsg(
              'Biçim geçersiz. Client ID ve Secret 32 karakterlik hex dizesi olmalıdır.',
            )
            break
          case 'spotify_reddetti':
            setErrorMsg(
              'Spotify bu kimlik bilgilerini reddetti (401). Lütfen Dashboard’unuzdan Client ID ve Secret değerlerini kontrol edin.',
            )
            break
          case 'ag_hatasi':
            setErrorMsg(
              'Spotify sunucularına ulaşılamadı. Lütfen bağlantınızı kontrol edip tekrar deneyin.',
            )
            break
          case 'db_hatasi':
            setErrorMsg('Kimlik bilgileri kaydedilirken bir veritabanı hatası oluştu.')
            break
          default:
            setErrorMsg('Doğrulama başarısız oldu. Lütfen bilgileri kontrol edin.')
            break
        }
        return
      }

      setSuccessMsg('Kimlik bilgileri doğrulandı! Spotify yetkilendirmesi başlatılıyor…')
      setStatus((prev) => ({
        ...prev,
        configured: true,
        verified: true,
        clientId: trimmedClientId,
        verifiedAt: new Date().toISOString(),
      }))

      // Plan §5.2 Adım 3: Başarıda Spotify OAuth akışı başlatılır
      setTimeout(() => {
        window.location.href = '/api/spotify/connect'
      }, 750)
    } catch {
      setErrorMsg('Bir ağ hatası oluştu. Lütfen tekrar deneyin.')
    } finally {
      setIsVerifying(false)
    }
  }

  async function handleDisconnect() {
    setIsDisconnecting(true)
    try {
      // DELETE /api/spotify/connect BYOC kaydını da siler (Plan §3.4)
      await fetch('/api/spotify/connect', { method: 'DELETE' })
      window.location.reload()
    } finally {
      setIsDisconnecting(false)
    }
  }

  return (
    <div className={styles.container}>
      {/* ─── Plan §5.2 Adım 6: Redirect URI Hatası Uyarısı ─── */}
      {isRedirectUriError && (
        <div className={styles.alertBanner} role="alert">
          <AlertTriangle size={18} className={styles.alertIcon} aria-hidden />
          <div className={styles.alertContent}>
            <span className={styles.alertTitle}>
              Spotify bağlantıyı reddetti (Redirect URI Uyuşmazlığı)
            </span>
            <p className={styles.alertDesc}>
              Kendi Spotify Developer uygulamanızın <strong>Redirect URIs</strong>{' '}
              bölümüne aşağıdaki tam adresi eklediğinizden emin olun. Spotify paneline gidip
              adresi kaydedin, ardından tekrar bağlanmayı deneyin.
            </p>
            <div className={styles.copyBox} style={{ maxWidth: '440px' }}>
              <span className={styles.copyBoxValue}>{redirectUri}</span>
              <button
                type="button"
                className={`${styles.copyBtn} ${copied ? styles.copyBtnCopied : ''}`}
                onClick={handleCopyRedirectUri}
                aria-label="Redirect URI kopyala"
              >
                {copied ? <Check size={12} aria-hidden /> : <Copy size={12} aria-hidden />}
                <span>{copied ? 'Kopyalandı' : 'Kopyala'}</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ─── Durum 1: Bağlı & Kilitli Görünüm (User Management Mockup) ─── */}
      {isConnected ? (
        <div className={styles.connectedCard}>
          <div className={styles.connectedHeader}>
            <div className={styles.connectedBadgeGroup}>
              <div className={styles.liveDotPulse} aria-hidden />
              <div className={styles.connectedTitleWrap}>
                <h3 className={styles.connectedMainTitle}>
                  Kendi Spotify Geliştirici Uygulamanız Bağlı
                </h3>
                <span className={styles.connectedSubTitle}>
                  Geliştirici Modu (BYOC) Canlı Senkronizasyon Devrede
                </span>
              </div>
            </div>

            <a
              href="https://developer.spotify.com/dashboard"
              target="_blank"
              rel="noopener noreferrer"
              className={styles.externalLinkBtn}
            >
              <span>Spotify Dashboard</span>
              <ExternalLink size={12} aria-hidden />
            </a>
          </div>

          <div className={styles.connectedMetaGrid}>
            <div className={styles.metaItem}>
              <span className={styles.metaLabel}>Client ID</span>
              <span className={styles.metaValue}>
                {status.clientId
                  ? `${status.clientId.slice(0, 6)}••••••••••••••••••••${status.clientId.slice(-4)}`
                  : 'Aktif'}
              </span>
            </div>

            <div className={styles.metaItem}>
              <span className={styles.metaLabel}>Doğrulandı</span>
              <span className={styles.metaValue}>
                {status.verifiedAt ? formatDate(status.verifiedAt) : 'Evet'}
              </span>
            </div>

            <div className={styles.metaItem}>
              <span className={styles.metaLabel}>Kota Durumu</span>
              <span className={styles.metaValue} style={{ color: '#1ed760' }}>
                <ShieldCheck size={14} aria-hidden />
                Limitsiz Kişisel Kota
              </span>
            </div>
          </div>

          <div className={styles.connectedFooter}>
            <p className={styles.connectedNote}>
              Bağlantınız doğrudan kendi oluşturduğunuz Spotify uygulaması üzerinden
              çalıştığından 5 kullanıcı allowlist sınırına takılmaz. Bağlantıyı kestiğinizde
              güvenliğiniz için kayıtlı istemci bilgisi silinir.
            </p>

            <button
              type="button"
              className={styles.disconnectBtn}
              onClick={handleDisconnect}
              disabled={isDisconnecting}
            >
              {isDisconnecting ? (
                <Loader2 size={13} className="animate-spin" aria-hidden />
              ) : (
                <Unplug size={13} aria-hidden />
              )}
              <span>{isDisconnecting ? 'Bağlantı Kesiliyor…' : 'Bağlantıyı Kes'}</span>
            </button>
          </div>
        </div>
      ) : (
        /* ─── Durum 2: Yapıştırma & Kurulum Sihirbazı (Spotify Ekranlarını Taklit Eden Mockup) ─── */
        <div className={styles.windowCard}>
          {/* Pencere Başlığı */}
          <div className={styles.windowHeader}>
            <div className={styles.windowMeta}>
              <span className={styles.spotifyBrandIcon} aria-hidden>
                <Radio size={16} />
              </span>
              <div className={styles.windowTitle}>
                <span>Spotify for Developers</span>
                <span className={styles.windowBreadcrumb}>/ Dashboard / Create app</span>
              </div>
            </div>

            <div className={styles.headerActions}>
              <a
                href="https://developer.spotify.com/dashboard"
                target="_blank"
                rel="noopener noreferrer"
                className={styles.externalLinkBtn}
              >
                <span>Dashboard’u Aç</span>
                <ExternalLink size={12} aria-hidden />
              </a>
            </div>
          </div>

          {/* Pencere Gövdesi: 2 Adımlı Akış */}
          <div className={styles.windowBody}>
            <div className={styles.twoColGrid}>
              {/* Adım 1: Spotify Create App Formu Mockup'ı */}
              <div className={styles.mockupPanel}>
                <div className={styles.stepBadge}>Adım 1</div>
                <h3 className={styles.panelTitle}>1. Spotify’da Uygulama Oluştur</h3>
                <p className={styles.panelDesc}>
                  Spotify Developer Dashboard’a gidin, <strong>Create app</strong> butonuna
                  tıklayın ve form alanlarını aşağıdaki gibi doldurun:
                </p>
                {/*
                  Claude Code (2026-09-23): Spotify'ın Şubat 2026 kuralı — geliştirici
                  modundaki app yalnız sahibi Premium'dayken çalışır; Premium biterse
                  app durur ve Rosso'nun canlı senkronu da durur. Kullanıcı bunu
                  kurulumdan ÖNCE bilmeli, sonradan anlamsız 403'le değil.
                */}
                <p className={styles.fieldHint}>
                  Spotify, geliştirici uygulamalarını yalnız Premium hesaplara açıyor. Premium
                  sona ererse uygulaman ve canlı senkron durur.
                </p>

                <div className={styles.spotifyFormMock}>
                  <div className={mockFieldWrap(styles)}>
                    <span className={styles.mockLabel}>App name</span>
                    <div className={styles.mockValue}>Rosso Sync</div>
                  </div>

                  <div className={mockFieldWrap(styles)}>
                    <span className={styles.mockLabel}>App description</span>
                    <div className={styles.mockValue}>
                      Rosso müzik analitiği ve canlı dinleme senkronizasyonu
                    </div>
                  </div>

                  <div className={styles.copyBoxContainer}>
                    <div className={styles.copyBoxLabel}>
                      <span>Redirect URIs (Zorunlu)</span>
                    </div>
                    <div className={styles.copyBox}>
                      <span className={styles.copyBoxValue}>{redirectUri}</span>
                      <button
                        type="button"
                        className={`${styles.copyBtn} ${copied ? styles.copyBtnCopied : ''}`}
                        onClick={handleCopyRedirectUri}
                        aria-label="Redirect URI kopyala"
                      >
                        {copied ? (
                          <Check size={12} aria-hidden />
                        ) : (
                          <Copy size={12} aria-hidden />
                        )}
                        <span>{copied ? 'Kopyalandı' : 'Kopyala'}</span>
                      </button>
                    </div>
                  </div>

                  <div className={mockFieldWrap(styles)}>
                    <span className={styles.mockLabel}>Which API/SDKs are you using?</span>
                    <div className={styles.mockValue} style={{ color: '#1ed760' }}>
                      ✓ Web API
                    </div>
                  </div>
                </div>
              </div>

              {/* Adım 2: Client ID / Secret Yapıştırma Alanı (Basic Information Mockup) */}
              <div className={styles.mockupPanel}>
                <div className={styles.stepBadge}>Adım 2</div>
                <h3 className={styles.panelTitle}>2. Kimlik Bilgilerini Yapıştır</h3>
                <p className={styles.panelDesc}>
                  Uygulamanızın <strong>Settings</strong> sayfasından aldığınız Client ID ve
                  Client Secret değerlerini buraya yapıştırıp doğrulayın:
                </p>

                {/*
                  Tarayıcılar metin + şifre alanı ikilisini giriş formu sanıp
                  kayıtlı e-posta/şifreyi otomatik dolduruyordu. autoComplete="off"
                  şifre alanında yok sayılır; "new-password" + alan adları +
                  şifre yöneticisi işaretleri doldurmayı keser.
                */}
                <form
                  className={styles.inputForm}
                  onSubmit={handleVerifyAndConnect}
                  autoComplete="off"
                >
                  <div className={styles.formField}>
                    <div className={styles.fieldLabelRow}>
                      <label htmlFor="byoc-client-id" className={styles.fieldLabel}>
                        Client ID
                      </label>
                      <span className={styles.fieldHint}>32 karakter hex</span>
                    </div>
                    <div className={styles.inputWrapper}>
                      <input
                        id="byoc-client-id"
                        name="spotify-app-client-id"
                        type="text"
                        autoComplete="off"
                        data-1p-ignore
                        data-lpignore="true"
                        data-bwignore
                        spellCheck="false"
                        className={styles.textInput}
                        placeholder="Client ID’yi buraya yapıştır"
                        value={clientId}
                        onChange={(e) => setClientId(e.target.value)}
                        disabled={isVerifying}
                      />
                    </div>
                  </div>

                  <div className={styles.formField}>
                    <div className={styles.fieldLabelRow}>
                      <label htmlFor="byoc-client-secret" className={styles.fieldLabel}>
                        Client Secret
                      </label>
                      <span className={styles.fieldHint}>Şifreli Saklanır (AES-256)</span>
                    </div>
                    <div className={styles.inputWrapper}>
                      <input
                        id="byoc-client-secret"
                        name="spotify-app-client-secret"
                        type={showSecret ? 'text' : 'password'}
                        autoComplete="new-password"
                        data-1p-ignore
                        data-lpignore="true"
                        data-bwignore
                        spellCheck="false"
                        className={styles.textInput}
                        placeholder="Client Secret’ı buraya yapıştır"
                        value={clientSecret}
                        onChange={(e) => setClientSecret(e.target.value)}
                        disabled={isVerifying}
                      />
                      <button
                        type="button"
                        className={styles.inputIconRight}
                        onClick={() => setShowSecret((prev) => !prev)}
                        aria-label={showSecret ? 'Secret gizle' : 'Secret göster'}
                      >
                        {showSecret ? <EyeOff size={15} /> : <Eye size={15} />}
                      </button>
                    </div>
                  </div>

                  {/*
                    Claude Code (2026-09-23): Redirect URI app'e eklenmemişse
                    Spotify bizim sayfamıza HİÇ dönmez — kendi ekranında
                    "INVALID_CLIENT: Invalid redirect URI" yazıp durur. Kullanıcı
                    orada takılınca ne olduğunu anlasın diye önceden söylenir.
                  */}
                  <p className={styles.fieldHint}>
                    Spotify’da “INVALID_CLIENT: Invalid redirect URI” görürsen, Adım 1’deki
                    adresi uygulamanın Redirect URIs alanına eklemeyi unutmuşsun demektir.
                  </p>

                  {errorMsg && (
                    <div className={styles.errorMsg} role="alert">
                      <AlertTriangle size={14} aria-hidden />
                      <span>{errorMsg}</span>
                    </div>
                  )}

                  {successMsg && (
                    <div className={styles.successMsg} role="status">
                      <Check size={14} aria-hidden />
                      <span>{successMsg}</span>
                    </div>
                  )}

                  <button
                    type="submit"
                    className={styles.submitBtn}
                    disabled={isVerifying || !clientId || !clientSecret}
                  >
                    {isVerifying ? (
                      <>
                        <Loader2 size={16} className="animate-spin" aria-hidden />
                        <span>Spotify’a Doğrulanıyor…</span>
                      </>
                    ) : (
                      <>
                        <ShieldCheck size={16} aria-hidden />
                        <span>Doğrula ve Spotify’a Bağlan</span>
                      </>
                    )}
                  </button>
                </form>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}

function mockFieldWrap(styles: Record<string, string>): string {
  return styles.mockField || ''
}
