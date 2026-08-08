// Expo Metro yapılandırması.
// apps/mobile bilinçli olarak kök workspace'e EKLENMEDİ (React Native ile
// Next.js'in node_modules'ta çakışmaması + web build'ine sıfır etki için).
// Bu yüzden Metro'yu YALNIZ kendi klasörüne kilitliyoruz — kök node_modules'a
// bakmasın (yoksa yanlış React/metro sürümü çeker).
const { getDefaultConfig } = require('expo/metro-config')

const config = getDefaultConfig(__dirname)

module.exports = config
