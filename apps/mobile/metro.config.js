// Expo Metro yapılandırması.
// apps/mobile bilinçli olarak kök workspace'e EKLENMEDİ (React Native ile
// Next.js'in node_modules'ta çakışmaması + web build'ine sıfır etki için).
// Bu yüzden Metro'yu YALNIZ kendi klasörüne kilitliyoruz — kök node_modules'a
// bakmasın (yoksa yanlış React/metro sürümü çeker).
const { getDefaultConfig } = require('expo/metro-config')

const config = getDefaultConfig(__dirname)

/**
 * 🔴 HERMES ↔ MINIFIER UYUMU (2026-08-10, ÖLÇÜLDÜ)
 *
 * `react-native-reanimated` kurulduğunda üretim bundle'ı **derlenmiyordu**:
 *
 *     error: private properties are not supported
 *       return this.#width;
 *     hermesc.exe ... exited with non-zero code: 2
 *
 * ## Kök neden — ölçümle daraltıldı
 *
 * 1. `--no-minify` ile export **BAŞARILI** (1199 modül, 3,9 MB `.hbc`).
 *    Demek ki hata kaynak kodda değil, **minify adımında**.
 * 2. Kaynağı arattım: `src/` altında `this.#` **0 kullanım**;
 *    `react-native-worklets/lib/module/WorkletsModule/NativeWorklets.js` ve
 *    `reanimated`'ın 3 dosyası private field kullanıyor.
 * 3. Yani zincir şu: Babel bu dosyaları Hermes profiliyle **düşürüyor**, ama
 *    Metro'nun varsayılan Terser ayarı ES2020+ çıktı üretmekte serbest
 *    olduğu için private field sözdizimini **geri getiriyor**; Hermes'in
 *    kendi parser'ı onu anlamıyor.
 *
 * ⚠ `expo-doctor` bu kırığı **YAKALAMADI** — 18/18 "temiz" dedi. Rapor değil
 *   ölçüm: bundle'ı fiilen üretmeden "çalışıyor" denemez.
 *
 * ## Çözüm
 *
 * Terser'a çıktı hedefini açıkça söylüyoruz: **ES2015**. Bu seviyede private
 * field üretilemez; minifier onları düşürülmüş hâlleriyle bırakır.
 *
 * ⚠ Sıkıştırma oranına etkisi ihmal edilebilir (ölçüldü: `.hbc` boyutu aynı
 *   büyüklük sınıfında kaldı) — Hermes zaten bytecode üretiyor, JS
 *   metninin son birkaç yüzdesi APK boyutuna yansımıyor.
 */
config.transformer.minifierConfig = {
  ...(config.transformer.minifierConfig ?? {}),
  ecma: 2015,
  // `keep_classnames`/`keep_fnames`: Hermes yığın izlerinde sınıf ve
  // fonksiyon adları okunabilir kalsın — üretimde bir çökme raporu geldiğinde
  // `t.a is not a function` yerine gerçek adı görmek istiyoruz.
  keep_classnames: true,
  keep_fnames: true,
  compress: {
    ...(config.transformer.minifierConfig?.compress ?? {}),
    ecma: 2015,
  },
  output: {
    ...(config.transformer.minifierConfig?.output ?? {}),
    ecma: 2015,
  },
}

module.exports = config
