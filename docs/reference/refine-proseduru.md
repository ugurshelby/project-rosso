# Refine Prosedürü

> **Tetik:** Efendim *"refine prosedürünü uygula"* dediğinde bu belge çalışır.
> İlk tanım: 2026-08-19 (Efendim seyahatteyken, chat üstünden yönlendirme).

## Ne demek

Sistemin **tamamını** modüler biçimde elden geçirmek: her sayfa, her
bileşen, her veri akışı, her API/fetch çağrısı, her katman. Amaç yalnız
"hata bulmak" değil; **eksik, yetersiz, çirkin veya yanlış** olanı tespit
edip **düzeltmek**.

## Kapsam — 8 katman

| # | Katman | Ne aranır |
|---|---|---|
| 1 | **Statik sağlık** | type-check · lint · test · build · ölü kod · kullanılmayan export |
| 2 | **Veri akışı** | "yazılıyor ama okunmuyor" · SELECT listesi eksikleri · ayar→üretim kopukluğu |
| 3 | **API / fetch** | hata yönetimi · sessiz `catch` · timeout · retry · rate-limit · yetki |
| 4 | **DB / RPC** | migration disk↔canlı · imza sayısı · RLS · CHECK · index · yetim kayıt |
| 5 | **Frontend düzen** | yatay taşma · üst üste binme · çökmüş kutu · dar ekran · sticky |
| 6 | **Erişilebilirlik** | focus ring · dokunma hedefi (44px) · kontrast · aria · landmark |
| 7 | **Tutarlılık** | aynı iş için farklı bileşen · kopya kod · dil/metin sapması · token dışı renk |
| 8 | **Mobil** | web'de olan mobilde yok mu · gesture · haptik · izin listesi |

## Yöntem — bağlayıcı kurallar

1. **Ölçüme güven, kaynağa değil.** Kod "şunu yapıyor" diyorsa çalıştırıp
   gör. `success` dönmesi kanıt değildir.
2. **Bulgu ≠ kırık.** Her bulgu doğrulanır; yanlış pozitifler *ayrıca*
   raporlanır (kaç tanesinin çürüdüğü bilgi taşır).
3. **Düzeltme ölçümle kapanır.** Düzelttim demeden önce yeniden ölç.
4. **Nöbetçi sınaması.** Kritik düzeltmeye test yazıldıysa, düzeltmeyi
   geçici geri alıp testin KIRILDIĞINI gör. Kırılmıyorsa test o bağı
   sınamıyordur.
5. **Görünmeyen öğe sınanamaz.** Bayrak/koşul arkasındaki UI için önce
   koşulu aç, sonra bak (bkz. 2026-08-18 `/login` dersi).
6. **Kapsam dışına taşma.** Refine *iyileştirir*, yeniden yazmaz. Mimari
   değişiklik gerekiyorsa bulgu olarak raporlanır, uygulanmaz.
7. **Her modül kendi doğrulamasını geçmeden sonrakine geçilmez.**

## Çıktı

- `docs/reference/refine-<tarih>.md` — bulgu raporu (modül modül)
- Düzeltmeler doğrudan koda + `logs/<tarih>.md`
- Uygulanmayan/karar bekleyen bulgular **açıkça** listelenir

## Öncelik dili

| Seviye | Anlam |
|---|---|
| **P0** | Kullanıcı görünür kırık — işlev kaybı, veri yanlışı, hata ekranı |
| **P1** | Ürün değeri kaybı — eksik/yetersiz özellik, yanıltıcı gösterim |
| **P2** | Cilâ — estetik, erişilebilirlik, tutarlılık |
| **P3** | Borç — ölü kod, kopya, belge sapması |
