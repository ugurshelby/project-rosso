# Mobil Uygulama — Ekran Ekran Denetim

> **Kaynak:** Efendim APK'yı kurup tüm ekranların görüntüsünü aldı (2026-08-05).
> Bu belge o görüntülerin okunmasıyla yazıldı; **kırık bulgular koddan ve
> canlı DB'den ayrıca doğrulandı** (hangileri → her maddede yazıyor).
>
> **Sürüm:** Rosso 0.1.0 · Cihaz: Xiaomi (1080×2400) · Hesap: Uğur Acıelma
>
> ⚠ §6.1: buradaki sayılar **5 Ağustos 2026 ölçümüdür**. Karar anında yeniden
> ölç — belge nereye bakacağını söyler, ne bulacağını değil.

---

## ✅ UYGULAMA DURUMU (2026-08-05 akşam)

Üç kırık ve üç uyarının tamamı kapatıldı. **APK yeniden alınmadan
görülemezler** — Efendim'in elindeki APK bu düzeltmelerden öncesine ait.

| # | Bulgu | Durum |
|---|---|---|
| 1 | Recap açılmıyor | ✅ `list_recaps`'e `p_user_id` eklendi — canlıda **8 yıllık + 82 aylık** döndüğü doğrulandı |
| 2 | Keşif açılmıyor | ✅ **teşhis düzeltildi** → migration `0220` (`42702 ambiguous`); ayrıca `p_user_id` açık geçiliyor |
| 3 | Ayarlar yabancı siteye gidiyor | ✅ `WEB_BASE` env'e taşındı (`EXPO_PUBLIC_WEB_BASE`); **env yoksa bağlantı açılmaz** |
| 4 | Veri ekranı yanlış metin | ✅ `platform_connections.last_synced_at` canlıda NULL — playlist `synced_at`'ine düşülüyor; metin "Bağlı" |
| 5 | Sohbet: saat/okundu yok | ✅ baloncuğa saat + ✓/✓✓ eklendi (veri zaten geliyordu, gösterilmiyordu) |
| 6 | Ana Sayfa kapak yok | ✅ **kod hatası değildi** — paket `user_period_pkg` ölçüldü: 50/50 şarkı, 49/50 sanatçı kapaklı; eldeki APK paketten (4 Ağu 21:33) eski |

> 🔴 **Efendim'in yapması gereken:** `EXPO_PUBLIC_WEB_BASE` EAS'a tanımlanmalı
> (`apps/mobile/EAS-ENV.md`). Tanımlanana kadar Ayarlar'daki dış bağlantılar
> açılmaz — bu bilinçli, yabancı siteye götürmektense hiç götürmemek doğru.

---

## 0. Özet — durum tablosu

| # | Ekran | Durum |
|---|---|---|
| 1 | Ana Sayfa | ✅ çalışıyor |
| 2 | Zevkin | ✅ çalışıyor |
| 3 | Yıl Yıl Yolculuğun | ✅ çalışıyor |
| 4 | Recap (Yıllık + Aylık) | 🔴 **KIRIK** — ikisi de "yüklenemedi" |
| 5 | Listeler | ✅ çalışıyor |
| 6 | Playlist detay | ✅ çalışıyor |
| 7 | Profil | ✅ çalışıyor |
| 8 | Ayarlar | 🔴 **KIRIK** — tüm web linkleri yabancı siteye gidiyor |
| 9 | Veri | ⚠ yanlış durum metni |
| 10 | Otomasyonlar | ✅ çalışıyor |
| 11 | Keşif | 🔴 **KIRIK** — "yüklenemedi" |
| 12 | Mesajlar | ✅ çalışıyor |
| 13 | Sohbet | ⚠ eksik (zaman damgası, okundu, karşı taraf) |
| 14 | Dinleme Geçmişi | ✅ çalışıyor |

**Üç kırık, üç uyarı.** Kırıkların üçü de tek bir kök nedene inmiyor — ayrı
ayrı ele alınmalı.

---

## 1. 🔴 KIRIK — Recap ekranı (Yıllık + Aylık)

**Görülen:** Kırmızı ünlem · *"Recap'ler yüklenemedi — Bağlantını kontrol edip
tekrar dene."* Her iki sekmede de aynı.

**Kök neden (koddan + canlıdan doğrulandı):** Mobil `list_recaps` RPC'sini
**eksik parametreyle** çağırıyor.

```
DB imzası : list_recaps(p_user_id uuid, p_period_type text)
Mobil      : supabase.rpc('list_recaps', { p_period_type: periodType })
                                          ^^^ p_user_id YOK
```

Canlı ölçüm — `p_user_id` olmadan fonksiyon **bulunamıyor**:

```
ERROR 42883: function public.list_recaps(p_period_type => unknown) does not exist
```

PostgREST bunu 404 olarak döndürür → `error` fırlar → ekran hata durumuna
düşer. **Bağlantı sorunu değil**, ama kullanıcıya öyle söyleniyor.

**Dosya:** `apps/mobile/src/lib/queries.ts:26`

⚠ Aynı dosyadaki `get_recap_by_label` (satır 126) `p_user_id` **gönderiyor** —
yani desen biliniyordu, bu çağrıda atlanmış.

---

## 2. 🔴 KIRIK — Keşif ekranı

**Görülen:** Nota ikonu · *"Keşif yüklenemedi — Tekrar dene."*

> ### ⚠️ BU BÖLÜMÜN İLK TEŞHİSİ YANLIŞTI (düzeltme: 2026-08-05 akşam)
>
> Burada "Recap ile aynı hata, `p_user_id` eksik" yazıyordu. **Değildi.**
> Fonksiyon canlıda çalıştırılınca gerçek sebep çıktı:
>
> ```
> ERROR 42702: column reference "shared_rare" is ambiguous
> DETAIL: It could refer to either a PL/pgSQL variable or a table column.
> ```
>
> `get_suggestions`'ın kendi OUT parametresi `shared_rare`; CTE'lerin içinde
> sütun çıplak yazıldığı yerlerde PL/pgSQL ikisini karıştırıyor ve sorgu daha
> planlanırken patlıyordu. Fonksiyon **hiçbir kullanıcı için** çalışmıyordu.
>
> İlk teşhisin yanlış olduğunun iki kanıtı:
> - Canlı imza `get_suggestions(p_user_id uuid DEFAULT auth.uid(), ...)` —
>   parametre **isteğe bağlı**, eksik olması hata vermez.
> - Web tarafı da (`src/lib/social/discover.ts:168`) aynı şekilde yalnız
>   `p_limit` göndererek çağırıyor. Yani Keşif **web'de de kırıktı**; mobile
>   özgü bir hata değildi.
>
> **Neden yanlış çıktı:** bu bölüm koda bakarak yazıldı, fonksiyon
> ÇALIŞTIRILMADI (project rules §1.2 — "ölçüme güven, kaynağa değil"). İmza bile
> hafızadan yazılmış, `pg_proc`'tan doğrulanmamıştı.
>
> **Düzeltme:** migration `0220_get_suggestions_shared_rare_belirsizligi.sql`
> — tüm CTE sütunları takma adla nitelendi. Mantık değişmedi.

**Ek düzeltme (yine de yapıldı):** `queries.ts:167` artık `p_user_id`'yi
**açıkça** geçiyor. Zorunlu olduğu için değil — fonksiyon kendini
`p_user_id IS DISTINCT FROM auth.uid()` ile koruyor ve oturum düşmüşse
varsayılan `NULL` olup sessizce boş liste dönerdi. Açık geçince niyet net.

**Not:** Keşif'te 5 test profili + 3 organik kullanıcı var; veri mevcut.

---

## 3. 🔴 KIRIK — Ayarlar'daki web bağlantıları YABANCI SİTEYE gidiyor

**En ciddi bulgu.** Ayarlar'daki dört bağlantı da (`Profil bilgilerini düzenle`,
`Gizlilik`, `Verilerimi indir`, `Yardım merkezi`, `Gizlilik politikası`)
**bize ait olmayan bir siteye** gidiyor.

| Açılan adres | Gelen sayfa |
|---|---|
| `rosso.app/settings/profile` | **404** (İtalyanca, "Prenota / Come funziona") |
| `rosso.app/help` | **404** — kırmızı kalp logolu başka bir "ROSSO" markası |
| `rosso.app/privacy` | **Ema Health S.r.l.** — "Easyblood" hizmetinin KVKK metni |

**Kök neden:** `apps/mobile/src/screens/SettingsScreen.tsx:25`

```ts
const WEB_BASE = 'https://rosso.app'   // ← bize ait DEĞİL
```

Web tarafı `NEXT_PUBLIC_APP_URL` kullanıyor (Spotify Dashboard'daki redirect:
`project-rosso.vercel.app`). Mobil ise domaini **koda gömmüş** ve o domain
başka bir şirkete ait.

**Neden kritik:**
- Kullanıcı "Gizlilik politikası"na dokunduğunda **başka bir şirketin kişisel
  veri metnini** okuyor — KVKK açısından yanlış bilgilendirme
- "Verilerimi indir" (KVKK dışa aktarma) hiç çalışmıyor
- Marka karışıklığı: o site de "ROSSO" adını kullanıyor

**Düzeltme:** `WEB_BASE` env'den okunmalı (`app.config` → `extra`), koda
gömülmemeli. Domain sahipliği netleşene kadar Vercel adresi kullanılmalı.

---

## 4. ⚠ Veri ekranı — durum metni gerçeği söylemiyor

**Görülen:** *"Spotify — Bağlı, ilk eşitleme bekleniyor"*

**Çelişki:** Aynı ekranda 8.319 şarkı, 2.572 sanatçı, 112 çalma listesi, 50 tür
sayılıyor. Listeler ekranında da *"7 sa önce eşitlendi"* yazıyor. Yani eşitleme
**çoktan olmuş**; metin yanlış.

**Muhtemel sebep:** `last_synced_at` yerine ilk-kurulum bayrağına bakılıyor.
Doğrulanmadı — düzeltmeden önce ölç.

---

## 5. ⚠ Sohbet ekranı — üç eksik

**Görülen (Defne Yıldız):** Üç balon (`naber`, `Hey`, `A`) — hepsi **sağda ve
mor**, yani hepsi "ben" görünüyor.

| Eksik | Sonuç |
|---|---|
| Zaman damgası yok | Mesajın ne zaman geldiği bilinmiyor |
| Okundu bilgisi yok | `mark_message_read` RPC'si var ama arayüzde karşılığı yok |
| Karşı taraf balonu görünmüyor | Ya gerçekten gelen mesaj yok ya da hizalama kırık — **ölçülmeli** |

⚠ Mesajlar listesinde "Defne Yıldız → A" görünüyor; son mesaj bizim. Tek yönlü
konuşma olabilir. Kesin ayrım için DB'den kontrol gerekir.

**Ayrıca:** Klavye açıkken (son görüntü) mesaj alanı yukarı itiliyor ✅ ama
**alt tab bar klavyenin altında kalıyor** — dikkat dağıtıcı, `keyboardVerticalOffset`
veya tab bar gizleme gerekebilir.

---

## 6. ✅ Çalışan ekranlar — içerik ve yapı

### Ana Sayfa
- Selamlama: *"İyi akşamlar / Uğur Acıelma"* + hamburger + profil ikonu
- **Tüm zamanlar** kartı: 4.655 saat · *"Son bir yılda 594 saat dinledin"*
- İkili istatistik: 8.319 farklı şarkı · 2.572 farklı sanatçı
- **Türlerin**: yatay çubuk (Hip-Hop 35.879 · Pop 29.593 · Alternatif 18.494 ·
  Rock 17.594 · Trap 2.991) — her tür kendi renginde
- **En çok dinlediğin şarkılar** (5 satır + "Tümü"): sıra no · harf avatarı ·
  şarkı/sanatçı · çalma sayısı
- **En çok dinlediğin sanatçılar** (5 satır + "Tümü")
- **Dinleme Geçmişi** giriş satırı

⚠ Şarkı ve sanatçı listelerinde **kapak yerine harf avatarı** var (O, V, A, Y, H
/ E, A, M, M, A). Dinleme Geçmişi'nde gerçek kapaklar geliyor → görsel var ama
bu iki listeye bağlanmamış.

### Zevkin
- **Sen kimsin** kartı: *"Öğle Dinleyicisi — Günün ortasında müzik sana iyi
  gelir"* + *"En çok Hip-Hop dinliyorsun"*
- 56 farklı tür · 231.387 toplam çalma
- **Tür DNA'n**: 8 tür yüzdeyle (Hip-Hop %22 · Pop %18 · Alternatif %12 ·
  Rock %12 · Elektronik %5 · R&b %3 · Trap %3 · İndie Pop %3)
- **Günün hangi saatinde**: 24 sütunlu histogram (00-23), sabah 09 ve akşam 21
  tepe yapıyor
- **Nereden dinliyorsun**: Spotify %100
- **Yıl Yıl Yolculuğun** giriş satırı

⚠ Yüzdeler toplamı %78 — kalan %22 "diğer" olarak gösterilmiyor. Kullanıcı
eksikliği fark edebilir.

### Yıl Yıl Yolculuğun
2020-2026 arası 7 kart. Her kart: yıl · baskın tür rozeti · çalma · süre ·
sanatçı · keşif % · 5 albüm kapağı şeridi.

Okunan hikâye: **2023 zirve** (30.537 çalma, 54g 14sa), sonra düşüş →
2026'da 11.752. Keşif oranı ters yönde: 2020 %95 → 2026 %24. Güzel bir anlatı.

### Listeler
- 112 liste · 5.680 şarkı
- Sıralama: Ada göre / Boyuta göre / **Yeni** (aktif)
- Satır: kapak · ad · *"50 şarkı · 7 sa önce eşitlendi"* · chevron
- Uzun listede kapaklar düzgün yükleniyor ✅

### Playlist detay (`late departure`)
- Üstte kapak + ad + *"50 şarkı · 2sa"* + *"7 sa önce eşitlendi"*
- Numaralı şarkı listesi: sıra · kapak · şarkı · sanatçı · süre

⚠ Bazı satırlarda süre **yok** (8, 9, 10, 21, 22, 24 vb.) — `duration_ms` null.
Sütun boş kalıyor, hizalama bozuluyor.

### Profil
- Harf avatarı (U) · Uğur Acıelma · @ugur · *"Kafama göre"*
- 4.655 saat dinleme · 2.572 farklı sanatçı
- **Hesabın**: Ayarlar · Veri · Otomasyonlar
- **Sosyal**: Keşif ve Mesajlar

### Otomasyonlar
- *"Ayın en çok dinlenenleri"* — Açık · 50 şarkı · 3 gün önce çalıştı
- *"Yılın en çok dinlenenleri"* — Açık · 100 şarkı · **Henüz çalışmadı**
- Alt not: kural değiştirme web'de

### Dinleme Geçmişi
Üç kademeli filtre — **Şarkı/Sanatçı/Albüm** × **Ay/Yıl/Tümü** × **Süreye/Çalmaya
göre**. Numaralı ızgara, gerçek kapaklarla. Sanatçıda daire, şarkı/albümde kare
görsel ✅ doğru ayrım.

⚠ Uzun adlar kırpılıyor: *"ŞEHRİME BOMBALAR"*, *"Rampapapam - Arem …"* — kart
altı iki satıra izin vermeli.

---

## 7. Tasarım gözlemleri

**Tutarlı ve iyi olanlar:**
- Deep Violet paleti her ekranda korunmuş; accent yalnız aktif durumda
- Sayılar mono + tabular — Rosso kimliğine uygun
- Arka plandaki büyük daire motifi (Ana Sayfa/Zevkin/Recap/Listeler) tutarlı
- Alt tab bar 5 sekme: Ana Sayfa · Zevkin · Recap · Listeler · Profil ✅
  aktif sekme hem renk hem üst çizgiyle işaretli
- Boş/hata durumları ikon + başlık + açıklama + eylem düğmesi ile kurgulanmış

**Sorunlar:**
1. **Harf avatarı fazla yaygın** — Ana Sayfa'daki iki liste ve Profil'de kapak
   yok. Dinleme Geçmişi'nde görseller geldiğine göre kaynak var
2. **Hata metni sebebi yanlış söylüyor** — "Bağlantını kontrol et" derken sorun
   çağrıda. Kullanıcı Wi-Fi'ını kontrol edip döner, yine aynı ekranı görür
3. **Sohbette zaman/okundu yok** — mesajlaşma yarım hissettiriyor
4. **Kırpılan başlıklar** — Dinleme Geçmişi ızgarasında iki satır gerekli
5. **Playlist detayda boş süre sütunu** — null yerine hiç göstermemek daha temiz

---

## 8. Yapılacaklar — öncelik sırası

| # | İş | Etki | Zorluk |
|---|---|---|---|
| 1 | `list_recaps` + `get_suggestions`'a `p_user_id` ekle | 🔴 iki ekran açılır | çok küçük |
| 2 | `WEB_BASE` env'e taşı, doğru domaine bağla | 🔴 KVKK + marka | küçük |
| 3 | Veri ekranı durum metnini gerçeğe bağla | ⚠ güven | küçük |
| 4 | Ana Sayfa listelerine kapak bağla | görsel kalite | orta |
| 5 | Sohbete zaman damgası + okundu | eksik his | orta |
| 6 | Dinleme Geçmişi başlıklarına 2 satır | kırpma | küçük |
| 7 | Playlist detayda null süreyi gizle | hizalama | çok küçük |

**1 ve 2 teslim öncesi yapılmalı** — ikisi de küçük, ikisi de görünür.

---

## 9. Ekran → dosya haritası

| Ekran | Dosya |
|---|---|
| Ana Sayfa | `apps/mobile/src/screens/HomeScreen.tsx` |
| Zevkin | `TasteScreen.tsx` |
| Yıl Yıl Yolculuğun | `JourneyYearsScreen.tsx` |
| Recap liste | `RecapScreen.tsx` |
| Recap story | `RecapStoryScreen.tsx` |
| Listeler | `PlaylistsScreen.tsx` |
| Playlist detay | `PlaylistDetailScreen.tsx` |
| Profil | `ProfileScreen.tsx` |
| Ayarlar | `SettingsScreen.tsx` |
| Veri | `DataScreen.tsx` |
| Otomasyonlar | `AutomationsScreen.tsx` |
| Keşif + Mesajlar | `SocialScreen.tsx` |
| Sohbet | `ChatScreen.tsx` |
| Dinleme Geçmişi | `HistoryScreen.tsx` |

**Veri katmanı:** `lib/queries.ts` (recap, sosyal, mesaj) · `lib/packages.ts`
(paketler) · `lib/library.ts` (playlist) · `lib/supabase.ts` (istemci)

**Not:** `RecapStoryScreen` görüntülerde yok — Recap listesi açılmadığı için
oraya hiç gidilemiyor. Madde 1 düzeltilince ayrıca denetlenmeli.
