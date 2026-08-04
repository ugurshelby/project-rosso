import React, { useEffect, useState } from 'react'
import {
  AccessibilityInfo,
  ActivityIndicator,
  Animated,
  Easing,
  Pressable,
  ScrollView,
  StyleSheet,
  Text as RNText,
  TextProps,
  View,
  ViewProps,
  ViewStyle,
} from 'react-native'
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context'
import { LinearGradient } from 'expo-linear-gradient'
import { Ionicons } from '@expo/vector-icons'
import {
  atmosphere,
  colors,
  fontRole,
  fontSize,
  motion,
  radius,
  shadow,
  sizing,
  space,
  surfaceGradient,
} from '@/theme/tokens'

/**
 * Ortak mobil UI primitifleri — mobil-design.md token'larına biat eder.
 *
 * Bağlayıcı kurallar burada uygulanır (ekranlar bunları yeniden yazmaz):
 * §3.2 ışık tek yönlü · §3.5 sayılar mono+tabular · §4 min 14px metin ·
 * §6 dokunma ≥44pt · §8 yalnız native-driver animasyon + reduce-motion ·
 * §10 üç durum (skeleton/boş/hata).
 */

// ── Reduce motion (§8: `AccessibilityInfo.isReduceMotionEnabled` onurlandırılır) ──

/**
 * Sistemin "hareketi azalt" ayarını okur ve DEĞİŞİMİ dinler.
 *
 * ⚠ Yalnız ilk okuma yetmez: kullanıcı ayarı uygulama açıkken değiştirebilir.
 * Dinlemezsek animasyon, kullanıcı kapattıktan sonra da oynamaya devam eder.
 */
export function useReduceMotion(): boolean {
  const [reduce, setReduce] = React.useState(false)

  useEffect(() => {
    let alive = true
    AccessibilityInfo.isReduceMotionEnabled().then((v) => {
      if (alive) setReduce(v)
    })
    const sub = AccessibilityInfo.addEventListener('reduceMotionChanged', setReduce)
    return () => {
      alive = false
      sub.remove()
    }
  }, [])

  return reduce
}

// ── Metin ──

type TextVariant = 'display' | 'title' | 'heading' | 'body' | 'label' | 'eyebrow' | 'num'

const textStyles: Record<TextVariant, object> = {
  display: {
    fontSize: fontSize['3xl'],
    fontWeight: '800',
    letterSpacing: -1,
    color: colors.textPrimary,
  },
  title: { fontSize: fontSize['2xl'], fontWeight: '700', letterSpacing: -0.5, color: colors.textPrimary },
  heading: { fontSize: fontSize.lg, fontWeight: '700', color: colors.textPrimary },
  body: { fontSize: fontSize.base, lineHeight: 24, color: colors.textPrimary },
  label: { fontSize: fontSize.sm, fontWeight: '600', color: colors.textSecondary },
  /**
   * Eyebrow — küçük üst etiket. §4: 12px YALNIZ etiket/eyebrow'da (gövde değil).
   * ⚠ `textTransform: 'uppercase'` YASAK (dashboard §4) — metin zaten büyük
   * yazılmış hâlde gelir, dönüştürme yapılmaz.
   */
  eyebrow: {
    fontSize: fontSize.xs,
    color: colors.textTertiary,
    ...fontRole.eyebrow,
  },
  /** İstatistik/metrik sayısı — mono + tabular (§3.5). Accent ALMAZ (§3.1). */
  num: {
    fontSize: fontSize.xl,
    color: colors.textPrimary,
    ...fontRole.numeric,
  },
}

export function Text({
  variant = 'body',
  style,
  color,
  ...rest
}: TextProps & { variant?: TextVariant; color?: string }) {
  return <RNText style={[textStyles[variant], color ? { color } : null, style]} {...rest} />
}

// ── Ekran kabuğu ──

/**
 * Sayfa atmosferi (§3.3): iki zayıf radyal ışık katmanı.
 *
 * RN'de gerçek `radial-gradient` yok; iki büyük, çok düşük opaklıklı yuvarlak
 * katmanla taklit edilir. `pointerEvents="none"` — dokunmayı yutmaz.
 * Bu SABİT bir yüzeydir (liste içinde değil), maliyeti tek seferliktir.
 */
function Atmosphere() {
  return (
    <View pointerEvents="none" style={StyleSheet.absoluteFill}>
      <View style={[styles.glow, styles.glowTopRight, { backgroundColor: atmosphere.primary }]} />
      <View style={[styles.glow, styles.glowMidLeft, { backgroundColor: atmosphere.secondary }]} />
    </View>
  )
}

/**
 * Ekran kabuğu — safe-area + dark zemin + atmosfer.
 * §6: safe area her zaman hesaba katılır.
 *
 * `edges` varsayılanı üst/yanlar; ALT kenar bilerek dışarıda — tab bar zaten
 * kendi safe-area boşluğunu alıyor, iki kez eklenirse çift boşluk olur.
 */
export function Screen({
  children,
  style,
  atmosphere: showAtmosphere = true,
  ...rest
}: ViewProps & { atmosphere?: boolean }) {
  return (
    <SafeAreaView style={styles.screen} edges={['top', 'left', 'right']}>
      {showAtmosphere ? <Atmosphere /> : null}
      <View style={[styles.screenInner, style]} {...rest}>
        {children}
      </View>
    </SafeAreaView>
  )
}

/** Kaydırılabilir ekran gövdesi — tab bar için alt boşluğu kendi hesaplar. */
export function ScreenScroll({
  children,
  contentStyle,
  ...rest
}: React.ComponentProps<typeof ScrollView> & { contentStyle?: ViewStyle }) {
  const insets = useSafeAreaInsets()
  return (
    <ScrollView
      showsVerticalScrollIndicator={false}
      contentContainerStyle={[
        styles.scrollContent,
        { paddingBottom: space[16] + insets.bottom },
        contentStyle,
      ]}
      {...rest}
    >
      {children}
    </ScrollView>
  )
}

// ── Kart ──

/**
 * Kart — Card-Based stil (%50). §3.2: ışık ÜSTTEN gelir (gradyan + üst şerit),
 * gölge ALTA düşer. Her yöne yayılan accent glow YASAK.
 *
 * `flat` küçük kontroller içindir (chip, input, tooltip) — dashboard §3.2:
 * "Küçük kontroller düz yüzey kalır; onlarda ışık gradyanı gürültüdür."
 */
export function Card({
  children,
  style,
  flat = false,
  ...rest
}: ViewProps & { flat?: boolean }) {
  if (flat) {
    return (
      <View style={[styles.card, styles.cardFlat, style]} {...rest}>
        {children}
      </View>
    )
  }

  return (
    <View style={[styles.card, shadow.card, style]} {...rest}>
      <LinearGradient
        colors={[...surfaceGradient.colors]}
        start={surfaceGradient.start}
        end={surfaceGradient.end}
        style={StyleSheet.absoluteFill}
        pointerEvents="none"
      />
      {/* Üstten gelen 1px ışık şeridi — web'in `inset 0 1px 0 rgba(255,255,255,.05)` karşılığı */}
      <View pointerEvents="none" style={styles.cardTopLight} />
      {children}
    </View>
  )
}

/**
 * Dokunulabilir kart — kartın kendisi bir aksiyonsa.
 * §6: dokunma hedefi ≥44pt (kart zaten büyük), basılı hâlde yalnız opacity
 * değişir (§8: yalnız `transform`/`opacity` animate edilir).
 */
export function PressableCard({
  children,
  onPress,
  style,
  accessibilityLabel,
  accessibilityHint,
}: {
  children: React.ReactNode
  onPress: () => void
  style?: ViewStyle
  accessibilityLabel?: string
  accessibilityHint?: string
}) {
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel}
      accessibilityHint={accessibilityHint}
      style={({ pressed }) => [pressed && styles.pressed]}
    >
      <Card style={style}>{children}</Card>
    </Pressable>
  )
}

// ── Bölüm başlığı ──

/**
 * Bölüm başlığı — eyebrow + isteğe bağlı "tümü" eylemi.
 * Hiyerarşi BOŞLUKLA kurulur (dashboard §6), kutu içine kutu ile değil.
 */
export function SectionHeader({
  title,
  action,
  onAction,
}: {
  title: string
  action?: string
  onAction?: () => void
}) {
  return (
    <View style={styles.sectionHeader}>
      <Text variant="eyebrow">{title}</Text>
      {action && onAction ? (
        <Pressable
          onPress={onAction}
          accessibilityRole="button"
          accessibilityLabel={`${title}: ${action}`}
          hitSlop={12}
          style={({ pressed }) => pressed && styles.pressed}
        >
          {/* Aksiyon = accent (§3.1: "ne yapabileceğini" işaretler) */}
          <Text variant="label" color={colors.accent}>
            {action}
          </Text>
        </Pressable>
      ) : null}
    </View>
  )
}

// ── Buton ──

/** Birincil buton — min 48px yükseklik, 44pt dokunma (§6). */
export function Button({
  label,
  onPress,
  loading,
  variant = 'primary',
  disabled,
  icon,
  style,
}: {
  label: string
  onPress: () => void
  loading?: boolean
  variant?: 'primary' | 'ghost' | 'danger'
  disabled?: boolean
  icon?: React.ComponentProps<typeof Ionicons>['name']
  style?: ViewStyle
}) {
  const isPrimary = variant === 'primary'
  const isDanger = variant === 'danger'
  const fg = isPrimary ? colors.accentFg : isDanger ? colors.error : colors.textPrimary

  return (
    <Pressable
      onPress={onPress}
      disabled={disabled || loading}
      accessibilityRole="button"
      accessibilityState={{ disabled: Boolean(disabled || loading), busy: Boolean(loading) }}
      style={({ pressed }) => [
        styles.button,
        isPrimary ? styles.buttonPrimary : isDanger ? styles.buttonDanger : styles.buttonGhost,
        (disabled || loading) && styles.buttonDisabled,
        pressed && styles.pressed,
        style,
      ]}
    >
      {loading ? (
        <ActivityIndicator color={fg} />
      ) : (
        <>
          {icon ? <Ionicons name={icon} size={18} color={fg} style={{ marginRight: space[2] }} /> : null}
          <RNText style={[styles.buttonLabel, { color: fg }]}>{label}</RNText>
        </>
      )}
    </Pressable>
  )
}

// ── Segmentli kontrol ──

/**
 * Segment toggle (Aylık/Yıllık, Şarkı/Sanatçı/Albüm…).
 * §3.1: aktif segment accent alır — bu bir DURUM göstergesidir, meşru.
 * §6: her segment ≥44pt dokunma hedefi.
 */
export function SegmentedControl<T extends string>({
  options,
  value,
  onChange,
  label,
}: {
  options: { value: T; label: string }[]
  value: T
  onChange: (value: T) => void
  label?: string
}) {
  return (
    <View style={styles.segment} accessibilityRole="tablist" accessibilityLabel={label}>
      {options.map((opt) => {
        const active = opt.value === value
        return (
          <Pressable
            key={opt.value}
            onPress={() => onChange(opt.value)}
            accessibilityRole="tab"
            accessibilityState={{ selected: active }}
            accessibilityLabel={opt.label}
            style={({ pressed }) => [
              styles.segmentBtn,
              active && styles.segmentBtnActive,
              pressed && styles.pressed,
            ]}
          >
            <Text
              variant="label"
              color={active ? colors.accentFg : colors.textSecondary}
              numberOfLines={1}
            >
              {opt.label}
            </Text>
          </Pressable>
        )
      })}
    </View>
  )
}

// ── İstatistik kutusu ──

/**
 * İstatistik kutusu — Bento ızgarasının yapı taşı.
 * §3.5: sayı mono + tabular. §3.1: sayı accent ALMAZ — accent yalnız
 * durum/aksiyon içindir. Bu yüzden `value` daima `textPrimary`.
 */
export function StatTile({
  value,
  label,
  hint,
  size = 'md',
  style,
}: {
  value: string
  label: string
  hint?: string
  size?: 'md' | 'lg'
  style?: ViewStyle
}) {
  return (
    <Card style={StyleSheet.flatten([styles.statTile, style])}>
      <Text
        variant="num"
        style={size === 'lg' ? styles.statValueLg : styles.statValueMd}
        numberOfLines={1}
        adjustsFontSizeToFit
        minimumFontScale={0.7}
      >
        {value}
      </Text>
      <Text variant="eyebrow" style={{ marginTop: space[1] }}>
        {label}
      </Text>
      {hint ? (
        <Text variant="label" color={colors.textTertiary} style={{ marginTop: space[1] }}>
          {hint}
        </Text>
      ) : null}
    </Card>
  )
}

// ── Oran çubuğu ──

/**
 * Yatay oran çubuğu — tür dağılımı, platform payı.
 * §3.6: kategori renkleri YALNIZ burada (bar/yüzde/tür etiketi) görünür.
 *
 * ⚠ Genişlik `flex` ile değil yüzde ile verilir; `width` animasyonu YASAK
 * (§8 layout animasyonu), ama statik `width` yüzdesi animasyon değildir.
 */
export function RatioBar({
  ratio,
  color = colors.accent,
  height = 8,
}: {
  ratio: number
  color?: string
  height?: number
}) {
  const pct = Math.max(0, Math.min(1, Number.isFinite(ratio) ? ratio : 0))
  return (
    <View style={[styles.ratioTrack, { height, borderRadius: height / 2 }]}>
      <View
        style={{
          width: `${pct * 100}%`,
          height: '100%',
          borderRadius: height / 2,
          backgroundColor: color,
        }}
      />
    </View>
  )
}

// ── Liste satırı ──

/**
 * Liste satırı — Spotify hiyerarşisi: sıra + kapak + ad + değer.
 * §6: min 56px yükseklik. §3.1: sıra numarası accent ALMAZ.
 * §9: liste içinde blur YASAK (performans) — bu yüzden düz yüzey.
 */
export function ListRow({
  index,
  leading,
  title,
  subtitle,
  value,
  valueHint,
  onPress,
  chevron,
}: {
  index?: number
  leading?: React.ReactNode
  title: string
  subtitle?: string | null
  value?: string
  valueHint?: string
  onPress?: () => void
  chevron?: boolean
}) {
  const content = (
    <View style={styles.listRow}>
      {typeof index === 'number' ? (
        // Sıra numarası: mono + tabular, accent DEĞİL (§3.1)
        <Text variant="num" style={styles.rowIndex} color={colors.textTertiary}>
          {index}
        </Text>
      ) : null}
      {leading}
      <View style={styles.rowBody}>
        <Text variant="body" numberOfLines={1}>
          {title}
        </Text>
        {subtitle ? (
          <Text variant="label" color={colors.textSecondary} numberOfLines={1} style={{ marginTop: 2 }}>
            {subtitle}
          </Text>
        ) : null}
      </View>
      {value ? (
        <View style={styles.rowValue}>
          <Text variant="num" style={styles.rowValueText}>
            {value}
          </Text>
          {valueHint ? (
            <Text variant="eyebrow" style={{ marginTop: 2, textAlign: 'right' }}>
              {valueHint}
            </Text>
          ) : null}
        </View>
      ) : null}
      {chevron ? (
        // Ok accent ALMAZ (§3.1: "ok işaretleri" listesinde açıkça yasak)
        <Ionicons name="chevron-forward" size={18} color={colors.textTertiary} />
      ) : null}
    </View>
  )

  if (!onPress) return content

  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={subtitle ? `${title}, ${subtitle}` : title}
      style={({ pressed }) => pressed && styles.pressed}
    >
      {content}
    </Pressable>
  )
}

/** Liste satırları arası hairline ayraç (dashboard §6). */
export function Divider() {
  return <View style={styles.divider} />
}

// ── Ayar satırı ──

/**
 * Ayar/gezinme satırı — ikon + başlık + açıklama + ok.
 * Ayarlar, Veri, Otomasyonlar ekranlarının omurgası (§5 "Drawer yalnız
 * ayarlar/yardım gibi ikincil linkler" kalıbının liste hâli).
 */
export function SettingRow({
  icon,
  title,
  subtitle,
  onPress,
  right,
  danger,
}: {
  icon: React.ComponentProps<typeof Ionicons>['name']
  title: string
  subtitle?: string | null
  onPress?: () => void
  right?: React.ReactNode
  danger?: boolean
}) {
  const tint = danger ? colors.error : colors.textSecondary
  const body = (
    <View style={styles.settingRow}>
      <View style={styles.settingIcon}>
        <Ionicons name={icon} size={18} color={tint} />
      </View>
      <View style={styles.rowBody}>
        <Text variant="body" color={danger ? colors.error : colors.textPrimary} numberOfLines={1}>
          {title}
        </Text>
        {subtitle ? (
          <Text variant="label" color={colors.textTertiary} numberOfLines={2} style={{ marginTop: 2 }}>
            {subtitle}
          </Text>
        ) : null}
      </View>
      {right ?? (onPress ? <Ionicons name="chevron-forward" size={18} color={colors.textTertiary} /> : null)}
    </View>
  )

  if (!onPress) return body

  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={title}
      accessibilityHint={subtitle ?? undefined}
      style={({ pressed }) => pressed && styles.pressed}
    >
      {body}
    </Pressable>
  )
}

/** Durum rozeti — bağlı/bağlı değil, açık/kapalı. §3.1: rozet bir DURUMdur. */
export function StatusPill({
  label,
  tone = 'neutral',
}: {
  label: string
  tone?: 'active' | 'neutral' | 'warning' | 'error'
}) {
  const tone_ = {
    active: { bg: colors.accentSubtle, fg: colors.accentHover },
    neutral: { bg: colors.surfaceHi, fg: colors.textSecondary },
    warning: { bg: 'rgba(245, 158, 11, 0.16)', fg: colors.warning },
    error: { bg: 'rgba(239, 68, 68, 0.16)', fg: colors.error },
  }[tone]

  return (
    <View style={[styles.pill, { backgroundColor: tone_.bg }]}>
      <Text variant="eyebrow" color={tone_.fg}>
        {label}
      </Text>
    </View>
  )
}

// ── Üç durum: skeleton · boş · hata (§10) ──

/**
 * Skeleton — §10: "Skeleton, gerçek içeriğin iskeletini taklit etmeli
 * (spinner değil)."
 *
 * Nabız animasyonu YALNIZ `opacity` üzerinden ve `useNativeDriver: true` ile
 * çalışır (§8). Reduce-motion açıksa animasyon hiç başlamaz — sabit yüzey kalır.
 */
export function Skeleton({
  width,
  height = 16,
  radius: r = radius.sm,
  style,
}: {
  width?: number | `${number}%`
  height?: number
  radius?: number
  style?: ViewStyle
}) {
  const reduceMotion = useReduceMotion()
  /**
   * `useState` başlatıcısı — `useRef(new Animated.Value(…)).current` kalıbı
   * her render'da yeni bir `Animated.Value` NESNESİ kurar (ref onu atsa da
   * kurulum maliyeti ödenir) ve ref'e render sırasında erişmek React'in
   * kurallarını çiğner. `useState` başlatıcısı yalnız ilk render'da çalışır.
   */
  const [pulse] = useState(() => new Animated.Value(0.4))

  useEffect(() => {
    if (reduceMotion) {
      pulse.setValue(0.5)
      return
    }
    const loop = Animated.loop(
      Animated.sequence([
        Animated.timing(pulse, {
          toValue: 0.75,
          duration: 700,
          easing: Easing.out(Easing.ease),
          useNativeDriver: true,
        }),
        Animated.timing(pulse, {
          toValue: 0.4,
          duration: 700,
          easing: Easing.out(Easing.ease),
          useNativeDriver: true,
        }),
      ]),
    )
    loop.start()
    return () => loop.stop()
  }, [pulse, reduceMotion])

  return (
    <Animated.View
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
      style={[
        { width: width ?? '100%', height, borderRadius: r, backgroundColor: colors.surfaceHi, opacity: pulse },
        style,
      ]}
    />
  )
}

/** Kart iskeleti — yükleme hâlinde gerçek kartın yerini tutar. */
export function SkeletonCard({ lines = 3, height }: { lines?: number; height?: number }) {
  return (
    <Card style={StyleSheet.flatten([styles.skeletonCard, height ? { height } : null])}>
      <Skeleton width="40%" height={12} />
      <Skeleton width="72%" height={24} style={{ marginTop: space[3] }} />
      {Array.from({ length: Math.max(0, lines - 2) }).map((_, i) => (
        <Skeleton key={i} width={i % 2 === 0 ? '90%' : '64%'} height={12} style={{ marginTop: space[2] }} />
      ))}
    </Card>
  )
}

/** Liste iskeleti — satır ritmini taklit eder. */
export function SkeletonList({ rows = 6 }: { rows?: number }) {
  return (
    <View>
      {Array.from({ length: rows }).map((_, i) => (
        <View key={i} style={styles.skeletonRow}>
          <Skeleton width={44} height={44} radius={radius.sm} />
          <View style={{ flex: 1, marginLeft: space[3] }}>
            <Skeleton width="62%" height={14} />
            <Skeleton width="38%" height={11} style={{ marginTop: space[2] }} />
          </View>
        </View>
      ))}
    </View>
  )
}

/**
 * Boş/hata durumu (§10). `tone` hata ise ikon `error` rengini alır —
 * §3.1: "Hata/uyarı accent DEĞİLDİR."
 */
export function EmptyState({
  title,
  body,
  icon = 'musical-notes-outline',
  tone = 'empty',
  action,
  onAction,
}: {
  title: string
  body?: string
  icon?: React.ComponentProps<typeof Ionicons>['name']
  tone?: 'empty' | 'error'
  action?: string
  onAction?: () => void
}) {
  return (
    <View style={styles.empty}>
      <View style={styles.emptyIcon}>
        <Ionicons
          name={tone === 'error' ? 'alert-circle-outline' : icon}
          size={26}
          color={tone === 'error' ? colors.error : colors.textTertiary}
        />
      </View>
      <Text variant="heading" style={{ textAlign: 'center', marginTop: space[4] }}>
        {title}
      </Text>
      {body ? (
        <Text
          variant="body"
          color={colors.textSecondary}
          style={{ textAlign: 'center', marginTop: space[2], maxWidth: 320 }}
        >
          {body}
        </Text>
      ) : null}
      {action && onAction ? (
        <Button label={action} onPress={onAction} variant="ghost" style={{ marginTop: space[5] }} />
      ) : null}
    </View>
  )
}

/**
 * "Paket hazırlanıyor" durumu — §12.4-A: paket yoksa canlı hesaba DÜŞÜLMEZ,
 * ekran bunu söyler. (Ders: 3,6 saniyelik sorguyu yedek yol diye tutmak,
 * düzeltilen yavaşlığı en kötü anda geri getirir.)
 */
export function PreparingState({ what }: { what: string }) {
  return (
    <EmptyState
      icon="hourglass-outline"
      title={`${what} hazırlanıyor`}
      body="Dinleme verin işlendikçe burada belirecek. Bu birkaç saat sürebilir."
    />
  )
}

/** Yükleniyor — yalnız tam ekran geçişlerde; liste/kartta Skeleton tercih edilir. */
export function Loading() {
  return (
    <View style={styles.empty} accessibilityRole="progressbar" accessibilityLabel="Yükleniyor">
      <ActivityIndicator color={colors.accent} size="large" />
    </View>
  )
}

// ── Yumuşak giriş ──

/**
 * İçeriğin yumuşak belirmesi — yalnız `opacity` + `translateY` (§8 native driver).
 * Reduce-motion açıksa anında görünür (animasyon yok).
 */
export function FadeIn({
  children,
  delay = 0,
  style,
}: {
  children: React.ReactNode
  delay?: number
  style?: ViewStyle
}) {
  const reduceMotion = useReduceMotion()
  // Bkz. Skeleton'daki not: `useState` başlatıcısı, `useRef(...).current` değil.
  const [progress] = useState(() => new Animated.Value(0))

  useEffect(() => {
    if (reduceMotion) {
      progress.setValue(1)
      return
    }
    const anim = Animated.timing(progress, {
      toValue: 1,
      duration: motion.base,
      delay,
      easing: Easing.out(Easing.cubic),
      useNativeDriver: true,
    })
    anim.start()
    return () => anim.stop()
  }, [progress, delay, reduceMotion])

  return (
    <Animated.View
      style={[
        {
          opacity: progress,
          transform: [{ translateY: progress.interpolate({ inputRange: [0, 1], outputRange: [8, 0] }) }],
        },
        style,
      ]}
    >
      {children}
    </Animated.View>
  )
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.bg },
  screenInner: { flex: 1 },
  scrollContent: { paddingHorizontal: space[5], paddingTop: space[4] },

  // Atmosfer (§3.3)
  glow: { position: 'absolute', borderRadius: 999 },
  glowTopRight: { width: 460, height: 420, top: -180, right: -160 },
  glowMidLeft: { width: 400, height: 380, top: 180, left: -180 },

  // Kart (§3.2)
  card: {
    backgroundColor: colors.surface,
    borderRadius: radius.lg,
    borderWidth: 1,
    borderColor: colors.border,
    padding: space[4],
    overflow: 'hidden',
  },
  cardFlat: { backgroundColor: colors.surfaceHi },
  cardTopLight: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    height: 1,
    backgroundColor: colors.litHighlight,
  },
  pressed: { opacity: 0.72 },

  sectionHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: space[3],
    minHeight: 24,
  },

  // Buton (§6)
  button: {
    minHeight: sizing.buttonHeight,
    borderRadius: radius.md,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: space[5],
    flexDirection: 'row',
  },
  buttonPrimary: { backgroundColor: colors.accent },
  buttonGhost: { backgroundColor: 'transparent', borderWidth: 1, borderColor: colors.border },
  buttonDanger: { backgroundColor: 'transparent', borderWidth: 1, borderColor: colors.error },
  buttonDisabled: { opacity: 0.5 },
  buttonLabel: { fontSize: fontSize.base, fontWeight: '700' },

  // Segment (§6: her segment ≥44pt)
  segment: {
    flexDirection: 'row',
    gap: space[2],
    padding: space[1],
    backgroundColor: colors.surface,
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: colors.border,
  },
  segmentBtn: {
    flex: 1,
    minHeight: sizing.touchTarget,
    borderRadius: radius.sm,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: space[2],
  },
  segmentBtnActive: { backgroundColor: colors.accent },

  // İstatistik
  statTile: { justifyContent: 'center' },
  statValueMd: { fontSize: fontSize['2xl'] },
  statValueLg: { fontSize: fontSize['3xl'] },

  ratioTrack: { width: '100%', backgroundColor: colors.surfaceHi, overflow: 'hidden' },

  // Liste (§6: min 56px)
  listRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: space[3],
    minHeight: sizing.listRow,
    paddingVertical: space[2],
  },
  rowIndex: { fontSize: fontSize.sm, width: 24, textAlign: 'right' },
  rowBody: { flex: 1, minWidth: 0 },
  rowValue: { alignItems: 'flex-end' },
  rowValueText: { fontSize: fontSize.sm },
  divider: { height: StyleSheet.hairlineWidth, backgroundColor: colors.border },

  // Ayar satırı
  settingRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: space[3],
    minHeight: sizing.listRow,
    paddingVertical: space[3],
  },
  settingIcon: {
    width: 36,
    height: 36,
    borderRadius: radius.sm,
    backgroundColor: colors.surfaceHi,
    alignItems: 'center',
    justifyContent: 'center',
  },

  pill: {
    paddingHorizontal: space[3],
    paddingVertical: space[1],
    borderRadius: radius.full,
    alignSelf: 'flex-start',
  },

  // Üç durum
  skeletonCard: { minHeight: 120 },
  skeletonRow: {
    flexDirection: 'row',
    alignItems: 'center',
    minHeight: sizing.listRow,
    paddingVertical: space[2],
  },
  empty: { flex: 1, alignItems: 'center', justifyContent: 'center', padding: space[6] },
  emptyIcon: {
    width: 56,
    height: 56,
    borderRadius: radius.full,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
    alignItems: 'center',
    justifyContent: 'center',
  },
})
