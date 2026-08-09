/**
 * Babel yapılandırması.
 *
 * 🔴 NEDEN VAR (2026-08-10): Bu dosya **yoktu**. Expo varsayılan preset'i
 *    zaten çalışıyordu, ama `react-native-reanimated` kurulduğunda bir
 *    zorunluluk doğdu:
 *
 *    Reanimated 4, animasyon gövdelerini UI thread'de koşturmak için
 *    **worklet** dönüşümü yapar. Bu dönüşümü yapan Babel plugin'i kayıtlı
 *    değilse kod DERLENİR, uygulama AÇILIR — ama animasyonlar sessizce
 *    çalışmaz ya da "Reanimated 2 failed to create a worklet" ile çöker.
 *    Yani hata derleme zamanında değil, **kullanıcının elinde** görünür.
 *
 * ⚠ Plugin **listenin SONUNDA** olmalı (Reanimated dokümanı). Önüne başka
 *   plugin girerse dönüşüm eksik uygulanır.
 *
 * ⚠ Reanimated 4'te plugin adı `react-native-worklets/plugin` — eski
 *   `react-native-reanimated/plugin` DEĞİL. Bu, `expo-doctor`'ın uyardığı
 *   `react-native-worklets` peer bağımlılığıyla aynı paket.
 */
module.exports = function (api) {
  api.cache(true)
  return {
    presets: ['babel-preset-expo'],
    plugins: ['react-native-worklets/plugin'],
  }
}
