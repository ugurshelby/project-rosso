# APK İndirme Linki Nasıl Alınır

> Uygulama **build'e hazır** — config, prebuild, bundle hepsi doğrulandı.
> APK link'i almak Expo hesabınla bir kez giriş gerektiriyor (kimlik senin,
> bu yüzden bu adımı sen çalıştırıyorsun). ~10-15 dk sürer, çoğu bekleme.

## En kolay yol — EAS Build (bulut, ücretsiz)

Bilgisayarında, proje kökünden:

```bash
cd apps/mobile

# 1) Expo hesabına gir (ücretsiz — yoksa expo.dev'den 1 dk'da aç)
npx eas-cli login

# 2) APK build başlat (buluta gönderir, senin makinede Android SDK gerekmez)
npx eas-cli build --platform android --profile preview
```

- İlk çalıştırmada "create project?" sorarsa **Yes** (otomatik `projectId` üretir).
- Keystore sorarsa **"Generate new keystore" → Yes** (EAS yönetir, dert etme).
- Build kuyruğa girer, bitince terminalde **indirilebilir bir link** verir:
  `https://expo.dev/artifacts/eas/....apk`

## APK'yı telefona kurma

1. O linki **telefonunun tarayıcısında** aç → `.apk` iner.
2. İndirilenler'den dosyaya dokun → "Bilinmeyen kaynaklara izin ver" çıkarsa aç.
3. Kurulur, açılır. `.env`'deki Supabase hesabınla (holocraft) giriş yap.

## Alternatif — anında test (APK'sız, en hızlı)

Kurulum beklemeden görmek istersen:

```bash
cd apps/mobile
npm start
```

Telefonuna **Expo Go** (Play Store, ücretsiz) kur → terminaldeki QR kodu Expo Go
ile tara → uygulama anında telefonunda açılır. (Kalıcı APK değil ama akışı test
etmek için birebir.)

## Neden ben (Jarvis) doğrudan link üretemiyorum

EAS build, **senin Expo hesabına giriş** ister (OAuth/kimlik) — bunu senin
adına yapamam (güvenlik). Ayrıca bu makinede Android SDK kurulu değil, yani
yerel `.apk` de üretemiyorum. Yukarıdaki `eas login` + `eas build` iki komutu
tek seferde link'i verir; gerisi hazır.

## Hazır olan (doğrulandı)

- ✅ `eas.json` preview profili → **APK** çıktısı (AAB değil, doğrudan kurulur)
- ✅ `app.json` android paketi `com.rosso.mobile`, dark tema
- ✅ `expo prebuild` native dizini üretti (build sunucuda patlamaz)
- ✅ Metro bundle 949 modül · expo-doctor 18/18 · type-check temiz
