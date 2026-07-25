import React, { useState } from 'react'
import { KeyboardAvoidingView, Platform, StyleSheet, TextInput, View } from 'react-native'
import { Button, Screen, Text } from '@/components/ui'
import { useAuth } from '@/lib/auth'
import { colors, fontSize, radius, sizing, space } from '@/theme/tokens'

/**
 * Giriş ekranı — sade, başparmak bölgesinde aksiyon (design.md §5).
 * V1: e-posta + parola (Spotify OAuth deep-link sonraki faz).
 */
export function LoginScreen() {
  const { signInWithPassword } = useAuth()
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)

  async function onSubmit() {
    if (!email || !password) {
      setError('E-posta ve parola gerekli.')
      return
    }
    setLoading(true)
    setError(null)
    const { error } = await signInWithPassword(email, password)
    setLoading(false)
    if (error) setError('Giriş başarısız. Bilgileri kontrol et.')
  }

  return (
    <Screen>
      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
        style={styles.container}
      >
        {/* Üst: marka — sade */}
        <View style={styles.brand}>
          <Text variant="display" style={{ color: colors.accent }}>
            Rosso
          </Text>
          <Text variant="body" color={colors.textSecondary} style={{ marginTop: space[2] }}>
            Müzik kimliğin, cebinde.
          </Text>
        </View>

        {/* Alt: form (başparmak bölgesi) */}
        <View style={styles.form}>
          <TextInput
            style={styles.input}
            placeholder="E-posta"
            placeholderTextColor={colors.textTertiary}
            value={email}
            onChangeText={setEmail}
            autoCapitalize="none"
            keyboardType="email-address"
            autoComplete="email"
            editable={!loading}
          />
          <TextInput
            style={styles.input}
            placeholder="Parola"
            placeholderTextColor={colors.textTertiary}
            value={password}
            onChangeText={setPassword}
            secureTextEntry
            autoComplete="password"
            editable={!loading}
          />
          {error ? (
            <Text variant="label" color={colors.error} style={{ marginTop: space[1] }}>
              {error}
            </Text>
          ) : null}
          <View style={{ marginTop: space[3] }}>
            <Button label="Giriş yap" onPress={onSubmit} loading={loading} />
          </View>
        </View>
      </KeyboardAvoidingView>
    </Screen>
  )
}

const styles = StyleSheet.create({
  container: { flex: 1, justifyContent: 'space-between', padding: space[6] },
  brand: { marginTop: space[16] },
  form: { paddingBottom: space[8], gap: space[3] },
  input: {
    minHeight: sizing.buttonHeight,
    backgroundColor: colors.bgElevated,
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: colors.border,
    paddingHorizontal: space[4],
    fontSize: fontSize.base,
    color: colors.textPrimary,
  },
})
