import React, { createContext, useContext, useEffect, useState } from 'react'
import * as Linking from 'expo-linking'
import type { Session } from '@supabase/supabase-js'
import { supabase } from './supabase'
import { clearPersistedQueryCache } from './query-client'
import { getWebBase } from './web-base'
import { authCallbackUrl, parseDeepLink } from './deep-link'

/**
 * Mobilde sunulan giriş sağlayıcıları — web'deki `src/lib/auth/providers.ts`
 * ile AYNI küme ve AYNI sıra (KİMLİK-V2.1, 2026-08-14).
 *
 * ⚠ Sıra rastgele değil: Google en yaygın hesap, Spotify Rosso'nun kendi
 * alanı, Apple en dar kitle. İki platformda farklı sıralamak, aynı ürünün
 * iki farklı hatırası olurdu.
 */
export type AuthProviderId = 'google' | 'apple' | 'spotify'

/**
 * Mobil auth durumu — Supabase session'ı dinler, tüm uygulamaya sağlar.
 * Session expo-secure-store'da kalıcı (bkz. supabase.ts) → uygulama yeniden
 * açılınca otomatik oturum.
 */

interface AuthState {
  session: Session | null
  loading: boolean
  signInWithPassword: (email: string, password: string) => Promise<{ error: string | null }>
  /** Yeni hesap — e-posta doğrulaması Supabase ayarına bağlı (FAZ 8). */
  signUpWithPassword: (
    email: string,
    password: string,
  ) => Promise<{ error: string | null; needsConfirmation: boolean }>
  /** Şifre sıfırlama e-postası gönderir (FAZ 8). */
  sendPasswordReset: (email: string) => Promise<{ error: string | null }>
  /**
   * Sağlayıcı ile giriş (FAZ KİMLİK-V2) — Google / Apple.
   * Tarayıcı açar; sağlayıcı `rosso://auth-callback` ile geri döner.
   */
  signInWithProvider: (provider: AuthProviderId) => Promise<{ error: string | null }>
  signOut: () => Promise<{ error: string | null }>
}

const AuthContext = createContext<AuthState | undefined>(undefined)

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [session, setSession] = useState<Session | null>(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    let alive = true

    /**
     * ⚠ AÇILIŞTA DONMA KORUMASI (2026-08-04 denetimi):
     * Eskiden `.then()` vardı ama `.catch()` YOKTU. `getSession()` SecureStore
     * okuma hatası veya ağ sorunuyla reddedilirse `setLoading(false)` hiç
     * çağrılmaz → Gate sonsuza dek `<Loading />` gösterir, uygulama açılış
     * ekranında KİLİTLENİR. Mobilde ağın kopması normaldir, istisna değil.
     *
     * Hata hâlinde oturumsuz kabul edip giriş ekranına düşüyoruz: kullanıcı
     * en kötü ihtimalle tekrar giriş yapar — donmuş bir ekrandan iyidir.
     */
    supabase.auth
      .getSession()
      .then(({ data }) => {
        if (!alive) return
        setSession(data.session)
      })
      .catch(() => {
        if (!alive) return
        setSession(null)
      })
      .finally(() => {
        if (alive) setLoading(false)
      })

    // Sonraki değişiklikler (login/logout/refresh).
    const { data: sub } = supabase.auth.onAuthStateChange((event, s) => {
      if (!alive) return
      if (event === 'SIGNED_OUT') {
        void clearPersistedQueryCache()
      }
      setSession(s)
    })

    return () => {
      alive = false
      sub.subscription.unsubscribe()
    }
  }, [])

  /**
   * OAuth dönüşü — deep-link işleyicisi (FAZ KİMLİK-V2, 2026-08-13).
   *
   * Sağlayıcı `rosso://auth-callback?code=…` ile uygulamaya döner.
   * Gelen URL **güvenilmez girdidir** (Android'de `autoVerify: false`,
   * şemayı başka uygulama da kaydedebilir) — bu yüzden önce
   * `parseDeepLink` süzgecinden geçer: şema/host beyaz listesi,
   * parametre tip+uzunluk kontrolü, tiplenmiş sonuç
   * (`mobil-design.md` §14'ün üç şartı).
   *
   * Uygulama KAPALIYKEN gelen bağlantı `getInitialURL()` ile, açıkken
   * gelen `addEventListener` ile yakalanır — ikisi de gerekli, biri
   * eksikse akış o senaryoda sessizce ölür.
   */
  useEffect(() => {
    let alive = true

    async function handleUrl(rawUrl: string | null) {
      const parsed = parseDeepLink(rawUrl)
      if (parsed.kind !== 'auth-callback') {
        // `auth-error` ve `ignored` burada sessizce bırakılır: oturum
        // açılmaz, kullanıcı giriş ekranında kalır. Ekrana mesaj basmak
        // için ayrı bir kanal gerekir (V3) — ama YANLIŞ oturum açmaktan
        // iyidir.
        return
      }

      try {
        // Kodu oturuma çevir; başarılıysa `onAuthStateChange` tetiklenir
        // ve yukarıdaki dinleyici session'ı zaten set eder.
        await supabase.auth.exchangeCodeForSession(parsed.code)
      } catch {
        // Ağ/kod hatası — oturum açılmaz, kullanıcı tekrar deneyebilir.
        if (!alive) return
      }
    }

    // Uygulama kapalıyken açılan bağlantı
    Linking.getInitialURL()
      .then((url) => {
        if (alive) void handleUrl(url)
      })
      .catch(() => {
        /* açılışta donmayı önle — bkz. getSession() catch'i */
      })

    // Uygulama açıkken gelen bağlantı
    const sub = Linking.addEventListener('url', ({ url }) => {
      if (alive) void handleUrl(url)
    })

    return () => {
      alive = false
      sub.remove()
    }
  }, [])

  async function signInWithPassword(email: string, password: string) {
    try {
      const { error } = await supabase.auth.signInWithPassword({
        email: email.trim(),
        password,
      })
      return { error: error?.message ?? null }
    } catch {
      // Ağ hatası kütüphane katmanında fırlatılabilir (Supabase her zaman
      // `{error}` döndürmez) — ekranda "giriş başarısız" görünsün, çökmesin.
      return { error: 'Bağlantı kurulamadı. İnternetini kontrol et.' }
    }
  }

  /**
   * Kayıt — e-posta + şifre.
   *
   * ⚠ `needsConfirmation`: Supabase'de e-posta doğrulaması AÇIKSA oturum
   *   hemen açılmaz, kullanıcıya "kutunu kontrol et" demek gerekir. Bunu
   *   `session` yokluğundan anlıyoruz — proje ayarını koda gömmüyoruz
   *   (ayar değişirse kod sessizce yanlış ekran gösterirdi).
   */
  async function signUpWithPassword(email: string, password: string) {
    try {
      const { data, error } = await supabase.auth.signUp({
        email: email.trim(),
        password,
      })
      if (error) return { error: error.message, needsConfirmation: false }
      return { error: null, needsConfirmation: data.session === null }
    } catch {
      return { error: 'Bağlantı kurulamadı. İnternetini kontrol et.', needsConfirmation: false }
    }
  }

  /**
   * Şifre sıfırlama e-postası.
   *
   * ⚠ Dönüş linki WEB'e gider: mobilde derin link işleyicisi henüz YOK
   *   (mobil-design.md §14 — `rosso://` şeması kayıtlı ama kodda işleyici
   *   yok). İşleyici eklendiği gün burası `redirectTo: 'rosso://...'`
   *   olabilir; şimdi web'e göndermek hem çalışır hem güvenlidir.
   */
  async function sendPasswordReset(email: string) {
    try {
      const { error } = await supabase.auth.resetPasswordForEmail(email.trim(), {
        redirectTo: `${getWebBase()}/update-password`,
      })
      return { error: error?.message ?? null }
    } catch {
      return { error: 'Bağlantı kurulamadı. İnternetini kontrol et.' }
    }
  }

  /**
   * Sağlayıcı ile giriş — FAZ KİMLİK-V2 (2026-08-13).
   *
   * Akış:
   *   1. Supabase yetkilendirme URL'i üretir (`skipBrowserRedirect`)
   *   2. URL sistem tarayıcısında açılır
   *   3. Sağlayıcı `rosso://auth-callback?code=…` ile uygulamaya döner
   *   4. Aşağıdaki `Linking` dinleyicisi kodu oturuma çevirir
   *
   * ─── Neden sistem tarayıcısı (WebView değil) ────────────────────────
   * Gömülü WebView'da kullanıcı adres çubuğunu göremez — sağlayıcının
   * gerçek sayfasında mı yoksa taklidinde mi olduğunu doğrulayamaz.
   * Google zaten WebView'dan gelen OAuth isteklerini reddediyor
   * ("disallowed_useragent"). Sistem tarayıcısı hem güvenli hem tek
   * desteklenen yol.
   *
   * ⚠ `expo-web-browser` KULLANILMIYOR: yeni bağımlılık eklemek
   * Efendim'in onayına tabi (project rules §6). `Linking.openURL` zaten
   * mevcut bağımlılıkta ve aynı işi görüyor — tek farkı, tarayıcı
   * uygulama üstünde bir sekme yerine ayrı açılıyor. Dönüş deep-link
   * ile geldiği için akış aynı şekilde tamamlanıyor.
   */
  async function signInWithProvider(provider: AuthProviderId) {
    try {
      const { data, error } = await supabase.auth.signInWithOAuth({
        provider,
        options: {
          redirectTo: authCallbackUrl(),
          // Mobilde otomatik yönlendirme YOK — URL'i biz açıyoruz.
          skipBrowserRedirect: true,
          /*
           * ⚠ `scopes` BİLEREK verilmiyor — Supabase panelindeki ayar
           * geçerli olsun diye. Spotify girişi için orada yalnız
           * `user-read-email` tanımlı (BACKEND TURU, 2026-08-25).
           *
           * Buraya veri scope'ları (playlist-modify-*, user-library-modify …)
           * EKLENMEMELİ: giriş ekranında kullanıcıdan daha hesap açmadan
           * "playlist'lerini değiştirebilirim" onayı istemek olur. Veri
           * izni ayrı bir akışta, kullanıcı "Spotify'ı bağla" dediğinde
           * isteniyor.
           *
           * Karar: docs/decisions/spotify-giris-saglayicisi-3-soru.md
           */
        },
      })

      if (error) return { error: error.message }
      if (!data?.url) {
        // Sessiz başarısızlık: hata yok ama URL de yok.
        return { error: 'Sağlayıcıya bağlanılamadı. Tekrar dene.' }
      }

      await Linking.openURL(data.url)
      return { error: null }
    } catch {
      return { error: 'Bağlantı kurulamadı. İnternetini kontrol et.' }
    }
  }

  /**
   * Çıkış. Ağ kopukken `signOut()` reddedilebilir; eskiden korumasızdı
   * (unhandled rejection + kullanıcı çıkamıyor, geri bildirim de yok).
   *
   * Sunucu oturumu kapatılamasa bile YEREL oturum düşürülür: kullanıcı
   * "çıkış yap"a bastıysa cihazda oturumun kapanmasını bekler. Token zaten
   * süresi dolunca geçersizleşir.
   */
  async function signOut(): Promise<{ error: string | null }> {
    try {
      const { error } = await supabase.auth.signOut()
      await clearPersistedQueryCache()
      setSession(null)
      if (error) {
        return { error: error.message }
      }
      return { error: null }
    } catch {
      await clearPersistedQueryCache()
      setSession(null)
      return { error: 'Sunucuya ulaşılamadı, oturum bu cihazda kapatıldı.' }
    }
  }

  return (
    <AuthContext.Provider
      value={{
        session,
        loading,
        signInWithPassword,
        signUpWithPassword,
        sendPasswordReset,
        signInWithProvider,
        signOut,
      }}
    >
      {children}
    </AuthContext.Provider>
  )
}

export function useAuth(): AuthState {
  const ctx = useContext(AuthContext)
  if (!ctx) throw new Error('useAuth must be used within AuthProvider')
  return ctx
}
