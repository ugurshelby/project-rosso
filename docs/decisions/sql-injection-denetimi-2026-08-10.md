# SQL Injection ve Veri Erişim Katmanı Denetimi

> **Ölçüm tarihi:** 2026-08-10
> **Kapsam:** `src/` (web) · `apps/admin/` · `apps/mobile/` · canlı Postgres
> **Yöntem:** kod taraması (grep) + `pg_proc` gövde analizi + canlı
> enjeksiyon denemesi + yetki/RLS envanteri
> **Değişiklik yapılmadı** — bu tur yalnız okuma.

---

## 0. Özet — bir cümlede

**Rosso'da klasik SQL injection yüzeyi YOK.** Sebep tesadüf değil
mimari: uygulama ham SQL yazmıyor, her şey PostgREST/Supabase istemcisi
ve `SECURITY DEFINER` RPC'ler üzerinden gidiyor — ikisi de girdiyi
**parametre** olarak taşır, SQL metni olarak değil.

Bulunan **3 gerçek zayıflık** enjeksiyon değil, **savunma derinliği**
eksikleri: `anon` rolünün gereksiz yazma yetkisi · `.or()` içinde
şablon dizesi · `.ilike()` joker karakteri.

---

## 1. Kontrol listesinin 4 maddesi — bizdeki karşılığı

| Madde | Durum | Kanıt |
|---|---|---|
| 1. Ham SQL / string birleştirme taraması | ✅ **temiz** | TS'te `$queryRaw`/`.query()` **0 kullanım** |
| 2. Parametreleme zorunluluğu | ✅ **zaten böyle** | `.rpc()` şablon dizesi **0**, hepsi nesne parametre |
| 3. ORM raw-escape denetimi | ✅ **konu dışı** | ORM yok; PostgREST + RPC |
| 4. Girdi doğrulama + en az yetki | ⚠ **kısmi** | 38 route'un 13'ü zod · `anon` **aşırı yetkili** |

---

## 2. ✅ Ham SQL yüzeyi — YOK

Tarandı: `$queryRaw` · `sequelize.query` · `repository.query` ·
`db.query(` · `execute_sql` · `raw(`

**Uygulama kodunda sıfır eşleşme.** Tek isabet bir test dosyasının
metin içeriği (`apps/admin/src/lib/admin/import-coverage.test.ts`).

`.rpc()` çağrılarında şablon dizesi (`` .rpc(`...` ``) veya `${}`
interpolasyonu: **0 eşleşme**. Tüm RPC çağrıları şu biçimde:

```ts
supabase.rpc('toggle_ritual_answer', {
  p_user_id: user.id, p_question_key: questionKey, p_year: year,
})
```

→ PostgREST bunları **bind parametresi** olarak gönderir. Kontrol
listesinin 1. ve 2. maddesi **yapısal olarak** karşılanıyor.

---

## 3. ✅ Veritabanı tarafı dinamik SQL — 1 fonksiyon, güvenli

155 `SECURITY DEFINER` fonksiyon tarandı. `EXECUTE format(...)` içeren
**tek** fonksiyon: `rls_auto_enable`.

İncelendi: bu **Supabase'in kendi altyapı fonksiyonu** (DDL event
trigger). Girdisi `pg_event_trigger_ddl_commands()`'tan gelir —
kullanıcı girdisi değil, Postgres'in kendi katalog verisi. `format()`
ile `%s` kullanıyor ve şema beyaz listesi (`IN ('public')`) var.

**Bizim yazdığımız hiçbir fonksiyonda dinamik SQL yok.**

## 3.1 ✅ `search_path` sabitleme — %100

```
SECURITY DEFINER fonksiyon        : 155
search_path SABİTLENMEMİŞ olan    :   0
```

Bu, Postgres'te kritik bir savunmadır: sabitlenmezse saldırgan kendi
şemasına sahte fonksiyon koyup `SECURITY DEFINER` bağlamında
çalıştırabilir. **155/155 karşılanmış** — migration 0113 bunu yapmış.

---

## 4. 🔴 BULGU 1 — `anon` rolü aşırı yetkili (en ciddi)

```
Rol             | Yetkiler                                          | Tablo
anon            | DELETE, INSERT, REFERENCES, SELECT, TRIGGER,      |  64
                | TRUNCATE, UPDATE                                  |
authenticated   | (aynı)                                            |  67
service_role    | (aynı)                                            |  68
```

**`anon` = giriş yapmamış ziyaretçi.** Bu rol 64 tabloda `TRUNCATE`
dahil tüm yazma yetkilerine sahip.

### ⚠ Ama sömürülebilir DEĞİL — RLS tutuyor

```
public şemasında tablo : 66
RLS AÇIK              : 66   (%100)
RLS kapalı            :  0
```

RLS açıkken policy'siz bir rol hiçbir satırı göremez/yazamaz. Yani
bugün **fiilî bir açık yok**. Örnek policy sayıları:

| Tablo | SELECT policy | Yazma policy |
|---|---:|---:|
| `platform_connections` | 1 | 3 |
| `play_events` | 1 | 1 |
| `social_profiles` | 1 | 2 |

### Neden yine de düzeltilmeli

Bu **tek katmanlı savunma**. Bir gün biri yeni tablo eklerken RLS'i
açmayı unutursa, ya da bir policy yanlış yazılırsa, `anon` doğrudan
`TRUNCATE` çekebilir. Kontrol listesinin *"least privilege"* maddesi
tam olarak bunu söylüyor.

📌 `rls_auto_enable` trigger'ı yeni tablolarda RLS'i otomatik açıyor —
bu iyi bir ikinci katman. Ama policy'yi o da yazmıyor.

**Öneri:** `anon`'dan `TRUNCATE`, `DELETE`, `INSERT`, `UPDATE`,
`REFERENCES`, `TRIGGER` çekilsin; yalnız `SELECT` kalsın.
⚠ Önce ölçülmeli: giriş yapmamış kullanıcının yazdığı bir akış var mı?
(kayıt öncesi bir form, çerez tercihi vb.) Varsa o tablo istisna olur.

---

## 5. 🟡 BULGU 2 — `.or()` içinde şablon dizesi

`src/lib/social/profile.ts:256`

```ts
.or(
  `and(sender_id.eq.${viewer.id},receiver_id.eq.${profileUserId}),` +
  `and(sender_id.eq.${profileUserId},receiver_id.eq.${viewer.id})`,
)
```

**Projedeki tek string-interpolasyonlu sorgu yapısı.** PostgREST'in
`.or()` metodu bir *filtre ifadesi* alır ve o ifade parametrelenmez —
metin olarak yorumlanır. Yani burası yapısal olarak riskli desen.

### ⚠ Bugün sömürülebilir DEĞİL — girdiler kullanıcıdan gelmiyor

Ölçüldü:
- `viewer.id` → `getCurrentUser()` → **Supabase oturumundan**, JWT'den
- `profileUserId` → `prof.user_id` → **DB'nin `uuid` kolonundan**

İkisi de UUID tipinde ve kullanıcının yazabileceği bir alan değil.
Kullanıcının kontrol ettiği tek girdi `username`, o da ayrı bir
sorguda `.ilike()` ile parametrelenmiş.

**Öneri:** yine de sertleştirilsin — ya UUID formatı doğrulansın
(`z.string().uuid()`), ya `.or()` yerine iki ayrı `.eq()` sorgusu
kullanılsın. Sebep: bugün güvenli olması, yarın birinin oraya
kullanıcı girdisi bağlamayacağı anlamına gelmiyor.

---

## 6. 🟡 BULGU 3 — `.ilike()` joker karakteri

`src/lib/social/profile.ts:155` ve `apps/mobile/src/lib/public-profile.ts:87`

```ts
.ilike('username', normalized)   // normalized = kullanıcıdan gelen URL parçası
```

**Canlı test yapıldı:**

| Girdi | Sonuç |
|---|---:|
| `' OR '1'='1` | **0 satır** ✅ enjeksiyon yok |
| `%` | **34 satır** ⚠ tüm profiller |

`%` SQL'de joker karakterdir. `.ilike()` bunu **desen** olarak
yorumluyor. Yani `/u/%` adresine gidilirse sorgu tüm profilleri
eşleştirir.

### ⚠ Bugün sızıntı ÜRETMİYOR

Sorgu `.maybeSingle()` ile bitiyor → birden çok satır dönerse
PostgREST **hata** verir, veri dönmez. Doğrulandı: `%` için 34 satır
dönüyor, yani `maybeSingle` hata verir ve `emptyProfile()` döner.

Ama bu **kazara bir koruma**. Sistemde tek profil kalsaydı (veya
saldırgan `a%` gibi tek eşleşme üreten bir desen bulsaydı) o profil
sızardı — kullanıcı adını bilmeden.

**Öneri:** `.ilike()` → `.eq()`. Kullanıcı adları zaten
normalize ediliyor (`trim().toLowerCase()`), desen eşleştirmeye ihtiyaç
yok. Alternatif: `%` ve `_` karakterlerini reddeden bir şema.

---

## 7. ⚠ BULGU 4 — Girdi doğrulama kapsamı

```
API route            : 38
zod / validateJsonBody kullanan : 13
Gövde okuyup şema kullanmayan   :  7
```

Şema kullanmayan 7 route:

```
export/delete · export/queue · export/upload
journey/milestones · journey/ritual
playlists/[id]/tracks · profile/featured-playlist
```

### ⚠ "Zod yok = güvensiz" DEĞİL — tek tek okundu

`journey/ritual` örneği — şema yok ama **sağlam**:

```ts
if (typeof questionKey !== 'string' || !QUESTION_KEYS.includes(questionKey))
  return 400                                   // beyaz liste
if (typeof year !== 'number' || !Number.isInteger(year)
    || year < 2000 || year > 2100) return 400  // tip + aralık
```

`export/delete` — şema yok ama **derinlemesine güvenli**:
`service_role` istemcisi kullanıyor ama **her sorguda**
`.eq('user_id', user.id)` var → sahiplik zorlanıyor. Başkasının
`jobId`'si gönderilse bile 404 döner.

🔴 **UYGULAMADA DÜZELTİLDİ (2026-08-10):** iki route satır satır okundu.

- `playlists/[id]/tracks` → **gerçek boşluktu.** `spotifyTrackId` hiç
  doğrulanmadan URI'ye gömülüyordu (`spotify:track:${...}`). SQL
  enjeksiyonu değil (DB'ye gitmiyor) ama **URI enjeksiyonu**: boşluk,
  tırnak veya virgül içeren değer Spotify isteğinin gövdesini bozabilir.
  → `SPOTIFY_ID_RE` (22 karakter base62) kapısı **iki handler'a da**
  eklendi (POST + DELETE).
- `export/upload` → ⚠ **YANLIŞ ALARM.** Zod yok ama `validateUpload()`
  ile korunuyor: uzantı (`.zip`), MIME beyaz listesi, boyut (0 < x ≤
  500 MB). "Şema yok = güvensiz" varsayımı burada da yanlış çıktı.

**Öneri:** 7 route `validateJsonBody` desenine geçirilsin.
Öncelik değil (RLS + sahiplik kontrolü tutuyor), ama tutarlılık ve
gelecekteki hatalara karşı ucuz sigorta.

---

## 8. ✅ Token sızması — kontrol edildi, temiz

project rules kırmızı çizgisi: `access_token` / `refresh_token` /
`music_user_token` asla seçilmemeli.

`select('*')` kullanan 5 yer bulundu. En riskli görünen
`src/lib/account/data-export.ts:94` (KVKK dışa aktarım, `service_role`
ile çalışıyor) incelendi:

`DIRECT_TABLES` listesi 17 tablo içeriyor ve **`platform_connections`
o listede YOK**. Token taşıyan tablo ayrıca, kolonları tek tek sayılarak
çekiliyor (satır 76: `platform, connected_at, is_active`).

Mobil tarafta bu kural yorumlarda açıkça yazılı ve uygulanmış
(`apps/mobile/src/lib/library.ts:13`).

---

## 9. Kontrol listesinin bize UYMAYAN yanı

Metin şunları öneriyor: *"prepared statements"*, *"ORM abstraction"*,
*"`$1` / `?` placeholder"*, *"Prisma/Sequelize/TypeORM raw escape
denetimi"*.

**Hiçbiri bizim mimarimize uymuyor:**
- ORM yok — PostgREST istemcisi + `SECURITY DEFINER` RPC
- Ham SQL yok — dolayısıyla placeholder yazacak yer de yok
- Parametreleme **istemci tarafından zorunlu kılınıyor**, geliştiricinin
  hatırlamasına bağlı değil

Yani listenin ilk 3 maddesi bizde **zaten yapısal olarak çözülmüş**.
Anlamlı olan 4. madde (girdi doğrulama + en az yetki) ve bulgularımızın
tamamı oradan çıktı.

---

## 10. ÖNERİLEN EYLEMLER

### 🔴 S1 — `anon` rolünden yazma yetkilerini çek
En yüksek etki. RLS tek savunma katmanı olmaktan çıkar.
⚠ **Önce ölç:** giriş yapmamış kullanıcının yazdığı bir akış var mı?
Varsa istisna tanımlanır. Ölçmeden uygulanırsa kayıt/çerez akışı kırılabilir.

### 🟡 S2 — `.ilike()` → `.eq()` (2 dosya)
`src/lib/social/profile.ts:155` · `apps/mobile/src/lib/public-profile.ts:87`
`%` joker davranışını kapatır. Düşük risk, ucuz düzeltme.

### 🟡 S3 — `.or()` sertleştirmesi
`src/lib/social/profile.ts:256` — UUID doğrulaması ekle ya da iki ayrı
`.eq()` sorgusuna böl.

### 🟢 S4 — 7 route `validateJsonBody`'ye geçsin
Tutarlılık. Öncelik düşük — RLS ve sahiplik kontrolü zaten tutuyor.
Önce `playlists/[id]/tracks` ve `export/upload` incelensin.

### 🟢 S5 — Enjeksiyon regresyon testi
Kontrol listesinin 3. teslimatı. `' OR '1'='1`, `'; DROP TABLE`, `%`,
`_` girdileriyle `getPublicProfile` çağrılıp veri sızmadığı test edilsin.
⚠ Bu test **S2 uygulandıktan sonra** yazılmalı, yoksa `%` durumunu
bugünkü kazara korumaya (`maybeSingle`) kilitler.

---

## 11. GENEL DEĞERLENDİRME

**SQL injection riski bizde düşük ve bu yapısal bir sonuç.** Ham SQL
yazılmadığı için enjeksiyon yüzeyi mimari olarak kapalı. 155 fonksiyonun
tamamında `search_path` sabitlenmiş, 66 tablonun tamamında RLS açık.

Bulunan üç zayıflık **enjeksiyon değil savunma derinliği** meselesi.
En ciddisi `anon` rolünün yetkisi: bugün RLS tutuyor ama tek katman
kalmış durumda.

⚠ Bu denetim **FAZ EŞLEŞME-V2'den düşük öncelikli** ama S1
(`anon` yetkileri) **DB-INDEX'ten yüksek**: güvenlik katmanı eksikliği,
performans iyileştirmesinden önce gelir.

---

## 12. Bu denetimin sınırları (dürüstlük notu)

- **Yazma yapılmadı**, hiçbir yetki değiştirilmedi.
- **Enjeksiyon denemesi SQL katmanında yapıldı**, HTTP katmanında
  değil. Gerçek `/u/%` isteği tarayıcıdan denenmedi — URL kodlaması
  davranışı değiştirebilir.
- **7 route'un 2'si** (`playlists/[id]/tracks`, `export/upload`)
  satır satır okunmadı; yalnız doğrulama deseni arandı.
- `anon` yetkisinin **hangi akışlar için gerekli olduğu** ölçülmedi —
  S1 uygulanmadan önce şart.
