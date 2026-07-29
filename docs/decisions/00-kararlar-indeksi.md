# Kararlar — İndeks

> **Amaç:** Üzerinde çalışılabilecek **açık** kararların tek kaynağı.
>
> **Kural — Belge Yaşam Döngüsü** (Efendim, 2026-07-19; detay
> [`../README.md`](../README.md)): bu klasör **yalnız günceli** takip eder.
> Karar uygulanınca belge buradan çıkar → iş planıysa `archive/planlar/`'a,
> vizyon/gerekçe metniyse `reference/`'a taşınır ve **otorite olmaktan çıkar**
> (referans olur — bağlayıcı değil, aydınlatıcı).
>
> **Son güncelleme:** 2026-07-28 — YT/Apple kaldırma kararı (07) kapandı + arşive
> taşındı (Rosso saf Spotify). Önceki: 2026-07-19 link onarımları.

---

## 🔵 AÇIK KARARLAR (Efendim'in aksiyonu bekliyor)

| Konu | Doküman | Efendim aksiyonu |
|---|---|---|
| **İki yeni ZIP ürün entegrasyonu** | [`veri-envanteri-iki-yeni-zip-entegrasyonu.md`](veri-envanteri-iki-yeni-zip-entegrasyonu.md) | Account Data + Technical Log verisi (beğeni/playlist olayları, araba seansları, Wrapped/Inferences sinyalleri) DB'de dolu ama **hiçbir ekranda okunmuyor**. Nereye bağlanacağını Claude ile tartışıp karar ver (envanter §5'te 5 açık soru). |
| **Spotify Extended Quota** | [`karar-spotify-extended-quota.md`](karar-spotify-extended-quota.md) | Ürün konumlandırma kararı ("kütüphane yönetim aracı" olarak mı?) + başvuru zamanlaması. Acele yok — 25 kullanıcıya kadar sorun değil. |
| **Vibe Kartı — nereye yazılır** | *(dosyası yok, envanterde madde 5)* | `recaps.payload` vs `user_taste_profile`. Küçük karar, sonrası kolay. |
| **Storage sağlayıcı** | *(fiilen kapandı, teyit gerek)* | Supabase Storage seçildi ve **canlıda kullanılıyor** (migration 0084) — envanterdeki "açık" maddesi güncellenmeli mi? |

---

## 🟢 VERİLMİŞ KARARLAR (kod bekliyor, karar tarafı kapalı)

| Konu | Doküman | Durum |
|---|---|---|
| **#8 Mobil uygulama** | [`karar-mobil-uygulama-stratejisi.md`](karar-mobil-uygulama-stratejisi.md) | ✅ Karar verildi (2026-07-19) + 🟨 **KOD ~%100** (2026-07-27): `apps/mobile` Expo, M0-M7 + M3 + M6 (okuma+mesaj GÖNDERME) canlı. Teknik plan: [`../plans/05-mobil-v1-teknik-plan.md`](../plans/05-mobil-v1-teknik-plan.md). **Kalan tek iş: M8 APK build (Efendim EAS).** |
| **Revizyon notu — blok 2-3** | [`efendim-revizyon-notu-blok-2-3.md`](../reference/efendim-revizyon-notu-blok-2-3.md) | ★ **HÂLÂ OTORİTE** (uygulanmadı): içerik felsefesi + 🔴 sanatçı görsel hatası + performans. Plan: [`../../archive/planlar/02-icerik-felsefesi-ve-performans.md`](../../archive/planlar/02-icerik-felsefesi-ve-performans.md). Blok 1 ✅ uygulandı, blok 4-5 ✅ `reference/`'a taşındı. |

---

## 🗄 KAPANMIŞ — `archive/planlar/`'a taşındı

| # | Konu | Nasıl kapandı |
|---|---|---|
| — | **Görsel dolum önceliği** ("kullanıcının gördüğü önce") | ✅ 2026-07-29 — Efendim C seçeneğini onayladı: hızlandırma değil **öncelik**. Kritik sorusu ("bu hesap UI'ı yavaşlatır mı?") ölçümle cevaplandı: `play_events` taraması 5.371 ms vs recap payload'ı 106 ms → 50 kat fark, recap seçildi. Migration 0147 canlıda (58 ms). → [`karar-gorsel-dolum-onceligi.md`](karar-gorsel-dolum-onceligi.md) |
| **07** | YT Music + Apple Music kaldırma (saf Spotify) | ✅ 2026-07-28 — Efendim: "komple Rosso'dan ayır, tamamen Spotify ile devam." Worker/API/UI/DB + **playlist taşıma özelliği** kaldırıldı (migration 0146, CHECK='spotify'). → [`07-yt-music-apple-music-kaldirma-TAMAMLANDI.md`](../../archive/planlar/07-yt-music-apple-music-kaldirma-TAMAMLANDI.md) |
| **7** | Zıt-kutup öneri motoru | ✅ 2026-07-15 — genre contrast ana skor, davranış eşiği 0.85 (ölçüldü), sosyal çevre birincil + zıt-kutup fallback. → [`karar-7-zit-kutup-oneri-motoru.md`](../../archive/planlar/karar-7-zit-kutup-oneri-motoru.md) · **kod hâlâ bekliyor:** [`03-oneri-motoru-zit-kutup-ve-sosyal-cevre.md`](../plans/03-oneri-motoru-zit-kutup-ve-sosyal-cevre.md) |
| **9** | Story-deck + Vibe Kartı backend | ✅ 2026-07-15 — vibe persist çözüldü, 10 sanat eseri canlı. → [`karar-9-story-deck-vibe-karti-backend.md`](../../archive/planlar/karar-9-story-deck-vibe-karti-backend.md) |
| **10** | RLS performans temizliği | ✅ 2026-07-19 — migration `0112`, 77 policy sarmalandı. → [`karar-10-rls-performans-temizligi.md`](../../archive/planlar/karar-10-rls-performans-temizligi.md) |
| — | Görsel kalıcı altyapı | ✅ 2026-07-14 — migration `0084`, lazy-cache canlı. → [`gorsel-kalici-altyapi-uygulandi.md`](../../archive/planlar/gorsel-kalici-altyapi-uygulandi.md) |
| **8-eski** | Mobil 5-seçenek analizi | 🗄 Geçersiz — karar verildi, analiz arşivlendi. → [`karar-8-mobil-uygulama-eski-secenek-analizi.md`](../../archive/planlar/karar-8-mobil-uygulama-eski-secenek-analizi.md) |

---

## İlişkili planlar

- [`../plans/00-rosso-ana-plan.md`](../plans/00-rosso-ana-plan.md) — ana yol haritası
- ✅ Bug/hata raporu + planı UYGULANDI (2026-07-25) → `archive/planlar/06-...-TAMAMLANDI.md`
  + `archive/spec-tasarim/bug-error-mistake-report-UYGULANDI.md` (referans)
