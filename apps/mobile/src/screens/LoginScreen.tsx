import React, { useEffect, useRef, useState } from 'react'
import {
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  StyleSheet,
  TextInput,
  View,
} from 'react-native'
import { Ionicons } from '@expo/vector-icons'
import { Button, Screen, Text } from '@/components/ui'
import { useAuth, type AuthProviderId } from '@/lib/auth'
import { colors, fontSize, radius, sizing, space } from '@/theme/tokens'
import { LoginIntro, shouldShowLoginIntro } from './LoginIntro'
import { RegisterScreen } from './RegisterScreen'
import { ForgotPasswordScreen } from './ForgotPasswordScreen'

/**
 * Sağlayıcı listesi — web'deki `src/lib/auth/providers.ts` ile AYNI küme.
 * (Spotify bilinçli olarak yok; gerekçe web'deki dosyanın başlığında.)
 */
const MOBILE_AUTH_PROVIDERS: { id: AuthProviderId; label: string }[] = [
  { id: 'google', label: 'Google' },
  { id: 'apple', label: 'Apple' },
]

/**
 * Sağlayıcı düğmeleri gösterilsin mi?
 *
 * ⚠ Expo'da istemciye inen env değişkenleri `EXPO_PUBLIC_` önekli olmak
 * ZORUNDA — öneksiz olanlar bundle'a hiç girmez ve değer `undefined`
 * kalırdı (sessiz kırık). Web'deki `NEXT_PUBLIC_AUTH_PROVIDERS_ENABLED`
 * ile aynı işi görür, adı platformun kuralına uyar.
 *
 * Modül seviyesinde okunuyor: değer çalışma zamanında değişmiyor,
 * her render'da yeniden hesaplamak gereksiz.
 */
const PROVIDERS_ENABLED =
  process.env.EXPO_PUBLIC_AUTH_PROVIDERS_ENABLED?.trim().toLowerCase() === 'true'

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
            <TextInput
              style={styles.input}
              placeholder="E-posta"
              placeholderTextColor={colors.textTertiary}
              value={email}
              onChangeText={setEmail}
              autoCapitalize="none"
              autoCorrect={false}
              keyboardType="email-address"
              autoComplete="email"
              textContentType="emailAddress"
              editable={!loading}
              returnKeyType="next"
              onSubmitEditing={() => passwordRef.current?.focus()}
              accessibilityLabel="E-posta adresi"
            />
            <TextInput
              ref={passwordRef}
              style={styles.input}
              placeholder="Parola"
              placeholderTextColor={colors.textTertiary}
              value={password}
              onChangeText={setPassword}
              secureTextEntry
              autoComplete="password"
              textContentType="password"
              editable={!loading}
              returnKeyType="go"
              onSubmitEditing={() => void onSubmit()}
              accessibilityLabel="Parola"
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

            <View style={{ marginTop: space[3], gap: space[2] }}>
              <Button label="Giriş yap" onPress={() => void onSubmit()} loading={loading} />

              {/*
                Sağlayıcı girişi (FAZ KİMLİK-V2, 2026-08-13).

                ⚠ `AUTH_PROVIDERS_ENABLED` kapalıyken hiç gösterilmez:
                Supabase panelinde sağlayıcı açılmadan düğmeye basmak
                kullanıcıyı boş bir tarayıcı sekmesine götürürdü.
                Kod önce çıkar, sağlayıcı sonra açılır.

                `variant="ghost"`: sayfadaki tek dolgulu (accent) eylem
                parola girişidir — mobil-design.md §15 "tek accent CTA".
              */}
              {PROVIDERS_ENABLED
                ? MOBILE_AUTH_PROVIDERS.map((p) => (
                    <Button
                      key={p.id}
                      label={`${p.label} ile devam et`}
                      variant="ghost"
                      onPress={() => void onProviderPress(p.id)}
                      loading={providerLoading === p.id}
                    />
                  ))
                : null}

              <Button
                label="Hesap oluştur"
                variant="ghost"
                onPress={() => setMode('register')}
              />
              <Button
                label="Parolamı unuttum"
                variant="ghost"
                onPress={() => setMode('forgot')}
              />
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
  input: {
    minHeight: sizing.buttonHeight,
    backgroundColor: colors.surface,
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: colors.border,
    paddingHorizontal: space[4],
    fontSize: fontSize.base,
    color: colors.textPrimary,
  },
  errorRow: { flexDirection: 'row', alignItems: 'center', gap: space[2], marginTop: space[1] },
})
