import React, { useRef, useState } from 'react'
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
import { colors, fontSize, radius, sizing, space } from '@/theme/tokens'

/**
 * Kayıt ekranı — web `/register` karşılığı (FAZ 8).
 *
 * ⚠ Mobilde kayıt ekranı YOKTU (2026-08-07 ölçümü): yalnız `LoginIntro` +
 *   `LoginScreen` vardı. Efendim: *"giriş kayıt şifremi unuttum kısımları
 *   olmalı."*
 *
 * §6.2: birincil eylem başparmak bölgesinde · §5: gövde ≥16px.
 */

/** Supabase varsayılanı; daha kısa şifre sunucuda reddedilir. */
const MIN_PASSWORD = 6

export function RegisterScreen({ onDone, onBack }: { onDone: () => void; onBack: () => void }) {
  const { signUpWithPassword, signInWithProvider } = useAuth()
  /** Hangi sağlayıcı düğmesi bekliyor (yalnız o düğme spinner gösterir). */
  const [providerLoading, setProviderLoading] = useState<AuthProviderId | null>(null)
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [password2, setPassword2] = useState('')
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [sent, setSent] = useState(false)
  const passwordRef = useRef<TextInput>(null)
  const password2Ref = useRef<TextInput>(null)

  async function onSubmit() {
    const normalized = email.trim().toLowerCase()

    if (!normalized || !password) {
      setError('Email and password are required.')
      return
    }
    if (password.length < MIN_PASSWORD) {
      setError(`Password must be at least ${MIN_PASSWORD} characters.`)
      return
    }
    if (password !== password2) {
      setError('Passwords do not match.')
      return
    }

    setLoading(true)
    setError(null)
    const res = await signUpWithPassword(normalized, password)
    setLoading(false)

    if (res.error) {
      // ⚠ Sunucu mesajı OLDUĞU GİBİ gösterilmiyor: "bu e-posta zaten kayıtlı"
      //   gibi yanıtlar saldırgana geçerli hesap listesi çıkarma imkânı verir
      //   (LoginScreen'deki aynı gerekçe).
      setError('Could not finish sign-up. Check your details and try again.')
      return
    }

    if (res.needsConfirmation) {
      // E-posta doğrulaması açık → oturum henüz yok, kullanıcıyı bilgilendir.
      setSent(true)
      return
    }

    onDone()
  }

  /**
   * Sağlayıcı ile kayıt/giriş — girişteki akışın aynısı (KİMLİK-V2.1).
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

  if (sent) {
    return (
      <Screen>
        <View style={styles.doneWrap}>
          <View style={styles.doneIcon}>
            <Ionicons name="mail-outline" size={26} color={colors.accent} />
          </View>
          <Text variant="heading" style={styles.doneTitle}>
            Kutunu kontrol et
          </Text>
          <Text variant="body" color={colors.textSecondary} style={styles.doneBody}>
            We sent a confirmation link to {email.trim().toLowerCase()}.
            After you tap it, you can sign in here.
          </Text>
          <Button label="Back to sign in" onPress={onBack} style={styles.doneAction} />
        </View>
      </Screen>
    )
  }

  return (
    <Screen>
      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
        style={styles.flex}
      >
        <ScrollView
          contentContainerStyle={styles.content}
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}
        >
          <View style={styles.head}>
            <Text variant="eyebrow">Join Rosso</Text>
            <Text variant="display" style={styles.title}>
              Create account
            </Text>
            <Text variant="body" color={colors.textSecondary}>
              Let your listening history become an identity.
            </Text>
          </View>

          <View style={styles.form}>
            <AuthField
              label="Email"
              icon="email"
              value={email}
              onChangeText={setEmail}
              placeholder="you@example.com"
              keyboardType="email-address"
              autoComplete="email"
              textContentType="emailAddress"
              editable={!loading}
              returnKeyType="next"
              onSubmitEditing={() => passwordRef.current?.focus()}
            />

            <AuthField
              ref={passwordRef}
              label="Password"
              icon="password"
              secure
              value={password}
              onChangeText={setPassword}
              placeholder={`At least ${MIN_PASSWORD} characters`}
              // `newPassword`: parola yöneticisi ÖNERİ üretsin, eskisini doldurmasın.
              textContentType="newPassword"
              editable={!loading}
              returnKeyType="next"
              onSubmitEditing={() => password2Ref.current?.focus()}
            />

            <AuthField
              ref={password2Ref}
              label="Password (again)"
              icon="password"
              secure
              value={password2}
              onChangeText={setPassword2}
              placeholder="••••••••"
              textContentType="newPassword"
              editable={!loading}
              returnKeyType="go"
              onSubmitEditing={() => void onSubmit()}
            />

            {error ? (
              <Text variant="label" color={colors.error} accessibilityLiveRegion="polite">
                {error}
              </Text>
            ) : null}
          </View>

          {/* Birincil eylem alt bölgede (§6.2 başparmak) */}
          <View style={styles.actions}>
            <Button label="Create account" onPress={() => void onSubmit()} loading={loading} />

            {/*
              🔴 2026-08-14 denetimi: bu öbek kayıt ekranında HİÇ YOKTU —
              yalnız girişte vardı. Web'de her iki sayfada da var.
              Mobil anayasa §0: eksik section = eksik iş.

              Sağlayıcıyla "kayıt" ve "giriş" tek akıştır: Supabase hesap
              yoksa oluşturur, varsa girer. Bu yüzden aynı düğmeler.
            */}
            <ProviderDivider />
            <ProviderList
              loadingId={providerLoading}
              onPress={(id) => void onProviderPress(id)}
            />

            <Pressable
              onPress={onBack}
              hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
              accessibilityRole="button"
              style={styles.switchRow}
            >
              <Text variant="label" color={colors.textSecondary}>
                Already have an account?{' '}
              </Text>
              <Text variant="label" color={colors.accent}>
                Sign in
              </Text>
            </Pressable>
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
    </Screen>
  )
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  content: { flexGrow: 1, paddingHorizontal: space[5], paddingTop: space[10] },
  head: { gap: space[2] },
  title: { marginTop: space[1] },
  form: { marginTop: space[8], gap: space[3] },
  input: {
    minHeight: sizing.buttonHeight,
    paddingHorizontal: space[4],
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.surface,
    color: colors.textPrimary,
    fontSize: fontSize.base,
  },
  actions: { marginTop: 'auto', paddingBottom: space[8], gap: space[2] },
  /* "Zaten hesabın var mı? Giriş yap" — tek satır, ortalanmış. */
  switchRow: {
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    minHeight: 44,
    marginTop: space[1],
  },

  doneWrap: { flex: 1, alignItems: 'center', justifyContent: 'center', padding: space[6] },
  doneIcon: {
    width: 56,
    height: 56,
    borderRadius: radius.full,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
    alignItems: 'center',
    justifyContent: 'center',
  },
  doneTitle: { marginTop: space[4] },
  doneBody: { marginTop: space[2], textAlign: 'center' },
  doneAction: { marginTop: space[6], alignSelf: 'stretch' },
})
