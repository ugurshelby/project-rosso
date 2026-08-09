/**
 * Sinematik yüzeyler — `mobil-design.md` §19.1 · §19.2 · §19.4.
 *
 * 🔴 NEDEN VAR (FAZ 14, K6): Aynı problem 8+ ekranda tekrar ediyordu. Efendim'in
 *    en sık tekrarladığı şikâyet *"kart zeminden ayrışmıyor"* (Listeler ·
 *    Ayarlar · Ana Sayfa istatistik kartları) ve *"her ekran düz zemin"*.
 *    Tek tek düzeltmek hem israf, hem de zamanla **birbirinden kopan**
 *    implementasyonlar üretir (§19.5 ortak bileşen sözleşmesi).
 *
 * ⚠ KIRMIZI ÇİZGİ (§19): Sinematik ≠ efekt bombardımanı. Her yere glow
 *   eklemek bunu **neon gaming UI**'a çevirir — Efendim'in açıkça reddettiği
 *   şey. Ölçü: *"düz dikdörtgen"* ile *"neon tabela"* arasındaki premium orta
 *   nokta. Opaklık tavanı **%16**, üstüne çıkılmaz.
 */

import React from 'react'
import { StyleSheet, View, type ViewProps } from 'react-native'
import { Image } from 'expo-image'
import { LinearGradient } from 'expo-linear-gradient'
import { atmosphere, colors, radius, shadow, space } from '@/theme/tokens'

/**
 * Sayfa atmosferi — §19.1.
 *
 * Web'de `DashboardShell` → `.dash-atmosphere` her sayfaya iki radyal ışık +
 * vignette veriyor. RN'de gerçek `radial-gradient` yok; iki büyük, çok düşük
 * opaklıklı yuvarlak katman + kenar koyulaşması ile yaklaşılır.
 *
 * ⚠ `pointerEvents="none"` — dokunmayı yutmaz. Bu SABİT bir yüzeydir (liste
 *   içinde değil), maliyeti tek seferliktir (§13: liste içinde blur yasak).
 *
 * 🚫 Her ekranda elle farklı gradyan yazmak yasak. Tek bileşen, tek dil.
 */
export function CinematicBackground({ variant = 'default' }: { variant?: 'default' | 'warm' }) {
  return (
    <View pointerEvents="none" style={StyleSheet.absoluteFill}>
      <View
        style={[
          styles.glow,
          styles.glowTopRight,
          { backgroundColor: variant === 'warm' ? WARM_PRIMARY : atmosphere.primary },
        ]}
      />
      <View
        style={[styles.glow, styles.glowMidLeft, { backgroundColor: atmosphere.secondary }]}
      />
      {/* Vignette: kenarlarda hafif koyulaşma — merkezi öne çıkarır.
          Üstten değil ALTTAN, çünkü içerik yukarıdan aşağı akıyor ve alt
          kenarda tab bar'a doğru yumuşak bir kapanış istiyoruz. */}
      <LinearGradient
        colors={['transparent', 'rgba(6,5,12,0.55)']}
        start={{ x: 0.5, y: 0.55 }}
        end={{ x: 0.5, y: 1 }}
        style={StyleSheet.absoluteFill}
      />
    </View>
  )
}

/** Sıcak varyant — Recap/Journey gibi anlatı yüzeylerinde. Tavan yine %16. */
const WARM_PRIMARY = 'rgba(255, 122, 46, 0.10)'

/**
 * Zeminden ayrışan kart — §19.2.
 *
 * `Card` zaten üst ışık + gölge veriyor; `CinematicCard` bunu bir kademe
 * yukarı taşır: **daha belirgin üst kenar ışığı + daha derin gölge**. Amaç
 * kartın "zemine yapışmış dikdörtgen" değil, "zeminin üstünde duran yüzey"
 * gibi okunması.
 *
 * ⚠ Ayrışma **renk koyulaştırarak** değil, **ışık + gölge + kenarlık**
 *   üçlüsüyle sağlanır (§19.2). Kart zeminini karartmak kontrastı düşürür,
 *   metni okunaksız yapar.
 *
 * 🚫 Her yöne yayılan accent glow YASAK — ucuz görünmenin bir numaralı sebebi.
 */
export function CinematicCard({
  children,
  style,
  /** Yoğun varyant: hero kartları için biraz daha güçlü ışık. */
  emphasis = false,
  ...rest
}: ViewProps & { emphasis?: boolean }) {
  return (
    <View style={[styles.card, emphasis ? shadow.raised : shadow.card, style]} {...rest}>
      <LinearGradient
        colors={
          emphasis
            ? ['rgba(255,255,255,0.075)', 'rgba(255,255,255,0.012)']
            : ['rgba(255,255,255,0.05)', 'rgba(255,255,255,0.008)']
        }
        start={{ x: 0.15, y: 0 }}
        end={{ x: 0.85, y: 1 }}
        style={StyleSheet.absoluteFill}
        pointerEvents="none"
      />
      {/* Işığın değdiği üst kenar — 1px şerit (§19.2 reçetesi). */}
      <View
        pointerEvents="none"
        style={[styles.topLight, emphasis && styles.topLightStrong]}
      />
      {children}
    </View>
  )
}

/**
 * Artwork-driven atmosfer — §19.4. Detay sayfalarının zemini.
 *
 * Playlist · Şarkı · Sanatçı · Albüm detaylarında zemin **içeriğin kapağından**
 * türer: kapağın bulanık büyük kopyası arka plan olur, üstüne koyu scrim
 * gelir, içerik en üstte durur.
 *
 * ⚠ Düz `backgroundColor` değiştirmek bu DEĞİLDİR (§19.4). Kapak görselinin
 *   kendisi bulanık zemin olur — web'deki yaklaşımın aynısı.
 *
 * 🔴 KATMAN SIRASI (§19.3, ölçülmüş hata): scrim **koruduğunun ALTINDA** durur.
 *    RN'de sonraki kardeş üstte boyanır; scrim'i içerikten sonra koymak,
 *    korumak istediği sahneyi bastırır (`journey-hero.tsx` bu hatayı yapmıştı).
 *
 *    1. artwork → 2. scrim → 3. atmosfer → 4. içerik
 *
 * ⚠ Kapak yoksa bileşen **hiçbir şey çizmez** ve `CinematicBackground`
 *   devreye girer — boş bulanık kutu bırakmaz.
 */
export function ArtworkAtmosphere({ url, height = 420 }: { url?: string | null; height?: number }) {
  if (!url) return <CinematicBackground />

  return (
    <View pointerEvents="none" style={StyleSheet.absoluteFill}>
      {/* 1 — artwork */}
      <Image
        source={{ uri: url }}
        style={[StyleSheet.absoluteFill, { height }]}
        contentFit="cover"
        /* `blurRadius` yerine expo-image'ın kendi bulanıklığı: native tarafta
           işlenir, JS köprüsünü meşgul etmez (§13 performans). */
        blurRadius={40}
        cachePolicy="memory-disk"
        transition={200}
        accessible={false}
      />
      {/* 2 — scrim: artwork'ün ÜSTÜNDE, içeriğin ALTINDA */}
      <View style={[StyleSheet.absoluteFill, styles.artworkScrim]} />
      {/* Kapaktan sayfa zeminine yumuşak geçiş — sert kesim olmasın */}
      <LinearGradient
        colors={['transparent', colors.bg]}
        start={{ x: 0.5, y: 0 }}
        end={{ x: 0.5, y: 1 }}
        style={[StyleSheet.absoluteFill, { height }]}
      />
      {/* 3 — atmosfer ışığı */}
      <View style={[styles.glow, styles.glowTopRight, { backgroundColor: atmosphere.primary }]} />
    </View>
  )
}

const styles = StyleSheet.create({
  glow: { position: 'absolute', borderRadius: radius.full, opacity: 1 },
  glowTopRight: { width: 340, height: 340, top: -140, right: -120 },
  glowMidLeft: { width: 300, height: 300, top: '38%', left: -150 },

  card: {
    backgroundColor: colors.surface,
    borderRadius: radius.lg,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: colors.border,
    padding: space[4],
    overflow: 'hidden',
  },
  topLight: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    height: 1,
    backgroundColor: colors.litHighlight,
  },
  topLightStrong: { backgroundColor: colors.litHighlightStrong },

  /** Kapak üstü karartma — metin kontrastı için (dashboard §7). */
  artworkScrim: { backgroundColor: 'rgba(10, 9, 16, 0.62)' },
})
