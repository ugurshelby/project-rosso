import React from 'react'
import { StyleSheet, View } from 'react-native'
import { Ionicons } from '@expo/vector-icons'
import { Button, Text } from '@/components/ui'
import { colors, radius, space } from '@/theme/tokens'

/**
 * Global hata sınırı.
 *
 * ⚠ NEDEN GEREKLİ (2026-08-04 denetimi): React'te render sırasında fırlatılan
 * bir hata yakalanmazsa **tüm ağaç sökülür**. Geliştirmede kırmızı ekran
 * görürsün; RELEASE APK'da kullanıcı BOŞ BEYAZ EKRAN görür ve uygulamayı
 * kapatmaktan başka yapabileceği bir şey yoktur. Bir ekrandaki beklenmedik
 * veri (null gelen alan, bozuk paket payload'ı) bütün uygulamayı öldürür.
 *
 * Sınır burada: hata yakalanır, kullanıcıya anlaşılır bir ekran gösterilir ve
 * "tekrar dene" ile ağaç yeniden kurulur.
 *
 * `componentDidCatch` bilerek sessiz: bu sürümde uzak hata toplama (Sentry vb.)
 * yok. Bağlandığında raporlama TEK yerden — burada — eklenir.
 */

interface Props {
  children: React.ReactNode
}

interface State {
  error: Error | null
}

export class ErrorBoundary extends React.Component<Props, State> {
  state: State = { error: null }

  static getDerivedStateFromError(error: Error): State {
    return { error }
  }

  handleReset = () => {
    this.setState({ error: null })
  }

  render() {
    const { error } = this.state
    if (!error) return this.props.children

    return (
      <View style={styles.root}>
        <View style={styles.iconWrap}>
          <Ionicons name="alert-circle-outline" size={28} color={colors.error} />
        </View>

        <Text variant="heading" style={styles.title}>
          Bir şeyler ters gitti
        </Text>
        <Text variant="body" color={colors.textSecondary} style={styles.body}>
          Beklenmedik bir hata oluştu. Tekrar denemek uygulamayı yeniden
          yükleyecek; verilerin kaybolmaz.
        </Text>

        {/*
          Hata metni geliştirmede görünür, release'de gizli: kullanıcıya yığın
          izi göstermek hem anlamsız hem de iç yapıyı sızdırır.
        */}
        {__DEV__ ? (
          <Text variant="eyebrow" style={styles.detail} numberOfLines={6}>
            {error.message}
          </Text>
        ) : null}

        <Button label="Tekrar dene" onPress={this.handleReset} style={styles.action} />
      </View>
    )
  }
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
    backgroundColor: colors.bg,
    alignItems: 'center',
    justifyContent: 'center',
    padding: space[6],
  },
  iconWrap: {
    width: 56,
    height: 56,
    borderRadius: radius.full,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
    alignItems: 'center',
    justifyContent: 'center',
  },
  title: { marginTop: space[4], textAlign: 'center' },
  body: { marginTop: space[2], textAlign: 'center', maxWidth: 320 },
  detail: { marginTop: space[4], textAlign: 'center', maxWidth: 320 },
  action: { marginTop: space[6], alignSelf: 'stretch' },
})
