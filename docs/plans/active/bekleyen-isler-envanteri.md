# Rosso — Bekleyen İşler Envanteri

> **Ne bu?** Kod tarafında henüz **bitmemiş** veya **karara bağlanmamış** işlerin
> öncelik sıralı tek sayfası (2026-07-17). Mantık: **küçük ve net işleri bitirip
> momentum kazan**, büyük kararları küçük gruplar hâlinde al, henüz "iş" bile
> olmayan vizyon maddelerini bu listeden çıkar.
>
> **Uyarı:** Ana plan (`rosso-production-continuous-plan.md`) yer yer eskimiş —
> örn. admin ayrı servis orada "bekliyor" görünür ama fiilen canlıda. Karar öncesi
> kod/DB'den doğrula.
>
> **Durum kodları:** 🟥 kod yok · 🟨 kısmen/backend bekliyor · 🧭 karar bekliyor

---

## 🟢 ŞİMDİ — 1-2 hafta, "bitti" hissi verecek küçük net işler

1. 🔴 **gender / gender_pref bug** — test profillerinde karışık dil (TR/EN) → iki grup birbirini görmüyor. İki gerçek kullanıcıdan biri etkileniyor olabilir; **en yüksek öncelik**. *(kaynak: madde Sosyal/Eşleşme)*
2. **`get_recap_by_label` 404** — eski dönem recap'leri 404 veriyor (şu an `get_latest_*` ile geçici). Küçük, net, kapatılabilir. *(Story-Deck backend)*
3. **YT Music token sessiz fail** — token yenileme sessizce başarısız (log eksik) + `YTMUSIC_API_CALL_FAILED` tekrarı. Sessiz hata en tehlikelisi: fark edilmeden veri kaybı riski. *(Platform/Worker)*
4. **SMTP Gmail → Resend geçişi** — Manuel QA E.1. Küçük, mekanik. *(Platform/Worker)*

---

## 🟡 SIRADA — karar + küçük implementasyon

5. **Vibe Kartı — nereye yazılır kararı** 🧭 — `recaps.payload` vs `user_taste_profile`. Küçük karar, sonra kod kolay. (Ek: deterministik eşleştirme kural tablosu — şu an hash placeholder.)
6. **Storage sağlayıcı seçimi** 🧭 — Supabase Storage vs Vercel Blob + ToS riski notu. Bir kere karar ver, geri dönme. (lazy-cache canlı; sağlayıcı seçimi açık.)
7. **RLS temizliği (#10)** — 72 policy `(select auth.uid())` sarmalama. Düşük risk, yüksek etki. "İşler bitince" demiştin; küçükler bitince bunu al.

---

## 🔴 BİLİNÇLİ ERTELENEN — tetik gelmeden dokunma

- **#8 Mobil uygulama kararı** — 2 kullanıcıyla şu an gereksiz karar yükü. Ayrı Plan Mode oturumu istemesi zaten "şimdi değil" sinyali. (5 seçenek: PWA / Capacitor / Expo / monorepo / ertele.)
- **Admin V2 (ADMIN-V2)** — ölçeklenebilir kontrol kulesi; uzun vade.
- **Export V2 (EXPORT-V2)** — Account Data + Technical Log tam parser genişlemesi (parser düzeltildi; tablolar + UI kilidi kaldı).
- **Apple Music / MusicKit** — Apple Developer Program gerekli.
- **Teknik borç** — hepsi tetikleyici olay bekliyor, sen tetiklemeden dokunma:
  - Spotify Extended Access → ilk 10 gerçek kullanıcı
  - TimescaleDB → `play_events` 10M+ satır
  - CI/CD migration otomasyonu → GitHub Actions billing
  - Railway çoklu replica → eşzamanlı yük
  - AcoustID → entity resolution son çare
  - Fable 5 güvenlik denetimi + rate-limit dayanıklılık → backend bitince

---

## 📄 BU LİSTEDE DEĞİL — ayrı dosyaya taşındı

- **Kimlik Anlatısı Yüzeyi (eski "FAZ KALİTE")** → `docs/vision/philosophy/rosso-creative-vision.md` §12. Bu bir **vizyon/ton** dosyasıdır, haftalık "yapılacaklar" değil. Somut iş çıkarsa buraya geri taşınır.
- **Fikir Backlog** → `docs/vision/backlog/feature-ideas-backlog.md`. "Felsefe süzgecinden geçmeli" notlu; henüz "iş" değil.

---

## ⚪ Sıralanmamış — orta boy, sırası gelince değerlendir

> Bu maddeler yukarıdaki üç kovaya girmedi; kaybolmasın diye burada. Aciliyet düştükçe
> ŞİMDİ/SIRADA'ya taşınır.

**Sosyal / Eşleşme** — Eşleşme motoru üç-kulvar sıralama (top-5; açık soru: kulvar başına min. eşik 🧭) · FAZ 2 `build_discover_contrast_batch` + Discover UI · FAZ 3 sosyal çevre besleme (`follows`) · `rosso-social-media.md` § güncelle

**Story-Deck / Recap** — Yıllık recap 14 karta genişletme (şu an 11/v1) · gerçek oturumla görsel doğrulama

**Recap / Journey** — 9:16 story export · Journey viewport/zoom kesilme canlı doğrula · Journey kart başlıkları revize · Seasons + Evergreen (v1.1)

**Admin** — D5 eşik/alarm durum ışıkları · D6 Railway canlı veri entegrasyonu *(küçük; ADMIN-V2'den ayrı)*

**UI İyileştirme** *(`ui-improvement-plan.md`)* — renk/token denetimi · tipografi · APCA kontrast · sayfa görsel denetimleri · Lighthouse + reduced-motion turları · profil fotoğrafı yükleme · `/migrate` → `/playlists#tasi` birleştirme

---

*Bu envanter bir snapshot'tır; otorite değil. Güncel gerçek: kod + ilgili plan dosyaları.*
