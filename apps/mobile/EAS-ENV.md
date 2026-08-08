# EAS Build — Env Değişkenleri (Supabase)

> **Neden bu dosya var:** APK'nın açılışta çökmesinin (2026-07-27 "girince atıyor")
> kök nedeni buydu. `apps/mobile/.env` dosyası **git-ignore ediliyor**, dolayısıyla
> EAS build sunucusuna GİTMİYOR. `EXPO_PUBLIC_*` değişkenleri build zamanında JS'e
> gömülür; EAS'ta tanımlı değillerse `SUPABASE_URL=''` olur ve `createClient('','')`
> import anında `supabaseUrl is required` fırlatır → uygulama açılışta çöker.
>
> **Çözüm:** Değerleri EAS'ın kendi env store'una bir kez tanımla. Git'e girmez,
> her build otomatik çeker. (Supabase anon key public bir anahtardır — web'de de
> tarayıcıya gönderilir, RLS/RPC korur; gerçek sır değil. Yine de EAS store,
> "sırlar .env.local'de" disiplinine uygun tek temiz yol.)

---

## Kurulum (Efendim, bir kez — `apps/mobile` içinden)

`eas env:create` interaktif login ister; agent tetikleyemez, Efendim çalıştırır.

> ⚠ **PowerShell:** aşağıdaki `\` satır-devamı BASH sözdizimidir; PowerShell'de
> "Missing expression after unary operator '--'" hatası verir. PowerShell'de her
> komutu **TEK SATIRDA** yaz (`\` ve satır sonlarını kaldır). Git Bash'te `\`
> sorunsuz. (Efendim 2026-07-27'de bu hataya düştü.)

```bash
# apps/mobile içinde:
npx eas-cli login          # ugurshelby (parola = .env.local Rosso parolası)

# ⚠ Değerler bu dosyaya YAZILMADI (repo'ya sır-benzeri değer girmesin — EAS store
# seçmemizin sebebi bu). Gerçek değerler apps/mobile/.env'de (git-ignore).
# <URL> ve <ANON_KEY>'i oradan kopyala:

# URL:
npx eas-cli env:create --name EXPO_PUBLIC_SUPABASE_URL \
  --value "<EXPO_PUBLIC_SUPABASE_URL — .env'den>" \
  --visibility plaintext \
  --environment production --environment preview --environment development

# Anon key (public anahtar):
npx eas-cli env:create --name EXPO_PUBLIC_SUPABASE_ANON_KEY \
  --value "<EXPO_PUBLIC_SUPABASE_ANON_KEY — .env'den>" \
  --visibility plaintext \
  --environment production --environment preview --environment development
```

```bash
# Web adresi (2026-08-05 eklendi — AŞAĞIDAKİ UYARIYI OKU):
npx eas-cli env:create --name EXPO_PUBLIC_WEB_BASE \
  --value "https://<rosso'nun GERÇEK production adresi>" \
  --visibility plaintext \
  --environment production --environment preview --environment development
```

> 🔴 **`EXPO_PUBLIC_WEB_BASE` neden eklendi (2026-08-05):** Ayarlar ekranındaki
> web bağlantıları `SettingsScreen.tsx`'te `'https://rosso.app'` diye **koda
> gömülüydü ve o domain bize ait değil** — ölçüldü: `rosso.app/privacy` İtalyan
> "Ema Health S.r.l. / Easyblood" şirketinin gizlilik metnini açıyor, `/help`
> 404. Kullanıcı "Gizlilik politikası"na dokununca başka bir şirketin hukuki
> metnini okuyordu.
>
> Kod artık env'den okuyor; **tanımlı değilse bağlantılar hiç açılmaz** (yanlış
> siteye götürmektense hiç götürmemek doğru — kullanıcı açıklayıcı uyarı görür).
> Bu değişken tanımlanana kadar Ayarlar'daki dış bağlantılar çalışmaz; bu
> bilinçli bir tercih, hata değil.

> Not: CLI sürümüne göre bayrak `--environment` çoğul kabul etmezse her ortam için
> komutu ayrı çalıştır (production, preview, development). `preview` profili APK
> build'idir (eas.json) — asıl gereken odur; diğer ikisi ileride lazım olur.
> `--visibility plaintext` çünkü anon key public; gizli olsaydı `secret` olurdu.

**Doğrulama:**
```bash
npx eas-cli env:list --environment preview
# → EXPO_PUBLIC_SUPABASE_URL ve EXPO_PUBLIC_SUPABASE_ANON_KEY görünmeli
```

## Sonra: yeniden build

```bash
# apps/mobile içinde:
npx eas-cli build --platform android --profile preview
```

- Build bitince link: `https://expo.dev/accounts/ugurshelby/projects/rosso-mobile/builds/<ID>`
- "Install and run on an emulator?" → **NO** (bu makinede adb yok, zararsız hata).
- Telefona kur, aç → artık açılışta çökmez (env gömülü).

## Neden env store, eas.json değil?

`eas.json`'a düz metin `env` bloğu da işe yarardı ama anon key repo'ya girerdi
(disipline aykırı). EAS store değerleri sunucuda tutar, git temiz kalır.
