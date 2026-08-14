import React, { useEffect, useRef, useState } from 'react'
import {
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  TextInput,
  View,
} from 'react-native'
import { Ionicons } from '@expo/vector-icons'
import { Button, Screen, Text } from '@/components/ui'
import { AuthField } from '@/components/auth/auth-field'
import { ProviderDivider, ProviderList } from '@/components/auth/provider-list'
import { useAuth, type AuthProviderId } from '@/lib/auth'
import { MOBILE_AUTH_PROVIDERS } from '@/lib/auth-providers'
import { colors, fontSize, radius, sizing, space } from '@/theme/tokens'
import { LoginIntro, shouldShowLoginIntro } from './LoginIntro'
import { RegisterScreen } from './RegisterScreen'
import { ForgotPasswordScreen } from './ForgotPasswordScreen'

/**
 * Giriş ekranı — sade, başparmak bölgesinde aksiyon (design.md §5).
 * FAZ 6: ilk açılışta perde açılışı intro; sonra form.
 */
export function LoginScreen() {
  const { signInWithPassword, signInWithProvider } = useAuth()
  /** Hangi sağlayıcı düğmesi bekliyor (yalnız o düğme spinner gösterir). */
  const [providerLoading, setProviderLoading] = useState<AuthProviderId | null>(null)
  const [showIntro, setShowIntro] = useState<boolean | null>(null)
  /**
   * Kimlik akışı modu (FAZ 8). Ayrı NAVIGATOR kurmuyoruz: oturum yokken
   * tek bir ekran ağacı var, üç yüzey aynı yerde yaşıyor — stack eklemek
   * geri tuşu davranışını gereksiz karmaşıklaştırırdı.
   */
  const [mode, setMode] = useState<'login' | 'register' | 'forgot'>('login')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const passwordRef = useRef<TextInput>(null)

  useEffect(() => {
    void shouldShowLoginIntro().then(setShowIntro)
  }, [])

  async function onSubmit() {
    const normalizedEmail = email.trim().toLowerCase()
    if (!normalizedEmail || !password) {
      setError('E-posta ve parola gerekli.')
      return
    }
    setLoading(true)
    setError(null)
    const { error: signInError } = await signInWithPassword(normalizedEmail, password)
    setLoading(false)
    // Hata mesajı bilerek genel: hangi alanın yanlış olduğunu söylemek,
    // saldırgana geçerli e-posta listesi çıkarma imkânı verir.
    if (signInError) setError('Giriş başarısız. Bilgileri kontrol et.')
  }

  /**
   * Sağlayıcı ile giriş (FAZ KİMLİK-V2).
   *
   * Tarayıcı açılır; oturum, sağlayıcı `rosso://auth-callback` ile geri
   * döndüğünde `AuthProvider`'daki deep-link dinleyicisi tarafından
   * kurulur. Bu yüzden burada "başarı" beklemiyoruz — yalnız akışın
   * BAŞLAYAMADIĞI durumu bildiriyoruz.
   *
   * ⚠ `providerLoading` tarayıcı açıldıktan sonra sıfırlanıyor: kullanıcı
   * tarayıcıdan vazgeçip uygulamaya dönerse düğme sonsuza dek dönen bir
   * spinner'la kilitli kalmamalı.
   */
  async function onProviderPress(provider: AuthProviderId) {
    setProviderLoading(provider)
    setError(null)
    const { error: providerError } = await signInWithProvider(provider)
    setProviderLoading(null)
    if (providerError) setError(providerError)
  }

  if (showIntro === null) {
    return (
      <Screen>
        <View style={styles.boot} />
      </Screen>
    )
  }

  if (showIntro) {
    return <LoginIntro onDone={() => setShowIntro(false)} />
  }

  if (mode === 'register') {
    return <RegisterScreen onDone={() => setMode('login')} onBack={() => setMode('login')} />
  }

  if (mode === 'forgot') {
    return <ForgotPasswordScreen onBack={() => setMode('login')} />
  }

  return (
    <Screen>
      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
        style={styles.flex}
      >
        <ScrollView
          contentContainerStyle={styles.container}
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}
        >
          {/* Üst: marka */}
          <View style={styles.brand}>
            <Text variant="display" style={styles.wordmark}>
              Rosso
            </Text>
            <Text variant="body" color={colors.textSecondary} style={{ marginTop: space[3] }}>
              Müzik kimliğin, cebinde.
            </Text>
          </View>

          {/* Alt: form (başparmak bölgesi, §5) */}
          <View style={styles.form}>
            <AuthField
              label="E-posta"
              icon="email"
              value={email}
              onChangeText={setEmail}
              placeholder="sen@ornek.com"
              keyboardType="email-address"
              autoComplete="email"
              textContentType="emailAddress"
              editable={!loading}
              returnKeyType="next"
              onSubmitEditing={() => passwordRef.current?.focus()}
            />
            <AuthField
              ref={passwordRef}
              label="Şifre"
              icon="password"
              secure
              value={password}
              onChangeText={setPassword}
              placeholder="••••••••"
              autoComplete="password"
              textContentType="password"
              editable={!loading}
              returnKeyType="go"
              onSubmitEditing={() => void onSubmit()}
            />

            {error ? (
              // §3.1: hata accent DEĞİL, error rengi. Ekran okuyucuya duyurulur.
              <View style={styles.errorRow} accessibilityLiveRegion="polite" accessibilityRole="alert">
                <Ionicons name="alert-circle-outline" size={16} color={colors.error} />
                <Text variant="label" color={colors.error} style={{ flex: 1 }}>
                  {error}
                </Text>
              </View>
            ) : null}

            {/*
              "Şifremi unuttum" artık şifre alanının hemen altında — ait
              olduğu yerde (`apple-design` §16: kontrol, etkilediği şeyin
              yanında durur). Eskiden en altta üç ghost düğmeden biriydi
              ve parola alanından kopuktu.
            */}
            <Pressable
              onPress={() => setMode('forgot')}
              hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
              accessibilityRole="button"
              style={styles.forgotRow}
            >
              <Text variant="label" color={colors.accent}>
                Şifremi unuttum
              </Text>
            </Pressable>

            <View style={{ marginTop: space[3], gap: space[2] }}>
              <Button label="Giriş yap" onPress={() => void onSubmit()} loading={loading} />

              {/*
                Sağlayıcı girişi (KİMLİK-V2.1, 2026-08-14).

                ⚠ Bayrak kapalıyken `ProviderList` kendisi `null` döner:
                Supabase panelinde sağlayıcı açılmadan düğmeye basmak
                kullanıcıyı boş bir tarayıcı sekmesine götürürdü.
                Kod önce çıkar, sağlayıcı sonra açılır.
              */}
              <ProviderDivider />
              <ProviderList
                loadingId={providerLoading}
                onPress={(id) => void onProviderPress(id)}
              />

              <Pressable
                onPress={() => setMode('register')}
                hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
                accessibilityRole="button"
                style={styles.switchRow}
              >
                <Text variant="label" color={colors.textSecondary}>
                  Hesabın yok mu?{' '}
                </Text>
                <Text variant="label" color={colors.accent}>
                  Hesap oluştur
                </Text>
              </Pressable>
            </View>
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
    </Screen>
  )
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  boot: { flex: 1 },
  container: { flexGrow: 1, justifyContent: 'space-between', padding: space[6] },
  brand: { marginTop: space[16] },
  /** Marka adı accent alır — kimlik anı, tek vurgu (§3.1 60-30-10). */
  wordmark: { color: colors.accent, fontSize: 44 },
  form: { paddingBottom: space[8], gap: space[3] },
  errorRow: { flexDirection: 'row', alignItems: 'center', gap: space[2], marginTop: space[1] },
  /* "Şifremi unuttum" — şifre alanının altında, sağa yaslı. */
  forgotRow: { alignSelf: 'flex-end', minHeight: 32, justifyContent: 'center' },
  /* "Hesabın yok mu? Hesap oluştur" — tek satır, ortalanmış. */
  switchRow: {
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    minHeight: 44,
    marginTop: space[1],
  },
})
