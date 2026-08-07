import React, { useRef, useState } from 'react'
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
import { useAuth } from '@/lib/auth'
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
  const { signUpWithPassword } = useAuth()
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
            <Text variant="eyebrow">Rosso'ya katıl</Text>
            <Text variant="display" style={styles.title}>
              Hesap oluştur
            </Text>
            <Text variant="body" color={colors.textSecondary}>
              Müzik geçmişin bir kimliğe dönüşsün.
            </Text>
          </View>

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
              textContentType="emailAddress"
              returnKeyType="next"
              onSubmitEditing={() => passwordRef.current?.focus()}
              accessibilityLabel="E-posta"
            />

            <TextInput
              ref={passwordRef}
              style={styles.input}
              placeholder="Parola"
              placeholderTextColor={colors.textTertiary}
              value={password}
              onChangeText={setPassword}
              secureTextEntry
              autoCapitalize="none"
              // `newPassword`: parola yöneticisi ÖNERİ üretsin, eskisini doldurmasın.
              textContentType="newPassword"
              returnKeyType="next"
              onSubmitEditing={() => password2Ref.current?.focus()}
              accessibilityLabel="Parola"
            />

            <TextInput
              ref={password2Ref}
              style={styles.input}
              placeholder="Parola (tekrar)"
              placeholderTextColor={colors.textTertiary}
              value={password2}
              onChangeText={setPassword2}
              secureTextEntry
              autoCapitalize="none"
              textContentType="newPassword"
              returnKeyType="go"
              onSubmitEditing={() => void onSubmit()}
              accessibilityLabel="Parola tekrar"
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
            <Button label="Zaten hesabım var" variant="ghost" onPress={onBack} />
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
