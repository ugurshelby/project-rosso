# FAZ SBA — Sessiz Boş Alan Onarımı

> **DURUM (2026-07-21 akşam): SBA-1…SBA-5 ✅ CANLIDA ve DOĞRULANDI.**
> Commit `ee25b14` + migration 0124. Canlı ölçüm: `mainstream_ness` 0,5694 ·
> featured ayna 1/1 · **playlist kapakları 0/105 → 101/105**.
> **Açık kalan tek madde: SBA-6** (aşağıda) — ürün kararı bekliyor.
> Bu dosya SBA-6 kapanınca `archive/planlar/`'a taşınacak.

> **Kaynak:** 2026-07-21 şema taraması (`logs/2026-07-21.md` §3). Efendim onayı
> alındı: *"Gerekli düzenlemeleri yap, canlıya migration uygulayabilirsin."*
>
> **Ortak sınıf:** Üçünde de *yazan* ve *okuyan* taraf yazılmış ama **farklı
> yerlere** bakıyor. Hata yok, log yok — sadece boş görünüyor. ISRC ile aynı sınıf.

---

## SBA-1 — `featured_playlist_id` aynası ✅

**Arıza:** `/api/profile/featured-playlist` seçimi auth `user_metadata`'ya
yazıyor; public profil `social_profiles_public` view'ından **tablo sütununu**
okuyor. Sahibi görüyor, ziyaretçi göremiyor.

- [x] POST/DELETE `social_profiles.featured_playlist_id`'yi de yazsın (tek işlem)
- [x] Mevcut 1 kullanıcının `user_metadata` değeri tabloya taşınsın (migration 0124)
- [x] Sahiplik doğrulaması korunsun (playlist başkasınınsa yazma)
- [x] Test: ayna yazılıyor · sahiplik reddi · DELETE temizliyor

## SBA-2 — `mainstream_ness` iki katmanlı kopukluk ✅

**Arıza:** RPC 0037 `signal_source='wrapped'` + üst seviye `avgTrackPopularity`
arıyor. Gerçek: `signal_source='wrapped_2025'`, değer
**`party.avgTrackPopularityScore`** içinde. *Değer canlıda mevcut: 0,5694 —
0037'nin kendi başlığında yazan "Efendim: 0.57" ile birebir.*

- [x] RPC `wrapped%` desenine baksın (yıl ekli adları da yakalasın)
- [x] Değeri `party.avgTrackPopularityScore` → yoksa eski `avgTrackPopularity`
- [x] 0-1 aralık doğrulaması (dışındaysa NULL — yanlış veri yazma)
- [x] Migration 0124 içinde mevcut kullanıcı için geriye dönük hesapla

**Etki:** recap **arketip motoru** (0089/0090/0091) + **vibe kartı eşleştirmesi**
(`match.ts`) bu sinyali okuyor; ikisi de eksik girdiyle çalışıyordu.

## SBA-3 — playlist `cover_url` + `description` ✅

**Arıza:** 3 yerde okunuyor, hiçbir yerde yazılmıyor. Spotify **aynı yanıtta**
`images` + `description` gönderiyor, ayrıştırıcı atıyor. Ek istek maliyeti **0**.

- [x] `spotify_playlists.py` ayrıştırıcısı iki alanı da alsın (en büyük görsel)
- [x] `playlist_refresh_runner.py` upsert'i iki alanı da yazsın
- [x] Test: ayrıştırma · upsert · görsel yoksa None · boş açıklama → None

### 🔴 Uygulama sırasında bulunan tuzak — düzeltme tek başına ETKİSİZ olacaktı

`playlist_refresh_runner.py:90` — snapshot_id değişmemişse **erken `continue`**
var ve bu upsert'i de atlıyor. Mevcut 105 playlist'in içeriği değişmediği için
kapak/açıklama **sonsuza dek NULL kalacaktı** — ve ben "düzelttim" diye rapor
edecektim. Testler de geçerdi (yeni playlist yolunu test ediyorlardı).

- [x] Snapshot aynıyken **item fetch yine yapılmaz** (pahalı olan o), ama DB'de
      eksik metadata varsa ucuz upsert atılır — veri zaten listede geldi, **ek
      API isteği yok**
- [x] `synced_at` bu yolda **yazılmaz** — içerik senkronu olmadı, UI'a
      "az önce senkronlandı" yalanı söylenmemeli
- [x] Test: eksik kapak tamamlanır + item fetch çağrılırsa test patlar ·
      kapak zaten doluysa hiç yazım olmaz

## SBA-4 — ölü sütun temizliği ⚠ KAPSAM DARALDI

Tarama 4 aday çıkardı; **kod doğrulaması 2'sinin CANLI olduğunu gösterdi.**
(Ölçmeden silseydim taşıma motorunu kırardım — §1.5.)

| Sütun | Karar |
|---|---|
| `tracks.isrc_lookup_failed_at` | ✅ **silindi** — hiçbir kod referansı yok, yerini `catalog_backfill_at` aldı |
| `user_taste_profile.identity_blurb` | ✅ **silindi** — yalnız okunuyordu, hiç yazılmıyordu; `taste-profile.ts`'ten de çıkarıldı |
| `tracks.yt_video_id` | ❌ **DOKUNULMADI** — `migration/engine.ts` aktif önbellek olarak yazıp okuyor. Boş olmasının sebebi ölü olması değil, hiç tamamlanmış YT taşıması olmaması |
| `tracks.apple_id` | ❌ **DOKUNULMADI** — `playlists/generate.ts` + `auto_playlist_generator.py` platform sütun eşlemesinde aktif kullanıyor |

## SBA-5 — `liked_songs_events.external_id` ✅ ARIZA DEĞİL

Platforma göre bölünmüş: Spotify → `spotify_uri` (2.862/2.862), YT Music →
`external_id` (143/143). Her platform kendi alanında **%100 dolu**. Kapandı.

---

## ⏸ SBA-6 — KAPANDI: Efendim "dokunmayalım" dedi (2026-07-21)

> Efendim: *"Bence playlist işi için C şıkkı, dokunmayalım. İçeriği
> gösteremiyorsak başarısız durur. En azından şu an kardeşim 'kendi
> oluşturduğun playlistler var' diyebiliyoruz. Risk yok, ceza yok."*

**Gerekçe (kayda değer):** Yarım özellik, olmayan özellikten kötüdür. İçeriği
çekilemeyen bir liste kullanıcıya *"Rosso bunu beceremedi"* gibi görünür;
oysa bugünkü hâl tutarlı bir vaat sunuyor — "kendi oluşturduğun listeler".
Ayrıca 403/rate-limit riski hiç doğmuyor.

**Yeniden açılma tetiği:** Spotify'ın takip edilen listelerin içeriğini
güvenilir biçimde vermesi (Extended Access) ya da içeriksiz listeyi anlamlı
gösterecek bir ürün fikri.

⚠ Bu maddenin ölçümü duruyor, silinmedi — tetik gelirse sıfırdan ölçmeye gerek yok:
**Uğur 104 playlist / 11.269 farklı şarkı · Ferzan 1 playlist / 20.562 farklı şarkı.**

<details>
<summary>Eski kayıt — sorun tanımı (referans)</summary>

**Efendim'in gözlemi doğru çıktı, ölçüldü:**

| Kullanıcı | Rosso'daki playlist |
|---|---|
| Uğur (kendi liste yapan) | **104** |
| Ferzan (kaydedilen liste dinleyen) | **1** |

**Sebep:** `spotify_playlists.py:62` — `owner_id` filtresi kullanıcının
**kendi oluşturmadığı** listeleri ayıklıyor. Gerekçesi kayıtlı: takip edilen
listelerde item fetch **403** veriyor ve cron'u kırıyordu.

**Bu FAZ'ın kapsamı dışında** — ürün kararı + 403 riski var, kendi turunu
hak ediyor. Öneri: filtre kaldırılmasın, 403'ü **yutan** ayrı bir kulvar
eklensin (liste görünsün, içeriği çekilemezse boş kalsın).

</details>

---

## ✅ FAZ SBA KAPANDI

SBA-1…SBA-5 uygulandı ve canlıda doğrulandı; SBA-6 Efendim kararıyla
**bilinçli olarak yapılmayacak.** Bu dosya `archive/planlar/`'a taşınmaya hazır.
