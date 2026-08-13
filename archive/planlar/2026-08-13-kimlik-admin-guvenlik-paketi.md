# FAZ KİMLİK-V2 · ADMIN-V2 · GÜVENLİK-2 (2026-08-13, gece oturumu II)

> Efendim: *"bir adım öteye gitmeni istiyorum, birebir aynı temel ve
> felsefe ile. Kendi üstüne düşen kısmı tamamen hallet, sadece bana düşen
> manuel işler kalsın."*
>
> Yöntem öncekiyle aynı: **önce ölç, sonra planla, faz faz uygula, her
> fazı kendi testiyle kapat.**

---

## FAZ 0 — Ölçülen zemin (kanıt)

### 0.1 Platform token'ları — ilk hipotez YANLIŞ çıktı, düzeltildi

**İlk okuma:** `platform_connections` SELECT politikası `auth.uid() = user_id`
ve tablo `access_token` · `refresh_token` · `music_user_token` taşıyor →
*"kullanıcı kendi ham token'ını çekebilir"* diye not düştüm.

**Ölçüm bunu çürüttü.** `src/lib/crypto/token-cipher.ts`: token'lar
**AES-256-GCM** ile şifreleniyor, anahtar `TOKEN_ENCRYPTION_KEY`
(`server-only`, istemciye asla inmez). Canlı veriyle doğrulandı:

```
platform=spotify · 3 bağlantı · access_token dolu: 3
düz Spotify formatında ('BQ…') olan: 0        ← hepsi şifreli
örnek baş: "TvquURYWK6oI"  (AES-GCM base64 çıktısı)
```

Yani KİMLİK-V2 planındaki *"OAuth token'ları şifreli"* şartı **zaten
karşılanmış**. Sızıntı senaryosu ham token değil, **şifreli metin**.

**Yine de kapatılacak** (savunma katmanı, aciliyet düşük):

- Şifreli metnin dışarı çıkması gereksiz bir bilgi ifşasıdır —
  saldırgan `TOKEN_ENCRYPTION_KEY`'i başka bir yoldan ele geçirirse
  çözecek veriyi önceden toplamış olur.
- Kolonun okunabilir olması, ileride biri şifrelemeyi atlayan bir yazma
  yolu eklerse sessizce ham token sızdırır.
- Mobilde `select('*')` yasağı bir **kod disiplini** olarak duruyor
  (`library.ts` §14); disiplin unutulabilir, veritabanı kapısı unutmaz.

⚠ Ders: *"RLS auth.uid() → kullanıcı okur"* doğruydu ama *"okuduğu şey
ham token"* varsayımı yanlıştı. Şema tek başına yeterli kanıt değil —
**yazma yolundaki dönüşümü** de ölçmek gerekiyordu.

### 0.2 KİMLİK-V2 zemini temiz

```
auth.users      → 34 kullanıcı, hepsi provider='email', hepsi doğrulanmış
auth.identities → 34 kayıt, tamamı 'email'
```

Hiç OAuth kullanıcısı yok → **hesap birleştirme geriye dönük risk
taşımıyor**. Yeni sağlayıcılar temiz zemine kurulacak.

### 0.3 ⚠ Spotify: giriş sağlayıcısı mı, veri bağlantısı mı?

Ölçüldü — `src/app/api/spotify/connect/route.ts`:

```ts
const user = await getCurrentUser()
if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
```

Spotify OAuth **veri bağlantısı** olarak kurulu ve *zaten giriş yapmış
olmayı şart koşuyor*; 9 scope istiyor (playlist yazma, kütüphane
değiştirme, `ugc-image-upload`…).

**Karar:** Spotify **giriş sağlayıcısı yapılmayacak**, mevcut mimarisi
korunacak. Gerekçe:

1. **İzin uyumsuzluğu.** Girişte 9 scope istemek, kullanıcının daha ilk
   ekranda "playlist'lerimi değiştirebilecek" onayı vermesi demek —
   kayıt hunisinde en ağır sürtünme.
2. **Çift akış çakışması.** Supabase'in Spotify provider'ı kendi
   token'ını `auth.identities`'te tutar; bizim veri akışımız aynı
   token'ı `platform_connections`'ta yönetiyor (yenileme, cooldown,
   scope takibi). İki ayrı yerde iki ayrı Spotify token'ı = senkron
   sorunu ve *"hangisi taze?"* belirsizliği.
3. **Plan maddesi zaten öngörmüş:** *"Spotify kenar durumu: e-posta
   gelmeyebilir → `spotify_user_id` ile birleştirme."* Bu karmaşıklık,
   Spotify'ı **giriş** yaparsak doğar; **bağlantı** olarak kalırsa doğmaz.

Yerine: **Google + Apple** giriş sağlayıcısı olur, Spotify bağlantı
olarak kalır. Kullanıcı Google ile girer, sonra Spotify'ını bağlar —
akış daha temiz ve mevcut yatırımı bozmaz.

### 0.4 ADMIN-V2 gerçek boşluğu

| Sayfa | Durum |
| --- | --- |
| `/admin/jobs` | ✅ sayfalanmış (`?page=N` + `.range()`) |
| `/admin/users` | 🔴 `perPage: 500` **sabit sınır**, arama/filtre YOK |

Ayrıca `/admin/users` üç tabloyu (`platform_connections`, `export_jobs`,
`social_profiles`) **tam çekip bellekte** birleştiriyor. 34 kullanıcıda
sorun değil; 500'ü aşınca liste sessizce kırpılır (kimse fark etmez —
`supabase-rest-1000-satir-kirpma` dersinin aynısı).

### 0.5 Güvenlik zemini (bozulmayacak)

Ölçüldü, **hepsi zaten doğru**:

- RLS kapalı tablo: **0** (public şemadaki tüm tablolarda açık)
- Mobil `select('*')`: **0** kullanım
- `eval` / `dangerouslySetInnerHTML`: **0**
- Client bundle'da sır: **0** (nöbetçi testleri web+admin'de)
- CSP nonce: web+admin canlıda doğrulanmış (2026-08-13 sabah turu)

---

## FAZ A — Token gizleme (GÜVENLİK-2'nin çekirdeği)

**Hedef:** kullanıcı kendi platform token'ını **okuyamasın**; uygulama
kodu çalışmaya devam etsin.

Yaklaşım — **kolon seviyesinde kapatma**, tabloyu bölmeden:

- [ ] `platform_connections` SELECT politikası token kolonlarını
      dışlayacak şekilde yeniden kurulur (Postgres'te RLS kolon bazlı
      değildir → **güvenli view** + `GRANT` düzeni)
- [ ] `platform_connections_safe` view: token'sız kolonlar,
      `security_invoker=true` (base RLS korunsun — `social-public-view`
      dersinin tersi durum: burada RLS'i BYPASS ETMEK istemiyoruz)
- [ ] `authenticated` rolünden base tabloda **kolon bazlı SELECT** yetkisi:
      token kolonları hariç `GRANT SELECT (col, …)`
- [ ] Sunucu kodu (`service_role`) etkilenmez — RLS'i zaten bypass ediyor
- [ ] Test: kullanıcı token okuyamaz · uygulama akışları bozulmaz

## FAZ B — KİMLİK-V2 web (Google + Apple)

- [ ] `src/lib/auth/providers.ts` — sağlayıcı envanteri, tek kaynak
- [ ] `/api/auth/oauth/[provider]` — başlatma ucu (state + PKCE Supabase'de)
- [ ] `callback` genişletme: `next` doğrulaması zaten var (`safeNextPath`)
- [ ] Login/register ekranlarına sağlayıcı düğmeleri
- [ ] **Hesap birleştirme:** aynı e-posta → tek profil (Supabase
      `linkIdentity` yerine e-posta eşleşmesi; karar ve gerekçe kodda)
- [ ] Brute-force koruması OAuth yolunu **atlamamalı** (parola yolu korunur)

## FAZ C — KİMLİK-V2 mobil

- [ ] `apps/mobile` auth context'e OAuth ekleme (`signInWithOAuth`)
- [ ] Deep link beyaz listesi (`mobil-design.md` §0.1) — parametre doğrulama
- [ ] SecureStore oturum akışı korunur; çıkışta cache temizliği zaten var
- [ ] Apple: iOS'ta Google sunuluyorsa **Sign in with Apple zorunlu**
      (App Store kuralı) — düğme hazır, sağlayıcı Efendim'in panelinde

## FAZ D — ADMIN-V2 ölçekleme

- [ ] `/admin/users` sayfalama (`?page=N`) + **arama** (e-posta/username)
- [ ] Yardımcı tablolar yalnız **görünen sayfa** için çekilir (N+1 yok,
      `in()` ile toplu)
- [ ] Kırpma uyarısı: sınıra dayanıldığında panel bunu **söyler**

## FAZ E — Doğrulama + belgeler

- [ ] web+admin+mobil: build · test · lint · type-check
- [ ] Migration diske YAZILIR sonra uygulanır (§4 — aralık taraması)
- [ ] Efendim'in manuel iş listesi (Supabase panel adımları) ayrı belge
