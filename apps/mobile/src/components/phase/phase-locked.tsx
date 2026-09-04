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
      text: 'This section opens once you connect your Spotify account.',
      cta: 'Connect Spotify',
      path: '/settings',
    }
  }
  if (required === 3) {
    return {
      text:
        'This section opens after your listening history is processed. You can upload the ' +
        'You can upload the “Streaming History” file you downloaded from Spotify.',
      cta: 'Upload my file',
      path: '/data',
    }
  }
  return {
    text: partialPhase4
      ? 'Almost there — this section also needs your second file.'
      : 'This section opens once both the “Account Data” and “Technical Log” files have been processed.',
    cta: 'Upload my files',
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
      <Text variant="eyebrow" color={colors.textTertiary}>Not open yet</Text>
      <Text variant="display" style={styles.title} adjustsFontSizeToFit minimumFontScale={0.6} numberOfLines={2}>
        {title}
      </Text>
      <Text variant="body" color={colors.textSecondary} style={styles.body}>{text}</Text>
      {/* ⚠ FAZ 10.2: CTA eskiden `webBase` yoksa TAMAMEN GİZLENİYORDU. Bu §7'ye
          aykırı — kilitli yüzey gizlenmez, mühürlü gösterilir. Artık düğme her
          zaman durur; adres tanımsızsa `openWeb()` sebebi dürüstçe söyler. */}
      <Button label={cta} onPress={() => void openWeb(path)} style={styles.cta} />
      <Text variant="eyebrow" color={colors.textTertiary} style={styles.meta}>
        {"You're on phase"} {currentPhase} {"· this section opens in phase"} {requiredPhase}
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
