import React, { useState } from 'react'
import { KeyboardAvoidingView, Platform, ScrollView, StyleSheet, TextInput, View } from 'react-native'
import { Ionicons } from '@expo/vector-icons'
import { Button, Screen, Text } from '@/components/ui'
import { useAuth } from '@/lib/auth'
import { colors, fontSize, radius, sizing, space } from '@/theme/tokens'

/**
 * Şifremi unuttum — web `/forgot-password` karşılığı (FAZ 8).
 *
 * ⚠ Sıfırlama bağlantısı WEB'e gider (`/update-password`): mobilde derin
 *   link işleyicisi henüz YOK (mobil-design.md §14). İşleyici eklendiği gün
 *   `rosso://` dönüşü açılabilir; şimdilik web hem çalışır hem güvenli.
 */
export function ForgotPasswordScreen({ onBack }: { onBack: () => void }) {
  const { sendPasswordReset } = useAuth()
  const [email, setEmail] = useState('')
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [sent, setSent] = useState(false)

  async function onSubmit() {
    const normalized = email.trim().toLowerCase()
    if (!normalized) {
      setError('E-posta gerekli.')
      return
    }

    setLoading(true)
    setError(null)
    const res = await sendPasswordReset(normalized)
    setLoading(false)

    if (res.error) {
      setError('Bağlantı gönderilemedi. Tekrar dene.')
      return
    }
    // ⚠ Adres kayıtlı OLMASA DA aynı ekran gösterilir — "bu e-posta bizde yok"
    //   demek, saldırgana geçerli hesap listesi çıkarma imkânı verirdi.
    setSent(true)
  }

  if (sent) {
    return (
      <Screen>
        <View style={styles.doneWrap}>
          <View style={styles.doneIcon}>
            <Ionicons name="mail-outline" size={26} color={colors.accent} />
          </View>
          <Text variant="heading" style={styles.doneTitle}>
            Bağlantı gönderildi
          </Text>
          <Text variant="body" color={colors.textSecondary} style={styles.doneBody}>
            Bu adres kayıtlıysa sıfırlama bağlantısını gönderdik. Bağlantı
            tarayıcıda açılır; şifreni değiştirdikten sonra buradan giriş yap.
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
            <Text variant="eyebrow">Parolanı mı unuttun?</Text>
            <Text variant="display" style={styles.title}>
              Sıfırla
            </Text>
            <Text variant="body" color={colors.textSecondary}>
              E-posta adresine bir sıfırlama bağlantısı gönderelim.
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
              returnKeyType="go"
              onSubmitEditing={() => void onSubmit()}
              accessibilityLabel="E-posta"
            />

            {error ? (
              <Text variant="label" color={colors.error} accessibilityLiveRegion="polite">
                {error}
              </Text>
            ) : null}
          </View>

          <View style={styles.actions}>
            <Button label="Bağlantı gönder" onPress={() => void onSubmit()} loading={loading} />
            <Button label="Girişe dön" variant="ghost" onPress={onBack} />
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
