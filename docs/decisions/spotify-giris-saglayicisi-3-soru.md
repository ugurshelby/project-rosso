# Spotify giriş sağlayıcısı — üç açık sorunun cevabı

> **Tarih:** 2026-08-25 · **Faz:** KİMLİK-V2 / BACKEND TURU
> **Durum:** karar verildi ve uygulandı
> **Bağlam:** Efendim 2026-08-13/14'te *"Spotify giriş sağlayıcısı olsun"*
> dedi. Eski gerekçe (9 scope + çift token) çürütülmedi, **açık soruya
> dönüştürüldü**. Bu belge o üç soruyu kapatır.

---

## Ölçüm önce — hangi zeminde karar veriyoruz

Karar vermeden önce kodun **gerçek** hâli ölçüldü, belgeye güvenilmedi:

| Ölçüm | Sonuç |
|---|---|
| `auth.identities` / `provider_token` okuyan kod | **0 dosya** (yalnız bir yorumda geçiyor) |
| `platform_connections` okuyan kod | 24 dosya |
| Spotify token'ını okuyan tek yer | `src/lib/services/token-refresh.ts` (service client) |
| `spotify_user_id` yazılıyor mu | Evet — `spotify/callback` + `allowlist` |

**Bunun anlamı:** "çift token" sorunu henüz **doğmamış**. Supabase Spotify
provider'ı açıldığı an doğacak. Yani bu bir temizlik işi değil, bir
**önleme** işi — ve önlemenin maliyeti şu an neredeyse sıfır.

---

## ① Giriş akışı hangi scope'ları isteyecek?

### Karar: yalnız `user-read-email` (+ Supabase'in zorunlu `user-read-private`'ı)

Veri bağlantısının 9 scope'u giriş akışına **girmez**.

**Neden:** Giriş ekranı bir güven anıdır. Kullanıcı henüz hesap bile
açmamışken *"playlist'lerini değiştirebilirim, kütüphanene yazabilirim,
kapak resmi yükleyebilirim"* onayı istemek, huninin en dar yerine en ağır
sürtünmeyi koymaktır. Rosso'nun vaadi (*"dinleyen insanı anlatır"*) veri
bağlantısıyla başlar — ama o an **giriş anı değil**, kullanıcının Rosso'yu
görüp istediği andır.

**Sonuç iki ayrı onay:**

| Akış | Scope | Ne zaman |
|---|---|---|
| **Giriş** (`/api/auth/oauth/spotify`) | `user-read-email` | Kayıt/giriş anı |
| **Veri bağlantısı** (`/api/spotify/connect`) | 9 scope | Kullanıcı "Spotify'ı bağla" dediğinde |

⚠ **Kabul edilen bedel:** Spotify ile giren kullanıcı **iki kez** Spotify
onay ekranı görür. Bu bilinçli — alternatifi (tek seferde 9 scope) kayıt
oranını düşürür. İkinci onay, kullanıcının değeri gördükten sonra verdiği
bilinçli bir onaydır.

### 🔴 Bu kararın doğurduğu gerçek kırık — ve çözümü

Spotify ile **giriş yapan** kullanıcının `platform_connections` kaydı
**yoktur**. Yani:

> Kullanıcı Spotify ile giriş yapar → dashboard'a düşer → **hiç müziği yoktur**
> → *"Spotify ile girdim, neden verilerim yok?"*

Bu, sağlayıcıyı açtığımız gün canlıda karşılaşacağımız ilk şikâyet olurdu.
Bir arayüz kırığı değil, **anlam kırığı**: kullanıcı zaten Spotify'la
girdiğini biliyor, ondan yine Spotify istemek çelişki gibi görünür.

**Çözüm:** Spotify ile giren ama veri bağlantısı olmayan kullanıcıya
dashboard'da özel bir çağrı gösterilir — genel "Spotify'ı bağla" kartı
değil, **durumu bilen** bir metin:

> *"Spotify ile giriş yaptın. Müziğini okuyabilmemiz için bir izin daha
> gerekiyor — dinleme geçmişin, çalma listelerin ve beğenilerin için."*

Uygulama: `src/lib/auth/spotify-kimlik.ts` → `spotifyGirisiVarMi()`,
dashboard uyarı akışına bağlandı.

---

## ② Aynı hesabın token'ı iki yerde — hangisi taze?

### Karar: `platform_connections` TEK GERÇEK. `auth.identities` token'ı asla okunmaz.

**Neden `platform_connections` kazanıyor** — orada olan ve
`auth.identities`'te **olmayan** her şey:

| Yetenek | `platform_connections` | `auth.identities` |
|---|---|---|
| AES-256-GCM şifreleme | ✅ | ❌ (Supabase'in kendi saklaması) |
| Yenileme eşiği + proaktif tazeleme | ✅ (5dk / 10dk) | ❌ |
| Rate-limit cooldown durumu | ✅ | ❌ |
| `is_active` / bağlantı kesme | ✅ | ❌ |
| Allowlist durumu (`spotify_email`, `spotify_user_id`) | ✅ | ❌ |
| Kolon bazlı yetki kilidi (0275/0276) | ✅ | ❌ |
| **Scope kapsamı** | 9 scope (veri) | 1 scope (yalnız e-posta) |

Son satır tek başına belirleyici: **giriş token'ı zaten veri okuyamaz.**
`user-read-email` ile `/v1/me/player/recently-played` çağrılamaz. Yani
"hangisi taze" sorusu aslında yanlış soru — ikisi **aynı işi yapmıyor**:

- `auth.identities` token'ı → **kimlik kanıtı**. Görevi giriş anında biter.
- `platform_connections` token'ı → **veri anahtarı**. Rosso'nun yaşadığı yer.

**Senkron gerekmez, çünkü paylaşılan bir durum yok.** İki token'ı
senkronlamaya çalışmak, olmayan bir sorunu çözmek için gerçek bir karmaşa
üretmek olurdu.

### Kararı koruyan nöbetçi

Karar bir yorumda kalırsa altı ay sonra biri "provider_token varmış, kullanalım"
der. Bu yüzden **test** yazıldı:
`src/lib/auth/spotify-kimlik.test.ts` → istemciye ulaşan kodda
`provider_token` / `provider_refresh_token` okunmasını yasaklar.

⚠ Nöbetçinin kendisi de sessizce ölmemeli: hiç dosya taranmadıysa test
"ihlal yok" demez, **kırılır**.

---

## ③ Spotify e-posta vermezse hesap birleştirme nasıl olur?

### Karar: `spotify_user_id` ana anahtar, e-posta yalnız ikincil ipucu.

**Neden e-postaya güvenilmez** — üç ölçülmüş sebep:

1. **Spotify e-posta vermeyebilir.** `user-read-email` verilmiş olsa bile
   `/v1/me` yanıtındaki `email` alanı `null` gelebilir.
2. **Verse bile FARKLI olabilir.** Canlı örnek: Yankı'nın Rosso e-postası
   `yankiboran06@gmail.com`, Spotify hesabı başka bir e-postaya kayıtlı
   (Facebook/Apple girişi). Bu kayıt hafızada duruyor — teorik değil.
3. **E-posta değişebilir**, `spotify_user_id` değişmez.

**Birleştirme sırası:**

```
1. spotify_user_id eşleşmesi   → kesin eşleşme, birleştir
2. e-posta eşleşmesi           → yalnız spotify_user_id YOKSA
3. hiçbiri                     → yeni hesap
```

⚠ **Otomatik birleştirmenin sınırı:** Rosso kullanıcı hesaplarını
`spotify_user_id` üzerinden **kendiliğinden birleştirmez**. Sebep: hesap
birleştirme geri alınamaz bir işlemdir ve yanlış birleştirme iki kullanıcının
verisini karıştırır. Bu yüzden ölçülen çakışma **kaydedilir ve admin'e
raporlanır**, sessizce uygulanmaz.

Uygulama: `spotifyKimlikCakismasi()` — aynı `spotify_user_id`'yi taşıyan
birden çok `user_id` varsa `system_logs`'a `severity: 'warn'` düşer.

---

## Neyin DEĞİŞMEDİĞİ (bilinçli)

- `/api/spotify/connect` akışı **aynen duruyor** — 9 scope, `show_dialog=true`,
  state çerezi. Giriş akışı ona dokunmaz.
- `token-refresh.ts` **tek token okuyucu** olmayı sürdürür.
- Apple pasif kalır (Developer üyeliği yok — Efendim kararı, 2026-08-14).

---

## Efendim'e düşen (kod tarafı bitti)

Supabase panelinde Spotify provider'ı açılırken **scope alanına yalnız
`user-read-email` yazılmalı.** Panel varsayılanı boş bırakılırsa Supabase
kendi minimumunu ister; 9 scope'u oraya yazmak bu kararın tamamını bozar
ve giriş ekranında ağır onay ekranı çıkarır.

Ayrıntılı adımlar: [`../reference/kimlik-v2-kurulum.md`](../reference/kimlik-v2-kurulum.md)
