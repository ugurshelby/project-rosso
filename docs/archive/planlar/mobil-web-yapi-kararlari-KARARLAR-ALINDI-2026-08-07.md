> 🗄 **ARŞİV — 2026-08-07. KARARLAR ALINDI.** Efendim tüm maddelere karar
> verdi; kararlar `plans/mobil-app-yeniden-kurulum-plani.md`'ye ve
> `design/katmanlar/mobil-design.md` **V3**'e işlendi. Bu dosya kararların
> gerekçesini ve ölçülen başlangıç durumunu tutar.

---

# Mobil + Web — Yapı Kararları

> **Amaç:** Mobil app'i web seviyesine çıkarmadan önce **tüm sayfa/rota/section
> yapısını** kararlaştırmak.
>
> **Kural:** Buradaki her karar **hem web hem mobil app** için geçerlidir.
> "Mobil" = mobil uygulama (APK). Web'in mobil görünümü ayrı şeydir.
>
> **Nasıl kullanılır:** Ben durumu ölçüp tabloya yazarım, **Karar** sütunu boş
> kalır. Efendim kararını o sütuna yazar. Karar yazılmamış madde uygulanmaz.

---

## ✅ BÖLÜM 0 — Kararlaştırılanlar (referans)


| Konu                   | Karar                                                                                                                    |
| ---------------------- | ------------------------------------------------------------------------------------------------------------------------ |
| **Mobil bottom-nav**   | Playlists · Recap · **Dashboard** · Social · History                                                                     |
| **Desktop sidebar**    | ☰ → logo → **Dashboard** · Social · Playlists · Recap · History                                                          |
| **Dashboard vurgusu**  | Her iki yerde de vurgulu                                                                                                 |
| **Date/Music toggle**  | KALKIYOR — navbar statik                                                                                                 |
| **Social**             | `/discover` + `/messages` birleşir                                                                                       |
| **Social sekmeleri**   | ① Eşleşme (üstte eşleşmeler → altta öneriler) ② İstekler (üstte eşleşme istekleri → altta tanışma istekleri) ③ Sohbetler |
| **Social rozeti**      | Her sekme kendi bildirimini gösterir; genel rozet navbar'da                                                              |
| **Playlists hero**     | 3 eşit kart: **Create · Mood · Liked** — üçü de **ayrı rota**                                                            |
| **Mood kartı**         | Yapı aynı, sarı-turuncu-mor geçiş + canlı ışık + hover ile ayrışır                                                       |
| **Create sayfası**     | Üstte manuel oluşturma, altta otomasyon kartları                                                                         |
| **Kütüphane ızgarası** | Her zaman: klasörler **kapalı** · klasörler **en altta** · **son değiştirme** sıralı · **en kompakt** grid               |
| **Journey**            | Recap'te hero kart *(zaten var)*                                                                                         |
| **Taste**              | Ana sayfadan çıkar → Profil'de hero kart · ⚠ bkz. Soru S1                                                                |
| `/data`                | Ayarlar → "Veri & Bağlantılar" kartı *(zaten var)*                                                                       |
| **Ayarlar**            | Bento grid — **her ikisinde de**                                                                                         |
| **Mobil üst şerit**    | bildirim · ayarlar · **avatar** (profil fotoğrafı tabanlı)                                                               |
| **Bildirim sırası**    | Önce ikon/panel yeri → sonra altyapı → sonra Ayarlar'da tercihler                                                        |




### 🔒 Faz kilidi felsefesi (bağlayıcı)

Hiçbir kart **boş** veya **placeholder** görünmez. Kullanıcı ilk günden son
fazdaki tasarımın tamamını görür — aynı sayfalar, aynı section'lar, aynı
boyutlar. Fark yalnızca **kilit**:

1. Kilitli özellik → **blur + mühür**, düzen bozulmaz
2. Faza geçince kilit **titreşir** ("tıkla" der gibi)
3. Tıklayınca **congrats animasyonu** → kilit kırılır, ekran açılır
4. Kullanıcı hangi kilidin ne zaman açılacağını **bilir** → gizem + hedef

⚠ Mevcut kod bunu YAPMIYOR: kilitli bölümü `{caps.canSeeX && ...}` ile
tamamen gizliyor, yani düzen değişiyor. Bu **web tarafında da** değişecek.

---



## 1. Dashboard (Ana Sayfa) — ✅ KARARLAR ALINDI


| #   | Bölüm                                    | Mobilde      | Karar                                                                                                                                                                              |
| --- | ---------------------------------------- | ------------ | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| 1   | Genel Bakış + selamlama                  | ✅ var        | **kalsın**                                                                                                                                                                         |
| 2   | PhaseBanner (ZIP işleniyor)              | ❌ yok        | **gerek yok**                                                                                                                                                                      |
| 3   | FreshnessBar (son güncelleme + Yenile)   | ❌ yok        | **ekle**                                                                                                                                                                           |
| 4   | StatBar (şarkı/sanatçı/tür/dinleme)      | ⚠ 4'ten 2'si | **4'e tamamla**                                                                                                                                                                    |
| 5   | Hızlı Başlangıç                          | ❌ yok        | **gerek yok**                                                                                                                                                                      |
| 6   | Son Dinlenenler                          | ❌ yok        | **ekle**                                                                                                                                                                           |
| 7   | Recaplerin (Son Aylık / Son Yıllık)      | ❌ yok        | **ekle**                                                                                                                                                                           |
| 8   | Dinlemelerim + dönem seçici              | ⚠ seçici yok | **seçici ekle**                                                                                                                                                                    |
| 9   | Dinleme Dağılımı (24 saat grafiği)       | ❌ yok        | **ekle**                                                                                                                                                                           |
| 10  | ~~Platform Dağılımı~~ → **Keşfet kartı** | ❌ yok        | **HER İKİSİNDEN DE KALKSIN.** Platform Dağılımı zaten kalkmış; yerindeki "Keşfet" kartı (Dinleme Geçmişi + Anlar yönlendirmesi) da kalkacak — History navbar'da, Mood Playlists'te |
| 11  | TASTE + Playlistlerim CTA                | ❌ yok        | **Taste kalsın** (hem web hem mobil) · **Playlistlerim çıksın** (navbar'da var)                                                                                                    |




### ⚠ Soru S1 — Taste'in yeri çelişkili

Bölüm 0'da *"Taste ana sayfadan çıkar → Profil'de hero kart"* kararı var.
Madde 11'de ise *"Taste hem web hem mobil için burada olmalı"* denmiş.


| Seçenek | Anlamı                                                      |
| ------- | ----------------------------------------------------------- |
| A       | Taste **yalnız Dashboard'da** — Profil'e taşınmaz           |
| B       | Taste **yalnız Profil'de** — Dashboard'dan çıkar            |
| C       | **İkisinde de** var — Dashboard'da CTA, Profil'de hero kart |


**Karar:** A

### Sonuçta oluşan Dashboard sırası


| Sıra | Bölüm                       |
| ---- | --------------------------- |
| 1    | Genel Bakış + selamlama     |
| 2    | FreshnessBar                |
| 3    | StatBar (4 metrik)          |
| 4    | Son Dinlenenler             |
| 5    | Recaplerin                  |
| 6    | Dinlemelerim + dönem seçici |
| 7    | Dinleme Dağılımı            |
| 8    | Taste CTA *(S1'e bağlı)*    |


⚠ **Sıra doğru mu?** Bu sırayı ben web'in mevcut sırasından türettim.
**Karar / düzeltme:** Doğru

### Mobildeki fazladan bölümler


| Bölüm                           | Durum                                     | Karar             |
| ------------------------------- | ----------------------------------------- | ----------------- |
| Türler (tür dağılımı çubukları) | Mobilde Dashboard'da, web'de yok          | web neyse mobil o |
| En çok dinlediğin şarkılar      | Mobilde Dashboard'da, web'de `/gecmis`'te | web neyse mobil o |
| En çok dinlediğin sanatçılar    | Mobilde Dashboard'da, web'de `/gecmis`'te | web neyse mobil o |


---



## 2. Recap sayfası

**Mevcut durum (web):** "Dinleme Özeti" başlığı → recap arşiv listesi → en
altta **Journey hero kartı** *(Efendim kararı: "journey en aşağıda kalıyor")*.

**Mevcut durum (mobil):** `RecapScreen` 400 satır · `RecapStoryScreen` 260 satır.
Journey ekranları var (`JourneyYearsScreen`, `JourneyImmersiveScreen`) ama
**Recap'ten giriş kartı yok**.


| #   | Konu                                   | Durum                                           | Karar                                                                                                                                                                                                                                                             |
| --- | -------------------------------------- | ----------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| 2.1 | Journey kartının üstünde ne olacak     | Bugün sadece arşiv listesi                      | Journey her iki yerde de en üstte hero section olarak olacak journey bizim imzamız onu parlatacağız.                                                                                                                                                              |
| 2.2 | Arşiv listesi gruplaması               | Tek liste hâlinde                               | vebdeki gibi hiyerarşik liste formatı mobil appde de olcak                                                                                                                                                                                                        |
| 2.3 | **Mobil RecapScreen'de ne bozuk**      | Efendim "aşırı sorunlu" dedi                    | mobil ekrana uyumlu tasarım yapılmamı, progress bar gibi değişmeyen öğeler her ekranda içeriğin üstüne binmiş içerikte bazı metinler üstten alttan kırpık duruyor vs. veb de recap ekranlarımızı nasıl tasarladıysak ve kurguladıysak mobil appte de öyle olmalı. |
| 2.4 | Recap story mobilde nasıl              | `RecapStoryScreen` var, web'den farkı ölçülmedi | veb nasılsa app de öyle                                                                                                                                                                                                                                           |
| 2.5 | Journey mobilde Recap'ten mi girilecek | Şu an giriş kartı yok                           | veb nasılsa app de öyle                                                                                                                                                                                                                                           |


---



## 3. History (Dinleme Geçmişi)

**Mevcut durum (web):** 3 sekme — Şarkılar · Sanatçılar · Albümler.
Sekme URL'de (`?tab=tracks`), yalnız aktif sekmenin verisi çekiliyor.
Ayrıca dönem + sıralama seçici var.

**Mevcut durum (mobil):** `HistoryScreen` var, `useHistoryTop` hook'u yazılmış.


| #   | Konu                                  | Durum                                           | Karar                                                                                |
| --- | ------------------------------------- | ----------------------------------------------- | ------------------------------------------------------------------------------------ |
| 3.1 | Sekmeler                              | Şarkılar · Sanatçılar · Albümler                | veb nasılsa app de öyle                                                              |
| 3.2 | Dashboard'dan Türler buraya taşınırsa | Yeni sekme mi, sabit özet mi                    | taşınmasın direkt mobil app de bildiğin ai slope özlliğiydi o gereksizdi. Sil gitsin |
| 3.3 | Dönem seçici aralıkları               | hafta / ay / yıl / tüm zamanlar *(faz kilitli)* | veb nasılsa app de öyle                                                              |
| 3.4 | Sıralama seçenekleri                  | çalma sayısı / süre                             | veb nasılsa app de öyle                                                              |


---



## 4. Profil sayfası

**Mevcut durum:** `/profile` ve `/u/[username]` **aynı şablonu** kullanıyor
(2026-08-06 tam-ayna işi). Sahiplik yalnız **düzenleme yetkisi** demek.
Mobilde `ProfileScreen` var.

### Mevcut kart sırası (ölçüldü)


| Sıra | Kart              | Sıra | Kart                       |
| ---- | ----------------- | ---- | -------------------------- |
| 1    | Müzikal Kimlik    | 7    | Sabitlenmiş Liste          |
| 2    | Dinleme           | 8    | Tür Haritası               |
| 3    | Sözler            | 9    | Keşif Skoru                |
| 4    | İlgi Alanları     | 10   | En Çok Dinlenen Sanatçılar |
| 5    | Son Çalınan       | 11   | En Çok Dinlenen Şarkılar   |
| 6    | Dinleme Yoğunluğu |      |                            |



| #   | Konu                          | Durum                                            | Karar                                                                              |
| --- | ----------------------------- | ------------------------------------------------ | ---------------------------------------------------------------------------------- |
| 4.1 | Taste hero kartının yeri      | S1'e bağlı                                       | olmayacak zaten dedik                                                              |
| 4.2 | Kart sırası değişecek mi      | Yukarıdaki 11 kart                               | kart sırası tasarım ve anlama göre değişebilir veb ve mobil ikisi için de diyorum. |
| 4.3 | Tam-ayna korunuyor mu         | Evet, tek şablon                                 | veb nasılsa app de öyle                                                            |
| 4.4 | Mobilde profil nereden açılır | Bottom-nav'da yok; üst şeritte avatar kararı var | üst şeritte avatar                                                                 |
| 4.5 | Mobilde de aynı 11 kart mı    | Mobil `ProfileScreen` web'den farklı             | veb nasılsa app de öyle                                                            |


---



## 5. Ayarlar (bento grid) app de bento grid düzenine göre tasarlanmalı, veb nasılsa app de öyle

**Mevcut durum (web):** 6 bento kartı —
Profil · Tercihler · Kişisel Bilgiler · **Otomasyonlar** · Veri & Bağlantılar ·
Platform bağlantıları.
Otomasyonlar → Playlists/Create'e taşınıyor, yani **5 kalıyor**.

**Mevcut durum (mobil):** `SettingsScreen` var, bento **değil**. yani genel kararım birebir veb nasılsa app de öyle olmalı


| #   | Kart                                | Durum                                   | Karar           |
| --- | ----------------------------------- | --------------------------------------- | --------------- |
| 5.1 | Profil                              | var                                     | **kalsın** |
| 5.2 | Tercihler (gizlilik)                | var                                     | **kalsın** |
| 5.3 | Kişisel Bilgiler                    | var                                     | **kalsın** |
| 5.4 | Veri & Bağlantılar                  | var — `/data` buraya girecek            | **kalsın** |
| 5.5 | Platform bağlantıları               | var                                     | **kalsın** |
| 5.6 | Bildirim Tercihleri                 | **yok** — bildirim altyapısıyla gelecek | **eklensin** |
| 5.7 | Hesap / Çıkış                       | ayrı kart değil                         | **ayrı kart olmasın** (web'de öyle) |
| 5.8 | Bento düzeni (hangi kart geniş/dar) | web'de 2 half + 4 link                  | **web'deki gibi** |
| 5.9 | Mobilde bento kaç sütun             | mobilde bento yok                       | **web'in mobil görünümü neyse o** |


---



## 6. Detay sayfaları — mobil davranışı

**Rotalar:** `/track/[id]` · `/artist/[name]` · `/playlists/[id]` ·
`/recap/[period]` · `/mood/[key]` · `/messages/[id]` · `/u/[username]`


| #   | Konu                                           | Durum                                            | Karar                                                                                                                                                                                                                                |
| --- | ---------------------------------------------- | ------------------------------------------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| 6.1 | Açılış biçimi (stack push / modal / tam ekran) | Mobilde bazıları stack, tutarsız                 | hem mobil hem de vebde hangi şarkının veya artistin, albümün üstüne tıklarsam tıklayayım (recap ve journey ekranları hariç olmak üzere) detay sayfası açılmalı, vebde sadece bir iki yerde eksik ama app'te hiçbir şekilde açılmıyor |
| 6.2 | Detayda bottom-nav görünecek mi                | Journey/Recap story'de gizleniyor                | app'te de gizlenmeli, recap ve journey ekranları sinematik bir deneyimdir yani tam ekrana geçer.                                                                                                                                     |
| 6.3 | Geri tuşu davranışı                            | `BackButton` var, Android donanım tuşu ölçülmedi | her türlü mobil cihaz için geri tuşuna responsive olmalı.                                                                                                                                                                            |
| 6.4 | Mobilde `/track` ve `/artist` var mı           | ölçülmedi — derin okumada bakılacak              | kesinlikle bak, mobil appin de track artist ve album detay sayfaları olmalı aynı veb nasılsa app de öyle olmalı.                                                                                                                     |


---



## 7. Kimlik akışı (mobil)

**Mevcut durum (web):** `/login` · `/register` · `/forgot-password` ·
`/update-password` · `/onboarding`
**Mevcut durum (mobil):** `LoginIntro` + `LoginScreen` — kayıt ve şifre
sıfırlama ekranı **yok**.


| #   | Konu                          | Durum                                                 | Karar                                                                             |
| --- | ----------------------------- | ----------------------------------------------------- | --------------------------------------------------------------------------------- |
| 7.1 | Mobilde hangi ekranlar olacak | Yalnız giriş var                                      | giriş kayıt şifremi unuttum kısımları olmalı, ek olarak pricing ekranı da olmalı. |
| 7.2 | Onboarding mobilde            | yok                                                   | bu kararı sana bırakıyorum.                                                       |
| 7.3 | OAuth (Google/Apple/Spotify)  | ⚠ Apple hesabı + sağlayıcı kaydı + `.env` sırrı gerek | tüm ui vs işleri bitince bunları haturlat ben eklerim                             |


---



## 8. Bildirim paneli

⚠ **Altyapı hiç yok** (ölçüldü): DB'de `notifications` tablosu **yok**.
`unread.ts` yalnız bir *sayı* döndürüyor (okunmamış mesaj + bekleyen tanışma
isteği + bekleyen eşleşme isteği) — "kim, ne zaman, ne yaptı" bilgisi yok.


| #   | Konu                                                        | Durum                                   | Karar                                                                                                                                                                                                                                                        |
| --- | ----------------------------------------------------------- | --------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| 8.1 | Web'de panel biçimi (dropdown / yan çekmece / modal)        | yok                                     | olmalı                                                                                                                                                                                                                                                       |
| 8.2 | Mobilde panel biçimi (tam ekran / alt çekmece / üstten)     | yok                                     | olmalı                                                                                                                                                                                                                                                       |
| 8.3 | Hangi olaylar bildirim üretecek                             | *(liste aşağıda)*                       | mesaj, istekler, takipler, faz kilidi açılması, zip işlenmesinin bitmesi, platform bağlantısının kalkmsı, şifrenin değiştirlmesi, kullaanıcı adınınn değiştirillmesi, playlist oluşturduktan veya spotifya eklendikten sonra vs bittiğinde bildirim gelmesi. |
| 8.4 | Rozet kuralı — aynı olay hem Social'da hem çanda mı sayılır | çakışma riski                           | bildirim paneli verdiğim listedekilerin hepsini sayar ama mesela bir kullanıcı bana 5 mesaj attıysa da yine x kişisinen size mesaj geldi diye 1 gösterr, social rozeti 5 mesajım varsa 5 gösterir.                                                           |
| 8.5 | Push bildirimi (cihaz)                                      | yok — Expo push token altyapısı gerekir | push bildiime şimdilik gerek yok.                                                                                                                                                                                                                            |




### 8.3 için olay adayları


| Olay                        | Veri kaynağı var mı          |
| --------------------------- | ---------------------------- |
| Yeni mesaj                  | ✅ `messages`                 |
| Eşleşme isteği geldi        | ✅ `match_requests`           |
| Tanışma isteği geldi        | ✅ `comments`                 |
| İstek kabul edildi          | ✅ `match_requests.status`    |
| Yeni takipçi                | ✅ `follows`                  |
| Yeni recap hazır            | ✅ `recaps`                   |
| Faz kilidi açıldı           | ✅ `user_phase_announcements` |
| Playlist otomasyonu çalıştı | ✅ `pipeline_runs`            |


---



## 9. Offline davranışı

**Mevcut durum (ölçüldü):** React Query kalıcı cache **var** —
`QUERY_PERSIST_MAX_AGE_MS = 24 saat`, yalnız **başarılı** sorgular diske
yazılır. Cache'e **girmeyenler**: `auth` · `session` · `messages` ·
`conversations` *(gizlilik kararı)*.

Yani temel var; eksik olan **hangi ekran offline'da ne gösterecek** tanımı.


| #   | Konu                                                 | Durum                                       | Karar                                                                                                                                                                                                                         |
| --- | ---------------------------------------------------- | ------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| 9.1 | Hangi ekranlar offline açılmalı                      | *(liste aşağıda)*                           | sabit ve statik, sürekli değişmeyen ekranlar offline da açılır, yani veri için dış kaynağa muhtaç olan sayfa ve paneller connection lost uyarısı verirken, direkt hazır zaten kayıtlı veri olan sayfalar açılabilir yalnızca. |
| 9.2 | Cache süresi                                         | 24 saat, tüm tipler aynı                    | sana bırakıyorum kararı.                                                                                                                                                                                                      |
| 9.3 | Mesajlar offline görünsün mü                         | Bilinçli olarak cache dışı                  | evet görülebilmeli.                                                                                                                                                                                                           |
| 9.4 | Kullanıcı offline olduğunu nasıl anlayacak           | `offline-banner.tsx` var, kapsamı ölçülmedi | bir uyarı ikonu ile bağlantı kopuk yazısı olmalı.                                                                                                                                                                             |
| 9.5 | Online'a bağlı özellikler offline'da nasıl görünecek | tanımsız                                    | eğer syfada bir tane bile online bağlı özellik vars direkt connection lost paneli çıakr.                                                                                                                                      |




### ✅ Son onaylar (2026-08-07)

| Konu | Karar |
| --- | --- |
| **Mesaj offline** (9.3 ↔ 9.5 çelişkisi çözüldü) | Mesaj **geçmişi offline okunur**, **gönderme pasif** görünür — connection lost paneli **çıkmaz**. Yani 9.5 kuralının istisnası. |
| **Onboarding (7.2)** | Mobilde **olsun**, web'inkinin kopyası **değil** — mobile özel (Spotify bağlama + izinler adımı). |
| **Cache süresi (9.2)** | Veri tipine göre ayrı, en akıcı/performanslı biçimde *(aşağıdaki tablo)*. |

### Cache süreleri (tip bazlı)

| Tip | Süre | Gerekçe |
| --- | --- | --- |
| Recap · Journey · geçmiş dönem | **30 gün** | donmuş veri, değişmez |
| Paketler (stats/period/taste/pattern) | **24 saat** | cron günlük üretiyor |
| Playlist kütüphanesi | **24 saat** | |
| Social (slot / istek) | **1 saat** | günlük değişir |
| Mesajlar | **7 gün** | 9.3 kararı gereği cache'e girer |

⚠ Mesajların cache'e girmesi, mevcut **gizlilik kararını değiştiriyor**
(`PERSIST_BLOCKLIST`'te `messages` + `conversations` var). Cihaz diskine
yazılacak — cihaz kilidi tek koruma katmanı olur.

### 9.1 için ekran listesi


| Ekran                 | Veri kaynağı                         | Cache'lenebilir mi    |
| --------------------- | ------------------------------------ | --------------------- |
| Dashboard             | `user_stats_pkg`, `user_period_pkg`  | ✅                     |
| Playlists (kütüphane) | `playlists`                          | ✅                     |
| Playlist detayı       | `playlist_tracks`                    | ✅                     |
| Recap (arşiv)         | `recaps`                             | ✅                     |
| Recap story           | `recaps.payload`                     | ✅                     |
| History               | `useHistoryTop`                      | ✅                     |
| Profil (kendi)        | `social_profiles` + paketler         | ✅                     |
| Social                | `messages`, `match_daily_slots`      | ⚠ mesajlar cache dışı |
| Taste / Journey       | `user_taste_pkg`, `journey_year_pkg` | ✅                     |




### 9.5 için özellik listesi

Mesaj gönder · İstek gönder / kabul / reddet · Yenile (freshness) ·
Playlist oluştur · Spotify'a yaz · Beğeni tazele · Fotoğraf yükle

---



## 📌 Süreç

**Şu an aşama ①:** Efendim karar veriyor. **Uygulama YOK.**

1. ① Efendim karar verir *(bu belge)*
2. ② `apps/mobile` **derin okuma** — her dosya, web karşılığıyla kıyaslanarak
3. ③ Uygulama planı → `docs/plans/`
4. ④ Adım adım uygulama, her katman kendi doğrulamasını geçerek

