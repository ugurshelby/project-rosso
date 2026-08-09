import React from 'react'
import { StyleSheet, View } from 'react-native'
import { Button, Text } from '@/components/ui'
import type { Phase } from '@/lib/phase'
import { openWeb } from '@/lib/web-base'
import { colors, space } from '@/theme/tokens'

function describeLock(
  required: Phase,
  partialPhase4: boolean,
): { text: string; cta: string; path: string } {
  if (required <= 2) {
    return {
      text: 'Bu bölüm Spotify hesabını bağlayınca açılır.',
      cta: 'Spotify’ı bağla',
      path: '/settings',
    }
  }
  if (required === 3) {
    return {
      text:
        'Bu bölüm dinleme geçmişin işlendikten sonra açılır. Spotify’dan indirdiğin ' +
        '“Streaming History” dosyasını yükleyebilirsin.',
      cta: 'Dosyamı yükle',
      path: '/data',
    }
  }
  return {
    text: partialPhase4
      ? 'Neredeyse tamam — bu bölüm için ikinci dosyan da gerekiyor.'
      : 'Bu bölüm “Account Data” ve “Technical Log” dosyalarının ikisi birden işlendiğinde açılır.',
    cta: 'Dosyalarımı yükle',
    path: '/data',
  }
}

export function PhaseLockedScreen({
  title,
  requiredPhase,
  currentPhase,
  partialPhase4 = false,
}: {
  title: string
  requiredPhase: Phase
  currentPhase: Phase
  partialPhase4?: boolean
}) {
  const { text, cta, path } = describeLock(requiredPhase, partialPhase4)

  return (
    <View style={styles.wrap}>
      <Text variant="eyebrow" color={colors.textTertiary}>Henüz açılmadı</Text>
      <Text variant="display" style={styles.title} adjustsFontSizeToFit minimumFontScale={0.6} numberOfLines={2}>
        {title}
      </Text>
      <Text variant="body" color={colors.textSecondary} style={styles.body}>{text}</Text>
      {/* ⚠ FAZ 10.2: CTA eskiden `webBase` yoksa TAMAMEN GİZLENİYORDU. Bu §7'ye
          aykırı — kilitli yüzey gizlenmez, mühürlü gösterilir. Artık düğme her
          zaman durur; adres tanımsızsa `openWeb()` sebebi dürüstçe söyler. */}
      <Button label={cta} onPress={() => void openWeb(path)} style={styles.cta} />
      <Text variant="eyebrow" color={colors.textTertiary} style={styles.meta}>
        Şu an {currentPhase}. aşamadasın · bu bölüm {requiredPhase}. aşamada açılıyor
      </Text>
    </View>
  )
}

const styles = StyleSheet.create({
  wrap: {
    flex: 1,
    paddingHorizontal: space[5],
    paddingTop: space[8],
    gap: space[3],
  },
  title: { marginTop: space[1] },
  body: { marginTop: space[2], lineHeight: 22 },
  cta: { marginTop: space[4], alignSelf: 'flex-start' },
  meta: { marginTop: space[6] },
})
