import React, { createContext, useContext, useEffect, useState } from 'react'
import type { Session } from '@supabase/supabase-js'
import { supabase } from './supabase'
import { clearPersistedQueryCache } from './query-client'
import { getWebBase } from './web-base'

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
