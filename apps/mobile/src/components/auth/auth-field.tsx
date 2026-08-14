import React, { forwardRef, useState } from 'react'
import { Pressable, StyleSheet, TextInput, View } from 'react-native'
import { Ionicons } from '@expo/vector-icons'
import { Text } from '@/components/ui'
import { colors, fontSize, radius, sizing, space } from '@/theme/tokens'

/**
 * Kimlik ekranlarının ORTAK alan bileşeni (mobil) — KİMLİK-V2.1, 2026-08-14.
 *
 * Web'deki `src/components/auth/auth-field.tsx`'in aynası: aynı ikon dili,
 * aynı göz düğmesi, aynı odak davranışı. Efendim'in şartı: *"hem web hem
 * mobil için sabit aynı standart giriş kayıt doğrulama ekranları."*
 *
 * ─── Neden ikon alanın içinde ───────────────────────────────────────────
 * Efendim şablondaki ikonlu alanları beğendi. İşlevsel gerekçe: ikon alanın
 * ne beklediğini etikete bakmadan söyler ve dört ekranda aynı dili kurar
 * (`apple-design` §16.4 Familiarity).
 *
 * ─── Odak halkası neden KAPTA ───────────────────────────────────────────
 * Halka input'un kendisinde olsaydı ikon dışarıda kalır, alan iki parçaya
 * bölünmüş görünürdü. RN'de `:focus-within` yok, bu yüzden odak durumu
 * `onFocus`/`onBlur` ile elle tutuluyor.
 */

type FieldIcon = 'email' | 'password' | 'name'

const ICON: Record<FieldIcon, React.ComponentProps<typeof Ionicons>['name']> = {
  email: 'at-outline',
  password: 'lock-closed-outline',
  name: 'person-outline',
}

interface AuthFieldProps {
  label: string
  icon: FieldIcon
  value: string
  onChangeText: (v: string) => void
  placeholder?: string
  /** Şifre alanı mı — göz düğmesi yalnız burada çıkar. */
  secure?: boolean
  editable?: boolean
  keyboardType?: React.ComponentProps<typeof TextInput>['keyboardType']
  autoComplete?: React.ComponentProps<typeof TextInput>['autoComplete']
  textContentType?: React.ComponentProps<typeof TextInput>['textContentType']
  returnKeyType?: React.ComponentProps<typeof TextInput>['returnKeyType']
  onSubmitEditing?: () => void
  autoCapitalize?: React.ComponentProps<typeof TextInput>['autoCapitalize']
}

export const AuthField = forwardRef<TextInput, AuthFieldProps>(function AuthField(
  {
    label,
    icon,
    value,
    onChangeText,
    placeholder,
    secure,
    editable = true,
    keyboardType,
    autoComplete,
    textContentType,
    returnKeyType,
    onSubmitEditing,
    autoCapitalize = 'none',
  },
  ref
) {
  const [focused, setFocused] = useState(false)
  const [visible, setVisible] = useState(false)

  return (
    <View style={styles.field}>
      <Text variant="label" color={colors.textSecondary}>
        {label}
      </Text>

      <View style={[styles.shell, focused && styles.shellFocused]}>
        <Ionicons
          name={ICON[icon]}
          size={18}
          color={focused ? colors.textSecondary : colors.textTertiary}
        />

        <TextInput
          ref={ref}
          style={styles.input}
          value={value}
          onChangeText={onChangeText}
          placeholder={placeholder}
          placeholderTextColor={colors.textTertiary}
          // `visible` açıkken maskeleme kalkar — göz düğmesinin işi bu.
          secureTextEntry={secure && !visible}
          editable={editable}
          keyboardType={keyboardType}
          autoComplete={autoComplete}
          textContentType={textContentType}
          returnKeyType={returnKeyType}
          onSubmitEditing={onSubmitEditing}
          autoCapitalize={autoCapitalize}
          autoCorrect={false}
          onFocus={() => setFocused(true)}
          onBlur={() => setFocused(false)}
          accessibilityLabel={label}
        />

        {secure ? (
          <Pressable
            onPress={() => setVisible((v) => !v)}
            // §6.2: görünmez 44pt dokunma alanı — ikon 18px ama hedef büyük.
            hitSlop={{ top: 12, bottom: 12, left: 12, right: 12 }}
            accessibilityRole="button"
            accessibilityState={{ selected: visible }}
            accessibilityLabel={visible ? 'Şifreyi gizle' : 'Şifreyi göster'}
          >
            <Ionicons
              name={visible ? 'eye-off-outline' : 'eye-outline'}
              size={18}
              color={colors.textTertiary}
            />
          </Pressable>
        ) : null}
      </View>
    </View>
  )
})

const styles = StyleSheet.create({
  field: { gap: space[2] },
  shell: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: space[3],
    minHeight: sizing.buttonHeight,
    paddingHorizontal: space[4],
    backgroundColor: colors.bgSunken,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radius.md,
  },
  /* Odakta accent kenarlık — web'deki `:focus-within` karşılığı. */
  shellFocused: {
    borderColor: colors.accent,
    backgroundColor: colors.surface,
  },
  input: {
    flex: 1,
    minWidth: 0,
    // §5: gövde ≥16px — mobilde 16'nın altı iOS'ta otomatik yakınlaştırma tetikler.
    fontSize: fontSize.base,
    color: colors.textPrimary,
    // RN'de dikey hizayı kap yönetiyor; input'un kendi dolgusu olmamalı.
    paddingVertical: space[3],
  },
})
