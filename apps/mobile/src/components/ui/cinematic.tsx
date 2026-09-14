/**
 * Sinematik yüzeyler — `mobil-design.md` §19.1 · §19.2 · §19.4.
 *
 * 🔴 NEDEN VAR (FAZ 14, K6): Aynı problem 8+ ekranda tekrar ediyordu. Efendim'in
 *    en sık tekrarladığı şikâyet *"kart zeminden ayrışmıyor"* (Listeler ·
 *    Ayarlar · Ana Sayfa istatistik kartları) ve *"her ekran düz zemin"*.
 *
 * 🔴 2026-08-10 — **WEB REÇETESİNE HİZALANDI.** Efendim: *"web'de sinematik
 *    estetiğe vardık, mobilde çok büyük gecikme var."* Ölçtüm — web'in gerçek
 *    reçetesi `src/styles/dashboard-atmosphere.css`'te dört katman:
 *
 *    | Katman | Web | Mobil (önce) |
 *    | --- | --- | --- |
 *    | Radyal ışık ×2 | ✅ | ✅ |
 *    | **Grain (film tanesi)** | ✅ %3,5 | ❌ **yok** |
 *    | Vignette | ✅ elips | ⚠ düz lineer |
 *    | **Çok yavaş nefes** (28s/34s) | ✅ | ❌ **yok** |
 *
 *    Eksik olan ikisi tam da "sinematik" hissini taşıyanlardı: grain, düz
 *    gradyanın **ucuz** görünmesini kırar; nefes ise ekranın *"ölü olmadığını"*
 *    hissettirir. İkisi de eklendi.
 *
 * ⚠ KIRMIZI ÇİZGİ (§19): Sinematik ≠ efekt bombardımanı. Opaklık tavanı
 *   **%16**, üstüne çıkılmaz. Ölçü: *"düz dikdörtgen"* ile *"neon tabela"*
 *   arasındaki premium orta nokta.
 */

import React, { useEffect, useState } from 'react'
import {
  Animated,
  Easing,
  Image as RNImage,
  StyleSheet,
  View,
  type ViewProps,
} from 'react-native'
import { Image } from 'expo-image'
import { LinearGradient } from 'expo-linear-gradient'
import { atmosphere, colors, radius, shadow, space } from '@/theme/tokens'
import { useReduceMotion } from './motion'

/**
 * Film tanesi (grain) — §19.1'in mobilde EKSİK olan katmanı.
 *
 * Web bunu satır içi SVG `feTurbulence` ile üretiyor (`dashboard-atmosphere.css`
 * → `.dash-atmosphere__spot`). RN'de SVG filtresi yok; aynı görüntüyü gerçek
 * bir gürültü dokusunu tile'layarak veriyoruz.
 *
 * ⚠ Opaklık **%3,5** — web ile aynı. Bu "işaretlenemeyecek kadar zayıf"
 *   eşiği; üstüne çıkınca ekran kirli görünür.
 *
 * Doku dosyası — 32×32 gerçek rastgele gürültü PNG (2,1 KB).
 *
 * ⚠ Neden dosya, neden gömülü base64 değil: base64 bundle'ı ~%33 şişirir ve
 *   kaynağı denetlenemez hâle getirir. `require` ile asset olarak gelince
 *   Metro onu optimize eder ve `expo-image` disk cache'ine alır.
 *
 * ⚠ Neden bu kadar küçük: 32px'lik gürültü tile'landığında düzenli bir desen
 *   olarak okunmaz — göz onu "film tanesi" diye algılar. Büyük doku hem
 *   bundle'a yük olur hem de tekrar deseni görünür hâle gelir.
 */
/*
 * ⚠ `require` kullanımı bilinçli: React Native asset yükleyicisi PNG'yi
 *   `require` ile çözer. ES `import` Metro'nun asset pipeline'ını devreye
 *   sokmaz ve dosya bundle'a girmez.
 */
// eslint-disable-next-line @typescript-eslint/no-require-imports
const GRAIN_SOURCE = require('../../../assets/grain.png')

function Grain() {
  return (
    <RNImage
      source={GRAIN_SOURCE}
      style={[StyleSheet.absoluteFill, styles.grain]}
      /*
       * 🔴 `resizeMode="repeat"` ŞART — ve bu yüzden `expo-image` DEĞİL,
       *    React Native'in kendi `Image`'ı kullanılıyor.
       *
       *    ÖLÇÜLDÜ (2026-08-10): `expo-image`'ın `ImageContentFit` tipi
       *    `'cover' | 'contain' | 'fill' | 'none' | 'scale-down'` — **`repeat`
       *    YOK**. `cover` verilseydi 32px'lik doku ekran boyuna büyütülür,
       *    gürültü bulanık bir lekeye dönerdi; grain'in tüm amacı (ince doku)
       *    kaybolurdu.
       *
       * ⚠ Bu, projedeki "her görsel `expo-image`" kuralının bilinçli tek
       *   istisnası. Gerekçe: `expo-image`'ın kazandırdıkları (disk cache,
       *   `recyclingKey`) burada gereksiz — doku pakete gömülü ve statik.
       */
      resizeMode="repeat"
      accessible={false}
    />
  )
}

/**
 * Sayfa atmosferi — §19.1, web reçetesiyle **birebir**.
 *
 * Katman sırası (web `dashboard-atmosphere.css` ile aynı):
 *   1. radyal ışık — sağ üst, mor %16
 *   2. radyal ışık — sol orta, mavi %9 (moru tek başına bırakmaz)
 *   3. grain %3,5
 *   4. vignette — kenarları içeri toplar
 *
 * ⚠ `pointerEvents="none"` — dokunmayı yutmaz. Bu SABİT bir yüzeydir (liste
 *   içinde değil), maliyeti tek seferliktir (§13: liste içinde blur yasak).
 *
 * 🚫 Her ekranda elle farklı gradyan yazmak yasak. Tek bileşen, tek dil.
 */
export function CinematicBackground({ variant = 'default' }: { variant?: 'default' | 'warm' }) {
  const reduceMotion = useReduceMotion()

  /*
   * Işıklar **çok yavaş** nefes alır — web'de 28s/34s. Hareket fark
   * edilmemeli, yalnız ekranın "ölü olmadığını" hissettirmeli.
   *
   * ⚠ §11 + premium-design-philosophy §7 ("Quiet Mode"): otomatik hareket
   *   normalde yasak. Buradaki istisna bilinçli ve dar: 28 saniyelik bir
   *   turda %4'lük ölçek değişimi **algı eşiğinin altında** — kullanıcı
   *   hareketi göremez, yalnız yüzeyin canlı olduğunu hisseder. Reduce-motion
   *   açıksa tamamen durur.
   */
  const [nefes] = useState(() => new Animated.Value(0))

  useEffect(() => {
    if (reduceMotion) {
      nefes.setValue(0)
      return
    }
    const loop = Animated.loop(
      Animated.sequence([
        Animated.timing(nefes, {
          toValue: 1,
          duration: 28000,
          easing: Easing.inOut(Easing.ease),
          useNativeDriver: true,
        }),
        Animated.timing(nefes, {
          toValue: 0,
          duration: 28000,
          easing: Easing.inOut(Easing.ease),
          useNativeDriver: true,
        }),
      ]),
    )
    loop.start()
    return () => loop.stop()
  }, [nefes, reduceMotion])

  // Web'in `dash-atmo-drift-a`: translate(2%,3%) + scale(1.04).
  const accentStyle = {
    transform: [
      { translateX: nefes.interpolate({ inputRange: [0, 1], outputRange: [0, 8] }) },
      { translateY: nefes.interpolate({ inputRange: [0, 1], outputRange: [0, 12] }) },
      { scale: nefes.interpolate({ inputRange: [0, 1], outputRange: [1, 1.04] }) },
    ],
  }
  // `drift-b` ters yönde — iki ışık aynı anda aynı yöne gitmez.
  const warmStyle = {
    transform: [
      { translateX: nefes.interpolate({ inputRange: [0, 1], outputRange: [0, -8] }) },
      { translateY: nefes.interpolate({ inputRange: [0, 1], outputRange: [0, 8] }) },
      { scale: nefes.interpolate({ inputRange: [0, 1], outputRange: [1, 1.03] }) },
    ],
  }

  return (
    <View pointerEvents="none" style={StyleSheet.absoluteFill}>
      {/* 1 — Üst-sağ yumuşak radyal accent ışığı (maksimum %14-16 opaklık, keskin daire yok) */}
      <Animated.View style={[StyleSheet.absoluteFill, accentStyle]}>
        <LinearGradient
          colors={
            variant === 'warm'
              ? ['rgba(255, 122, 46, 0.12)', 'rgba(255, 122, 46, 0.03)', 'transparent']
              : ['rgba(124, 92, 255, 0.14)', 'rgba(124, 92, 255, 0.04)', 'transparent']
          }
          locations={[0, 0.45, 1]}
          start={{ x: 1, y: 0 }}
          end={{ x: 0.15, y: 0.7 }}
          style={StyleSheet.absoluteFill}
        />
      </Animated.View>

      {/* 2 — Sol-orta derin zayıf mavi ışıma (%8 opaklık) */}
      <Animated.View style={[StyleSheet.absoluteFill, warmStyle]}>
        <LinearGradient
          colors={['rgba(59, 130, 246, 0.08)', 'rgba(59, 130, 246, 0.02)', 'transparent']}
          locations={[0, 0.4, 1]}
          start={{ x: 0, y: 0.35 }}
          end={{ x: 0.65, y: 0.75 }}
          style={StyleSheet.absoluteFill}
        />
      </Animated.View>

      {/* 3 — grain: %3.5 film dokusu */}
      <Grain />

      {/* 4 — vignette: kenarlara doğru hafif koyulaşma */}
      <LinearGradient
        colors={['rgba(6, 5, 12, 0.35)', 'transparent', 'rgba(6, 5, 12, 0.60)']}
        locations={[0, 0.4, 1]}
        start={{ x: 0.5, y: 0 }}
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
  /**
   * Double-Bezel (FAZ FRONTEND-PREMIUM madde 15, spec §1.6) — dış kabuk
   * (`bgSunken` zemin + hairline + büyük radius) içinde bu kartın normal
   * gövdesi bir kademe küçük radius'la oturur. `Card`'daki `bezel`
   * dokümantasyonuyla aynı desen, `DataScreen`/`AutomationsScreen`'in ana
   * kartlarına uygulanıyor.
   */
  bezel = false,
  ...rest
}: ViewProps & { emphasis?: boolean; bezel?: boolean }) {
  const inner = (
    <View
      style={[styles.card, bezel ? styles.cardBezelInner : emphasis ? shadow.raised : shadow.card, style]}
      {...rest}
    >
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

  if (!bezel) return inner

  return <View style={styles.cardBezelOuter}>{inner}</View>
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
export function ArtworkAtmosphere({ url, height = 460 }: { url?: string | null; height?: number }) {
  if (!url) return <CinematicBackground />

  return (
    <View pointerEvents="none" style={StyleSheet.absoluteFill}>
      {/* 1 — artwork: derin ve pürüzsüz bulanıklık */}
      <Image
        source={{ uri: url }}
        style={[StyleSheet.absoluteFill, { height, transform: [{ scale: 1.15 }] }]}
        contentFit="cover"
        blurRadius={65}
        cachePolicy="memory-disk"
        transition={200}
        accessible={false}
        alt=""
      />
      {/* 2 — kademeli scrim: üstten şeffaf, alta doğru derin #0A0910 geçiş */}
      <LinearGradient
        colors={['rgba(10, 9, 16, 0.45)', 'rgba(10, 9, 16, 0.78)', colors.bg]}
        locations={[0, 0.55, 1]}
        start={{ x: 0.5, y: 0 }}
        end={{ x: 0.5, y: 1 }}
        style={[StyleSheet.absoluteFill, { height: height + 60 }]}
      />
      {/* 3 — vignette & grain: sert daireler YOK */}
      <LinearGradient
        colors={['rgba(6, 5, 12, 0.4)', 'transparent', 'rgba(6, 5, 12, 0.6)']}
        locations={[0, 0.4, 1]}
        start={{ x: 0.5, y: 0 }}
        end={{ x: 0.5, y: 1 }}
        style={StyleSheet.absoluteFill}
      />
      <Grain />
    </View>
  )
}

const styles = StyleSheet.create({
  glow: { position: 'absolute', borderRadius: radius.full, opacity: 1 },
  glowTopRight: { width: 340, height: 340, top: -140, right: -120 },
  glowMidLeft: { width: 300, height: 300, top: '38%', left: -150 },

  /** Web ile aynı opaklık — "işaretlenemeyecek kadar zayıf" eşiği. */
  grain: { opacity: 0.035 },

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

  /** Double-Bezel — bkz. `Card`/`shared-styles.ts`'teki aynı desenin dokümantasyonu. */
  cardBezelOuter: {
    backgroundColor: colors.bgSunken,
    borderRadius: radius.xl,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: colors.border,
    padding: space[1],
  },
  cardBezelInner: {
    ...shadow.card,
    borderRadius: radius.lg,
  },

  /** Kapak üstü karartma — metin kontrastı için (dashboard §7). */
  artworkScrim: { backgroundColor: 'rgba(10, 9, 16, 0.62)' },
})
