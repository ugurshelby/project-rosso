# KİMLİK-V2 kurulumu — Efendim'in manuel işleri

> **Kod tarafı tamamen bitti** (2026-08-13). Google + Apple ile giriş
> web ve mobilde hazır, test edilmiş, canlıya çıkmış durumda —
> ama **kapalı**. Aşağıdaki adımlar tamamlanınca açılır.
>
> Bu adımlar yalnızca panelden yapılabilir (Supabase/Google/Apple
> hesap sahibi yetkisi gerekir), bu yüzden Efendim'e bırakıldı.

---

## Sıra önemli

Bayrağı **en son** açın. Sağlayıcı Supabase'de tanımlı değilken düğme
görünürse kullanıcı "Unsupported provider" hata sayfasına düşer.

---

## 1) Google — Google Cloud Console

1. https://console.cloud.google.com → proje seç (veya yeni oluştur)
2. **APIs & Services → OAuth consent screen**
   - User Type: **External**
   - App name: `Rosso`
   - Support email + Developer contact: kendi e-postanız
   - Scopes: varsayılan (`email`, `profile`, `openid`) — ek scope YOK
3. **APIs & Services → Credentials → Create Credentials → OAuth client ID**
   - Application type: **Web application**
   - Authorized redirect URIs — **tam olarak** şunu ekleyin:
     ```
     https://<SUPABASE-PROJE-REF>.supabase.co/auth/v1/callback
     ```
     > ⚠ Bu adres **Supabase'in** adresidir, Rosso'nun değil. Proje
     > ref'ini Supabase panelinde Settings → API'de görürsünüz.
4. Çıkan **Client ID** ve **Client Secret**'ı not alın

## 2) Apple — Apple Developer

> Apple Developer Program üyeliği gerekiyor (yıllık ücretli).
> **App Store kuralı:** iOS uygulamasında Google girişi sunuluyorsa
> Sign in with Apple da sunulmak ZORUNDA. Mobil yayına çıkacaksa bu
> adım atlanamaz.

1. https://developer.apple.com/account → **Certificates, IDs & Profiles**
2. **Identifiers → App ID** (`com.rosso.mobile`) → Sign in with Apple: ✔
3. **Identifiers → Services ID** oluştur (ör. `com.rosso.web`)
   - Sign in with Apple → Configure
   - Return URLs:
     ```
     https://<SUPABASE-PROJE-REF>.supabase.co/auth/v1/callback
     ```
4. **Keys → yeni key** → Sign in with Apple ✔ → `.p8` dosyasını indir
   (⚠ bir kez indirilir, kaybolursa yenisi üretilir)
5. Not alın: **Team ID** · **Key ID** · **Services ID** · `.p8` içeriği

## 3) Supabase — sağlayıcıları aç

Supabase panel → **Authentication → Providers**

- **Google**: enable → Client ID + Client Secret (adım 1)
- **Apple**: enable → Services ID + Team ID + Key ID + `.p8` içeriği (adım 2)

Ardından **Authentication → URL Configuration**:

- **Site URL**: `https://<rosso-canlı-adresi>`
- **Redirect URLs** listesine ekleyin:
  ```
  https://<rosso-canlı-adresi>/api/auth/callback
  rosso://auth-callback
  ```
  > ⚠ `rosso://auth-callback` **mobil için şart**. Eksikse telefonda
  > giriş tarayıcıda takılır, uygulamaya geri dönmez.

## 4) Bayrakları aç (en son)

**Vercel** → Project Settings → Environment Variables:

```
NEXT_PUBLIC_AUTH_PROVIDERS_ENABLED = true
```

**Mobil** (`apps/mobile/.env` veya EAS secret):

```
EXPO_PUBLIC_AUTH_PROVIDERS_ENABLED = true
```

> Bayrak `true` olmadan düğmeler **hiç render edilmez** — kod canlıda
> ama görünmez. Bu bilinçli: sağlayıcı hazır olmadan düğme göstermek
> kullanıcıyı kırık bir akışa sokar.

---

## Doğrulama (bayrak açıldıktan sonra)

1. `/login` sayfasında "Google ile devam et" düğmesi görünüyor mu?
2. Tıklayınca Google hesap seçme ekranı geliyor mu?
3. Seçtikten sonra `/dashboard`'a düşüyor mu?
4. Supabase → Authentication → Users'ta yeni kayıt `provider: google`
   olarak görünüyor mu?
5. Mobilde: düğme → tarayıcı → hesap seç → **uygulamaya geri dönüş**

Herhangi biri olmuyorsa `/login?error=…` adresindeki koda bakın:

| Kod | Anlamı |
| --- | --- |
| `provider_disabled` | Bayrak `true` değil (adım 4) |
| `oauth_start_failed` | Supabase'de sağlayıcı açık değil / anahtar yanlış (adım 3) |
| `auth_failed` | Redirect URL listesinde eksik (adım 3) |

---

## Kapsam dışı — bilinçli kararlar

**Spotify giriş sağlayıcısı DEĞİL.** Efendim'in ilk kararında geçiyordu
ama uygulama sırasında ölçülüp dışarıda bırakıldı:

1. Rosso'nun Spotify bağlantısı **9 scope** istiyor (playlist yazma,
   kütüphane değiştirme, kapak yükleme). Bunu giriş ekranında istemek,
   kullanıcıdan hesap açmadan önce en ağır izinleri istemek olurdu.
2. Supabase'in Spotify provider'ı token'ı `auth.identities`'te tutar;
   bizim veri akışımız aynı hesabın token'ını `platform_connections`'ta
   yönetiyor (yenileme, cooldown, AES şifreleme). İki ayrı yerde iki
   ayrı token = senkron sorunu.
3. Planın öngördüğü *"Spotify e-posta vermeyebilir → `spotify_user_id`
   ile birleştirme"* karmaşıklığı yalnız Spotify **giriş** olursa
   doğuyordu; **bağlantı** olarak kalınca hiç doğmadı.

Akış: kullanıcı Google/Apple/e-posta ile **girer**, sonra Spotify'ını
**bağlar**. Mevcut `/api/spotify/connect` akışı hiç değişmedi.

**Hesap birleştirme** Supabase'in kendi davranışına bırakıldı: aynı
e-posta ile gelen farklı sağlayıcılar tek `auth.users` kaydına bağlanır
(`auth.identities` çoklu satır). 2026-08-13 ölçümünde 34 kullanıcının
tamamı `provider=email` olduğu için **geriye dönük çakışma riski yok**.
