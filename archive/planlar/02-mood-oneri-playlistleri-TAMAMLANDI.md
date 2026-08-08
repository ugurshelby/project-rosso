# FAZ MOOD — His/an bazlı öneri playlist'leri — ✅ TAMAMLANDI (2026-07-26)

> **DURUM:** Katman 1-3 tamamı UYGULANDI ve CANLI (2026-07-26). Arşive taşındı
> (2026-07-27 gece oturumu, Belge Yaşam Döngüsü §4.5). Kalan tek şey Efendim'in
> gözle görsel onayı (Jarvis ekran göremez — project rules §4) — bu bir plan maddesi
> değil, o yüzden `plans/`'ten çıkarıldı.
> **Kanıt (2026-07-27 doğrulandı):** migration `0137_mood_playlist.sql` +
> `src/app/(dashboard)/mood/page.tsx` + `mood/[key]/page.tsx` +
> `api/mood/create-playlist/route.ts` diskte, build'de derleniyor.
>
> **Kaynak:** Efendim (2026-07-26) — "late night driving", "altüst" gibi mood/his
> bazlı, kullanıcının kendi dinlemelerinden çıkan öneri playlist'leri.
> **Yöntem:** §1.5 (kullanıcının gerçek davranışını ölç, mood uydurma) · §1.7 (katman).
> **Onay:** Efendim tasarımı onayladı (2026-07-26). Gece oturumu, tam yetki.

---

## Konsept (Rosso felsefesi — "dinleyen insanı anlatır")

**Ne DEĞİL:** Spotify'ın jenerik "Chill Vibes / Workout" editör playlist'leri (herkese aynı).
**Ne:** Kullanıcının **gerçek anlarının aynası.** "Gecenin üçünde şunları dinliyorsun."
Sabit iskele + kişisel içerik: herkeste aynı 5 "an", ama her birinin İÇERİĞİ
kullanıcının kendi verisinden. Benim "Gece"m post-rock, başkasınınki techno.

**Nerede yaşar:** Rosso'da bir yüzey. Detay sayfasında **"Spotify'a ekle"** butonu —
kullanıcı isterse aktarır (mevcut migration engine). Otomatik Spotify yazımı YOK
(kota/§1.6 riski yok, kullanıcı kontrolünde).

---

## ÖLÇÜLEN GERÇEK (2026-07-26, user 08850f96 — sistem bu davranıştan doğdu)

Dinleme karakteri **saate göre** 3 ruh haline ayrılıyor (gün/hafta değil — hafta
sonu farkı ölçüldü, yok):
- **Gündüz (11-16):** metalcore/punk/hard rock 1.5x (sert, enerjik)
- **Akşam (17-21):** alternative hip-hop 1.3x (groove)
- **Gece yarısı (0-4):** post-rock **2.9x**, jazz 2.4x, ambient, klasik (atmosferik, içe dönük)

Ek eksenler ölçüldü: **takıntı** (aynı gün 19x'e kadar tekrar = trap/drill),
**enerji** (süre proxy: drill 151sn ↔ post-rock 372sn), **sözsüzlük** (instrumental küme).

---

## 5 SABİT MOOD (evrensel iskele — verinde bol içerik, boş mood riski yok)

| Mood | Sinyal (eksen kesişimi) | Örnek şarkı sayısı (Uğur) |
|---|---|---|
| 🌙 **Gecenin Üçü** | geç saat (0-4) + uzun/sözsüz | 739 |
| 🏎️ **Gece Sürüşü** | akşam-gece (20-4) + synthwave/elektronik/indie rock | 842 |
| 🥊 **Gündüz Yakıtı** | gündüz (10-17) + sert/kısa (metal/trap/punk) | 741 |
| 🌅 **Sabah** | erken saat (5-11) | 4678 |
| 🎯 **Odak** | sözsüz (instrumental/ambient/post-rock), her saat | 747 |

---

## KATMAN SIRASI (§1.7)

### Katman 1 — Backend: mood_playlist RPC (Spotify'a dokunmaz, risksiz)
- [ ] `mood_playlist(p_user_id, p_mood_key, p_limit)` RPC. Her mood için o anın
      profiline (saat aralığı + tür kümesi + enerji/süre eşiği) uyan, kullanıcının
      dinlediği şarkıları skorlar. Karakter-farkında motorun (0136) mood-uyarlaması:
      tür/saat/enerji/dil boyutları mood profiline göre.
- [ ] 5 mood profili sabit tanım (saat aralığı + tür kümesi + süre eşiği).
- [ ] IDOR guard, §1.66 GRANT. Canlı: 5 mood için gerçek liste üret, gözle doğrula.

### Katman 2 — Rosso yüzeyi (Dashboard katmanı, dashboard-design.md BAĞLAYICI)
- [ ] Rota/yüzey: `/mood` veya Keşif içinde 5 mood kartı.
- [ ] Kart tıkla → mood detay (şarkı listesi, kapak, istatistik).
- [ ] Kişisel dokunuş: "Senin gecen post-rock" gibi mood özeti.
- [ ] Loading/empty/error. rosso-frontend denetimi.

### Katman 3 — "Spotify'a ekle" (detay sayfasında)
- [ ] Mood detayında buton → mevcut migration/create engine ile Spotify'a playlist.
      §1.6 rate-limit korumalı (mevcut engine zaten korumalı).

---

## AÇIK TASARIM KARARLARI (uygulamada netleşir)
1. Mood profillerinin tür kümeleri kişiye mi uyarlanır (kullanıcının o saatte en çok
   dinlediği türler) yoksa sabit mi? (v1: sabit tür kümesi + kişisel şarkı havuzu.)
2. Mood yüzeyi ayrı rota mı (`/mood`) Keşif içi mi? (Katman 2'de karar.)
3. Kişiselleştirilmiş isim (v2 — "Senin Gece Sürüşün") — v1 sabit isim.
