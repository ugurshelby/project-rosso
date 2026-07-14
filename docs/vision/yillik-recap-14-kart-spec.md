# Yıllık Recap — 14 Kart Genişlemesi (Efendim çalışması için)

> **Amaç:** Yıllık recap şu an aylıkla birebir aynı 5 kartı kullanıyor. Eski
> tasarım dökümanı (`rosso-recap-module.md` §3.1) 14 kartlık ayrı bir yıllık
> yapı tanımlamıştı ama hiç kodlanmadı. Bu döküman üç şeyi yan yana koyuyor:
> **(A)** aylık recap'in bugün gerçekte ne gösterdiği, **(B)** yıllık recap'in
> bugün gerçekte ne gösterdiği (aylıkla aynı), **(C)** eski spec'in önerdiği
> 14 kart ve her birinin veri kaynağının **gerçekte var olup olmadığı**.
> Efendim bunu okuyup net bir spec'e (hangi kartlar v1'e girecek, hangileri
> ertelenecek, hangi veri kaynağı kullanılacak) dönüştürecek.

---

## A. Aylık Recap — Bugün Gerçekte Ne Var

**Kod otoritesi:** `src/components/story-deck/story-deck.tsx` + `src/components/story-deck/cards/*`
**Veri kaynağı:** `build_recap` RPC (migration 0053/0054/0086/0089/0090), tek RPC tüm 5 kartı besliyor.

| # | Kart | Bileşen | İçerik | Veri kaynağı |
|---|---|---|---|---|
| 1 | Kapak | `cover-card.tsx` | Dönem adı + arketip başlık (örn. "Neon Kaşifi") + çerçeve cümlesi ("29367 dakika — 20 tam gün") + identity chip'leri (max 3) | `play_events` (dönem içi) + `user_taste_profile` (mainstream_ness) |
| 2 | Hacim | `volume-card.tsx` | Toplam dakika (devasa rakam) + şarkı/sanatçı sayısı + 24 saatlik dinleme ritmi bar grafiği | `play_events` (dönem içi, saat bazlı agregasyon) |
| 3 | Top | `top-tracks-artists-card.tsx` | En çok dinlenen 5 şarkı (top-3 podyum + kapak görseli) + en çok dinlenen 5 sanatçı (bento kutuları) | `play_events` + `tracks` (dönem içi, `ms_played` toplamına göre sıralı) |
| 4 | Tür Kimliği | `genre-identity-card.tsx` | Baskın tür (hero) + oran rozeti + ilk 5 türün dağılım barları + tür çeşitliliği sayısı | `tracks.genres` (dönem içi `play_events` ile join, dakika ağırlıklı) |
| 5 | Kapanış | `closing-card.tsx` | Vibe kartı (10 arketipten biri) + istatistik şeridi (saat/şarkı/sanatçı) + "keşfet" sosyal CTA | Vibe: `matchVibeCard()` (şu an TÜM-ZAMAN taste profilinden — bkz. not aşağıda) |

**Önemli not (bu oturumda düzeltildi):** Kart arka planları artık dominant türün
gerçek rengini taşıyor (`genre-palettes.ts`), önceden her kart tipi sabit bir
renk kullanıyordu — bu bug'ı bilerek belirtiyorum çünkü yıllık kartlar
tasarlanırken aynı gradyan sistemi kullanılacak.

**Vibe kartı kalıcılık notu:** Efendim'in kararı (2026-07-14): vibe kartı
dönem-bazlı seçilmeli (Temmuz 2025 her zaman kendi kartını göstermeli). Bugün
`matchVibeCard()` `TasteProfile`'ı (tüm-zamanların tek satırı) kullanıyor —
bu, bu döküman kapsamı DIŞINDA ayrı bir teknik iş olarak düzeltilecek.

---

## B. Yıllık Recap — Bugün Gerçekte Ne Var

**Aylıkla birebir aynı 5 kart.** `build_recap('year', ...)` çağrısı aynı RPC'yi
farklı `period_start`/`period_end` (1 Ocak – 31 Aralık) ile çalıştırıyor —
kart sırası, bileşenler, veri şekli hiçbir şekilde farklılaşmıyor. Tek fark:
kapak kartındaki dönem etiketi "2025" gibi bir yıl string'i.

**Eksik olan:** Eski spec'in önerdiği yıla-özel kartlar (albüm, mevsimsel,
rekor, gizli hazine vb.) hiç yok. Aşağıdaki §C bunları tek tek inceliyor.

---

## C. Eski Spec'in 14 Kartı — Gerçekte Neresi Var, Neresi Yok

> Kaynak: `docs/vision/rosso-recap-module.md` §3.1 (2026-06-26 tarihli, hiç
> kodlanmadı). Her kart için: ne gösterecekti, hangi veriye ihtiyaç duyuyordu,
> **o veri bugün Rosso'da var mı**.

| # | Kart | Ne gösterecekti | İhtiyaç duyduğu veri | Bugünkü durum |
|---|---|---|---|---|
| 1 | Kapak | Yıl adı + yıllık füzyon başlık | `play_events` (dönem içi) | ✅ **Var** — aylık kapakla aynı motor, arketip sistemi zaten yıl-bazlı çalışıyor |
| 2 | Hacim & Peak Day | Toplam süre + yılın zirve günü ("21 Haziran, 537 dakika") | `play_events` günlük agregasyon | 🟡 **Kısmen** — toplam süre var (Hacim kartı), ama "zirve GÜN" (haftalık/günlük en yoğun gün) hiç hesaplanmıyor, yalnız zirve SAAT (`peak_hour`) var. Spotify Wrapped kaynağı ("Wrapped2025.json → party.streakNumListeningDays") **bizde hiç yok** (aşağıya bkz.) |
| 3 | Top Songs | Yılın en iyi 5 şarkısı | `play_events` + `tracks` | ✅ **Var** — aylık Top kartıyla aynı sorgu, dönem yıl olunca otomatik doğru |
| 4 | Top Artists | Yılın en iyi 5 sanatçısı | `play_events` + `tracks` | ✅ **Var** — aynı yukarıdaki gibi |
| 5 | Top Albums | Yılın en iyi 5 albümü | Albüm bazlı agregasyon RPC'si | ❌ **Yok** — `tracks` tablosunda albüm bilgisi var mı kontrol edilmeli (bkz. not); ayrı bir RPC yazılması gerekiyor, henüz yazılmadı |
| 6 | Your Obsessions | Kısa sürede aşırı yoğun dinlenip bırakılan Top 3 | "Burst detection" — belirli bir hafta/ay penceresinde anormal yoğunluk sonra düşüş | ❌ **Yok** — algoritma hiç tasarlanmadı, orta-karmaşık bir zaman-serisi analizi gerekiyor |
| 7 | Seasonal Aura | 4 mevsimin dominant türleri + renk çarkı | `play_events` mevsim bazlı grupla (Kış/İlkbahar/Yaz/Sonbahar) × `tracks.genres` | 🟡 **Kısmen** — veri (`play_events` tarih + `tracks.genres`) zaten var, yalnızca mevsim gruplaması + "chromatic wheel" görselleştirmesi eksik. Bu, EN UCUZ eklenebilecek kartlardan biri (yeni tablo/RPC gerektirmez, mevcut `genre_distribution` sorgusunun mevsim-bazlı 4 katmanı) |
| 8 | Unveiled Skips | İlk 5 saniyede en çok atlanan şarkı | `play_events.reason_end` / kısa `ms_played` filtresi | 🟡 **Kısmen** — `play_events` tablosunda `reason_end`/`ms_played` alanları var (davranışsal sinyal motoru zaten bunu kullanıyor, bkz. `impatience` skaleri), bu yüzden teknik olarak MÜMKÜN ama dönem-bazlı "en çok atlanan" sorgusu hiç yazılmadı |
| 9 | The Evergreen Set | Yıl boyu istikrarlı kalan 3 şarkı | Aylık dinleme dağılımının varyansı düşük şarkılar | 🟡 **Kısmen** — `user_track_weights` tablosunda zaten `is_evergreen` flag'i var (Taste modülünün "Değişmeyenler" şeridi bunu kullanıyor) — bu kart o mantığı yıl penceresine uyarlayabilir, veri altyapısı zaten mevcut |
| 10 | Ruh Hali Dağılımı | Duygusal ton dağılımı (Love/Party/Sad/Angry yüzdeleri) | **Yalnızca** Spotify Wrapped export'undaki `party.percentLoveTracks` vb. alanlar | ❌ **Yok** — Efendim'in Account Data/Technical Log export'u **hiç yüklenmedi** (`user_export_signals` tablosu boş, kontrol edildi). Bu kart Rosso'nun kendi verisiyle YAPILAMAZ, yalnızca Spotify'ın kendi ürettiği Wrapped JSON'undan gelebilir |
| 11 | Rank Yarışı | Sanatçı sıralamasının aylık değişimi | **Yalnızca** Wrapped'in `topArtistRace` alanı (Ocak–Kasım, URI→ISRC çözümlemesi gerekli) | ❌ **Yok** — hem export verisi yok hem de spec'in kendisi "URI→ISRC çözümlemesi gerekir" diyerek ek bir teknik risk işaretliyor. Alternatif: Rosso kendi `play_events`'inden aylık top-sanatçı sıralamasını üretebilir (Wrapped'e bağımlı kalmadan) — bu, spec'in orijinal fikrinden farklı ama uygulanabilir bir yol |
| 12 | Gizli Hazineler | "Beğendin ama hiç dinlemedin" listesi | `YourLibrary.json` (liked tracks) ∩ ¬`play_events` | ❌ **Yok** — yine export'a bağımlı. NOT: Spotify'ın "liked songs" verisi aslında `liked_songs_events` tablosunda kısmen var (worker senkronize ediyor) — export'suz bir versiyonu mümkün olabilir, incelenmeli |
| 13 | Milestones (Anket) | 4 kategorili mikro anket | — | 🔄 **Kavramsal olarak değişti** — bu kart Journey'nin ritüel kilidine taşındı (bu oturumun önceki işi), story-deck'ten TAMAMEN kaldırıldı. Yıllık recap'e geri eklenmemeli |
| 14 | Summary Card | Kapanış + çoklu story export | 9:16 export pipeline | ❌ **Yok** — export özelliği ayrı, henüz kod yok (bağımlılık onayı bekliyor, project rules §5 kuralı) |

---

## D. Veri Kaynağı Netliği — "Export" Ne Demek, Bugün Ne Var

Eski spec'in 3 kartı (10, 11, 12) **doğrudan Spotify'ın Wrapped/Account Data
export JSON'una** bağımlıydı (`Wrapped2025.json`, `YourLibrary.json`). Bugün:

- `user_export_signals` tablosu **boş** — Efendim henüz Account Data/Technical
  Log ZIP'ini yüklemedi (bu, ayrı bir bekleyen iş olarak zaten not edilmişti).
- Export yüklenmeden bu 3 kart **hiçbir şekilde** dolduramaz — placeholder
  veya "veri yok" mesajı göstermek dışında seçenek yok.
- Export yüklense bile `topArtistRace` (kart 11) URI→ISRC çözümlemesi ek bir
  teknik risk taşıyor (Spotify Dev Mode API kısıtları nedeniyle).

**Rosso'nun kendi verisiyle (export'suz) yapılabilecekler:** Kart 2 (peak day),
7 (seasonal aura), 8 (skips), 9 (evergreen) — bunların dördü de `play_events`/
`user_track_weights`'ten türetilebilir, YENİ bir export bağımlılığı yok.

**Yalnızca export ile yapılabilecekler:** Kart 10 (ruh hali), 11 (rank yarışı,
Wrapped versiyonu), 12 (gizli hazineler, `YourLibrary.json` versiyonu).

---

## E. Efendim'in Dolduracağı Kararlar

1. **Hangi kartlar v1'e girecek?** Öneri gruplaması:
   - **Ucuz + export'suz (muhtemel v1):** Seasonal Aura (7), Evergreen Set (9)
   - **Orta + export'suz:** Peak Day (2 genişletme), Unveiled Skips (8)
   - **Yeni RPC gerektiren:** Top Albums (5), Your Obsessions (6)
   - **Export'a bağımlı, export yüklenene kadar imkansız:** Ruh Hali (10), Rank Yarışı (11), Gizli Hazineler (12)
   - **Ayrı büyük iş:** Summary/export pipeline (14)
   - **Kaldırıldı:** Milestones (13) — Journey ritüeline taşındı, geri gelmeyecek
2. **Export bağımlı kartlar için:** export gelene kadar o kartlar hiç mi
   gösterilmesin (mevcut recap 5-6 kart kalsın), yoksa "kilitli/yakında" bir
   placeholder kart mı gösterilsin?
3. **Rank Yarışı için alternatif:** Wrapped'in `topArtistRace`'i beklemek
   yerine Rosso'nun kendi `play_events`'inden aylık sıralama üretsin mi?
   (Export'suz çalışır ama spec'in orijinal fikri değil.)
4. **Kaç kart hedefleniyor v1'de?** 5 (mevcut) → 8-9 (export'suz eklenebilenler) →
   14 (tam export'la) — kademeli mi, tek seferde mi?

Efendim bu tabloyu inceleyip net bir kart listesi + öncelik sırası belirleyince,
uygulama planı (`karar-9-story-deck-vibe-karti-backend.md` §4'teki SD-B5/SD-B6
fazları) buna göre netleşir.
