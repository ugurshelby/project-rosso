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
      setError('E-posta ve parola gerekli.')
      return
    }
    if (password.length < MIN_PASSWORD) {
      setError(`Parola en az ${MIN_PASSWORD} karakter olmalı.`)
      return
    }
    if (password !== password2) {
      setError('Parolalar eşleşmiyor.')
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
      setError('Kayıt tamamlanamadı. Bilgileri kontrol edip tekrar dene.')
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
            {email.trim().toLowerCase()} adresine bir doğrulama bağlantısı gönderdik.
            Bağlantıya dokunduktan sonra buradan giriş yapabilirsin.
          </Text>
          <Button label="Girişe dön" onPress={onBack} style={styles.doneAction} />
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
            <Text variant="eyebrow">Rosso&rsquo;ya katıl</Text>
            <Text variant="display" style={styles.title}>
              Hesap oluştur
            </Text>
            <Text variant="body" color={colors.textSecondary}>
              Müzik geçmişin bir kimliğe dönüşsün.
            </Text>
          </View>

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
              placeholder={`En az ${MIN_PASSWORD} karakter`}
              // `newPassword`: parola yöneticisi ÖNERİ üretsin, eskisini doldurmasın.
              textContentType="newPassword"
              editable={!loading}
              returnKeyType="next"
              onSubmitEditing={() => password2Ref.current?.focus()}
            />

            <AuthField
              ref={password2Ref}
              label="Şifre (tekrar)"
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
            <Button label="Hesap oluştur" onPress={() => void onSubmit()} loading={loading} />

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
                Zaten hesabın var mı?{' '}
              </Text>
              <Text variant="label" color={colors.accent}>
                Giriş yap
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
