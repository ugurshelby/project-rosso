# Rosso Mobil (V1)

React Native + Expo (managed). Hedef: Android APK, fiziksel cihazda test.

> ⚠ Bu paket kök `workspaces`'e **bilinçli eklenmedi** — React Native ile
> Next.js'in `node_modules`'ta çakışmaması ve web build'ine sıfır etki için.
> Kendi izole `node_modules`'ı var. Web tarafını asla etkilemez.

## Kurulum

```bash
cd apps/mobile
npm install
```

## Ortam değişkenleri

`apps/mobile/.env` (git'te değil):

```
EXPO_PUBLIC_SUPABASE_URL=...      # web'in NEXT_PUBLIC_SUPABASE_URL ile AYNI
EXPO_PUBLIC_SUPABASE_ANON_KEY=... # web'in anon key ile AYNI
```

Aynı Supabase projesi — web ve mobil tek veri kaynağı (karar-8).

## Geliştirme (Expo Go ile hızlı test)

```bash
cd apps/mobile
npm start          # QR kod → telefonda Expo Go ile aç
```

Kök dizinden: `npm run mobile`

## APK çıktısı (fiziksel cihaz)

**Yol 1 — EAS Build (bulut, önerilen, hesap gerekir):**
```bash
cd apps/mobile
npx eas-cli login          # Expo hesabı (ücretsiz)
npx eas-cli build --platform android --profile preview
# Tamamlanınca indirilebilir .apk linki verir
```

**Yol 2 — Yerel build (Android SDK + JDK kurulu olmalı):**
```bash
cd apps/mobile
npx expo run:android       # bağlı cihaza/emülatöre kurar
```

`eas.json` `preview` profili APK üretir (AAB değil) — doğrudan cihaza yüklenebilir.

## Mimari

- **Auth:** Supabase, session `expo-secure-store`'da (keychain/keystore).
- **Veri:** web ile aynı RPC'ler (`list_recaps`, `get_journey_years`, …),
  TanStack Query ile cache'li (offline'da son veri).
- **Tema:** `src/theme/tokens.ts` — web palet token'larından (Amber Dark).
- **Navigasyon:** Bottom nav, 5 sekme (design.md §5 sınırı):
  Ana Sayfa · Zevkin · Recap · Keşif(+Mesajlar) · Profil.

Tasarım anayasası: `docs/design/katmanlar/mobil-design.md` (bağlayıcı).
