# FAZ PAKET — Komponent paketleri (Aşama 3) · TAMAMLANDI

> ☆ **Referans — otorite DEĞİL.** Bu bir kararın *neden* alındığını saklar,
> güncel gerçeği değil. Güncel performans durumu için o kısmı **yeniden ölç**
> (project rules §6.1). Ana plandan 2026-08-02'de taşındı.

**Kapandı:** 2026-08-01 · **7/7 paket + 7/7 Railway cron'u**

Otorite (yöntem): [`../../docs/reference/performans-anatomisi.md`](../../docs/reference/performans-anatomisi.md) §12.4

## Fikir

DB'de komponent başına hazır paket tutulur; cron günceller, UI hesaplamaz.
Sayfa açılışı ağır sorgu koşturmak yerine hazır satırı okur.

## Ölçümler

⚠ Aşağıdaki sayılar **2026-08-01 ölçümüdür, damgalıdır.** Karar anında
yeniden ölç — bu tablo neyin yapıldığını anlatır, bugün ne olduğunu değil.

| # | Paket | Migration | Önce → Sonra |
|---|---|---|---|
| 1 | `journey_year_pkg` | 0159+0160 | 3303 ms → 0,128 ms |
| 2 | `user_taste_pkg` | 0161+0162 | 423 ms → 0,102 ms |
| 3 | `user_pattern_pkg` | 0163+0164 | 187 ms → 0,016 ms |
| 4 | `user_stats_pkg` | 0165+0166 | 121–1276 ms → 0,015 ms |
| 5 | `user_period_pkg` | 0167+0168 | 2211 ms → 0,012 ms |
| 6 | `mood_pkg` | 0169+0170+0171 | ~300 ms → 0,071 ms |
| 7 | `playlist_reco_pkg` | 0172+0173+0174 | 6163 ms → 0,081 ms |

**Kapsanan sayfalar:** `/dashboard` · `/taste` · `/profile` · `/u/[username]` ·
`/journey` · `/mood/[key]` · `/playlists/[id]`

## Çıkarılan dersler (asıl değerli kısım)

**§6.1'in bilançosu: belge 7 pakette de saptı** — 14 kat abartıdan 1,4 kat
eksiğe. Ve **üç pakette sözleşmedeki anahtar yanlıştı** (`p_source`, dönem, mod
parametreleri). Hepsi şema şişirmeden, **kapsam daraltarak** çözüldü.

**Cron bayat paketle sınanmalı.** İlk tetikte `mood_pkg` ve `playlist_reco_pkg`
`empty · skipped` döndü — bu üretim yolunu KOŞTURMAZ (§4.1). Bayat paketle
tekrar sınandı: `mood_pkg → success · users:1 · moods:5 · skipped:2` ·
`playlist_reco_pkg → success · packages:1 · skipped:0`.

**0171 diske yazılmamıştı** — canlıda kayıtlıydı ama dosyası YOKTU (§4.4
ihlali). Depodan kurulacak yeni ortam sessizce sıra-hatalı üreticiyle açılırdı.
`0155–0174` aralığı disk ↔ canlı tarandı. Ders: faz sonunda **aralık taraması**
şart; son numaraya bakmak boşluk yokluğunu kanıtlamaz.
