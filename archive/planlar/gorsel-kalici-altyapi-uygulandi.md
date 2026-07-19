# Görsel Kalıcı Altyapı — Lazy-Cache-on-View (✅ UYGULANDI, arşiv)

> **Durum:** ✅ **TAMAMLANDI ve CANLIDA** (2026-07-14, migration `0084`) —
> detay aşağıdaki uygulama notunda. Belge 2026-07-19'da `decisions/`'tan buraya
> taşındı (adı "öneri"ydi, artık bitmiş iş).
> **Kalan tek açık uç:** Storage sağlayıcı seçimi kararı hâlâ envanterde açık
> görünüyor (`plans/00-bekleyen-isler-envanteri.md` madde 6) ama fiilen
> Supabase Storage seçildi ve kullanılıyor — envanter maddesi gözden geçirilmeli.
>
> **Kaynak:** `docs/ROSSO-ARKA-PLAN-REHBERI.md` §12, Efendim'in notu (2026-07-12) +
> 2026-07-13 sabah karar turu.
> Storage sağlayıcı kararı: **Supabase Storage** (Efendim'in seçimi — zaten ana DB
> burada, `profile-photos` bucket'ı zaten aynı desende çalışıyor). §5.2'deki açık
> soru netleşti: playlist meta tablosu `public.playlists` (bugün doğrulandı,
> `mcp__supabase__list_tables` ile). Kalan açık soru yalnızca §5.3 (fire-and-forget
> hata logu — öneri zaten "loglansın" idi, uygulama sırasında netleşir).
> **Sıradaki adım:** ayrı bir oturumda §4'teki adımlar sırayla uygulanır.
> **Hazırlayan:** Jarvis, 2026-07-13.
>
> ✅ **UYGULANDI (2026-07-14):** migration `0084_catalog_image_cache.sql` canlıya
> işlendi (tracks/artists/playlists.image_url + public `catalog-images` bucket),
> `src/lib/images/catalog-cache.ts` fire-and-forget cache yardımcı fonksiyonu,
> 3 proxy route güncellendi. Bucket yazma izni ilk halde yanlışlıkla
> `authenticated`'a açıktı (background security review buldu) → yalnız
> `service_role`'e düzeltildi, hem migration dosyasında hem canlıda. §5.3/§5.2
> kararları: hata sessizce loglanır, bucket public okuma. type-check/lint(0
> error)/test(344)/build temiz. Canlı kullanıcı testi (cache-hit doğrulaması)
> Efendim'in elinde.

---

## 1. Efendim'in Kararı ve Düzeltilmesi Gereken Bir Gözlem

Efendim'in sabah talimatı: "her kullanıcı için playlist görselleri kaydedilmeli...
dün zaten ceza yememize rağmen playlist görselleri vardı hala demek ki kayıt
ediliyor." + track/artist/album görselleri de aynı şekilde kaydedilmeli, recap/
musical journey görselleri ceza sırasında bile görünmeli.

**Kontrol ettim — küçük bir düzeltme gerekiyor:** Playlist görselleri **DB'de kalıcı
saklanmıyor** (`src/app/api/images/playlist/[id]/route.ts` de track/artist gibi
canlı Spotify proxy'si, `tracks`/`playlists` şemasında hiçbir `image_url` sütunu yok
— kontrol ettim, migration'larda böyle bir alan hiç tanımlanmamış). Efendim'in dünkü
gözlemi muhtemelen **tarayıcı/Next.js image optimizer önbelleği** idi (kısa süreli,
o oturuma özel) — ceza bitene kadar kalıcı bir DB kaydı değildi. Yani "zaten kayıt
ediliyor" varsayımı doğru değil, ama **istenen sonuç** (ceza sırasında bile görsellerin
görünmesi) tam olarak bu planın hedefi — sadece sıfırdan kurulması gerekiyor.

## 2. Tasarım — "Lazy Cache on View"

Efendim'in tarif ettiği akış:

```
Kullanıcı sayfayı açar → görsel proxy'den canlı çekilir (bugünkü gibi, kısa
  yükleme sırası) → TAM O ANDA arka planda DB'ye kaydedilir (fire-and-forget)
  → bir dahaki sefer aynı görsel istendiğinde DB'den (bizim storage'ımızdan)
  gelir, Spotify'a tekrar gidilmez
```

Örnek (Efendim'in kendi ifadesiyle): "Sadık sanatçılarım kısmına geldiğimde
görseller ilk sefer çağırılır kaydedilir, bir daha açtığımda tekrar Spotify'dan
çağırmayız, zaten kaydedilmiş görsel tak diye gelir."

**Bu, önceki taslaktaki (dünkü) "Seçenek B: toplu backfill" fikrinden farklı** —
orada tüm katalog bir cron ile toptan indiriliyordu (16.500 görsel tek seferde,
Spotify kotasını riske atar). Efendim'in istediği **kullanıcı odaklı, talep bazlı**
doldurma: yalnızca gerçekten görüntülenen görseller kaydedilir, hiç görülmeyen
track'lerin görseli asla çekilmez. Bu hem daha az Spotify isteği hem de daha az
gereksiz depolama demek.

## 3. Teknik Tasarım

### 3.1 Şema

```sql
ALTER TABLE public.tracks   ADD COLUMN image_url TEXT;
ALTER TABLE public.artists  ADD COLUMN image_url TEXT;
ALTER TABLE public.playlists ADD COLUMN image_url TEXT;
-- (playlists tablosu adını doğrulamak gerekir — şu an playlist_tracks var,
--  playlist meta bilgisi hangi tabloda tutuluyor kontrol edilecek)
```

Görsel bir dış CDN'e (Vercel Blob / Supabase Storage) indirilip oraya konur, sütuna
**bizim** URL'imiz yazılır — Spotify'ın kısa ömürlü URL'si değil.

### 3.2 Akış — proxy route'larının değişimi

Bugünkü `src/app/api/images/track/[id]/route.ts` şu şekilde genişler:

```
1. İstek gelir (trackId)
2. tracks.image_url dolu mu? → EVET: doğrudan onu döndür (Spotify'a gitme)
3. HAYIR: bugünkü gibi Spotify'dan canlı çek, kullanıcıya döndür
   + ARKA PLANDA (await etmeden, response'u bloklamadan):
     a. görseli indir (fetch)
     b. Supabase Storage'a yükle
     c. tracks.image_url'i güncelle
4. Bir sonraki istek adım 2'de storage'dan gelir
```

**Kritik nokta:** Adım 3'ün alt-adımları kullanıcının bekleme süresine **eklenmemeli**
— `NextResponse` kullanıcıya hemen dönmeli, kaydetme işlemi arkada (fire-and-forget,
Next.js'in `waitUntil` mekanizması veya benzeri) yapılmalı. Aksi halde her ilk-görme
yavaşlar.

### 3.3 Ceza sırasında davranış

Ceza (rate-limit) sırasında:
- `image_url` dolu olan görseller (daha önce görüntülenmiş) → **hiç etkilenmez**,
  hep gösterilir.
- Hiç görüntülenmemiş track'lerin görseli → o ceza süresi boyunca yine boş kalır
  (canlı çekim başarısız olur), ceza bitince ilk görüntülemede doldurulur.

Bu, Efendim'in "recap/musical journey görselleri kayıtlı olmalı" isteğini karşılar
**şu şartla**: kullanıcı o recap'i/journey'i **daha önce en az bir kez açmış olmalı**.
İlk kez o an açılıyorsa (ceza sırasında) yine boş gelir — bu fiziksel bir sınır,
hiçbir tasarım "hiç görülmemiş bir şeyi önceden bilmek" sorununu çözemez. Pratikte
recap/journey sık tekrar açılan sayfalar olduğu için bu senaryo nadir olur.

### 3.4 ToS değerlendirmesi (önceki taslaktan korunan uyarı)

Spotify görsellerini kalıcı saklamak/yeniden servis etmek ToS'un olası bir maddesine
değebilir — bu hâlâ geçerli bir risk, "lazy" olması bu riski **azaltmaz** (kaç görsel
saklandığı değil, saklanıp saklanmadığı ToS açısından önemli). Efendim bu riski kabul
ederek Seçenek B'yi seçti — hukuki/ürün kararı olarak not düşülüyor, teknik ekip
olarak bunu değerlendiremeyiz.

### 3.5 Depolama maliyeti (güncellenmiş, lazy modele göre)

Toptan 16.500 görsel yerine, **gerçekte görüntülenen** görsel sayısı kadar depolama
kullanılır — muhtemelen çok daha az (kullanıcılar kataloğun tamamını gezmez, en çok
dinledikleri + recap/journey'de gösterilenler kadarı dolar). İlk aylarda muhtemelen
birkaç yüz MB, büyüme organik.

## 4. Uygulama Adımları (taslak)

- [ ] `playlists` (veya karşılığı tablo) + `tracks` + `artists` şemasına `image_url` ekle (migration)
- [ ] Supabase Storage bucket kurulumu (ya da Vercel Blob — karar gerekiyor, §5)
- [ ] 3 proxy route'una (`track`, `artist`, `playlist`) "önce DB'ye bak, yoksa canlı çek + arka planda kaydet" mantığı ekle
- [ ] Fire-and-forget kaydetme mekanizmasını Next.js'te doğru şekilde kur (response'u bloklamamalı)
- [ ] Cache-hit/miss oranını logla (ölçmeden karar verilmez — project rules ilkesi)
- [ ] Ceza senaryosunda davranışı canlı test et (bir görseli önce görüntüle, sonra
      cooldown simüle et, tekrar görüntüle — hâlâ görünmeli)

## 5. Açık Sorular — KAPANDI (2026-07-13, Efendim kararı)

1. **Storage sağlayıcı:** ✅ **Supabase Storage** (Efendim'in seçimi).
2. **`playlists` meta tablosu neresi?** ✅ `public.playlists` — doğrulandı
   (`mcp__supabase__list_tables`, 104 satır).
3. Fire-and-forget kaydetme başarısız olursa log tutulsun (öneri korunuyor,
   uygulama sırasında netleşir, kod öncesi karar gerektirmiyor).
