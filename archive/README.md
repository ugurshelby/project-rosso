# Rosso — Arşiv

> **Ne bu klasör?** Proje genelinde **artık geçerliliği olmayan** ama çöpe
> atmak istemediğimiz dosyalar. Efendim'in tanımı (2026-07-19):
> *"belki ilerde lazım olur diyebileceğimiz türde dosyaları tutacağımız bir klasör."*
>
> **⚠ Buradaki hiçbir dosya OTORİTE DEĞİLDİR.** Güncel gerçek koddadır; onun
> ardından `docs/plans/` · `docs/decisions/` · `docs/reference/` gelir.
> Bir soruyu cevaplamak için buraya bakıyorsan, muhtemelen yanlış yerdesin.
>
> **Ne işe yarar?** Bir kararın *neden* alındığını saklar — bu koddan okunamaz.
> *"Geçmişte şuna benzer bir durumda ne yapmıştık?"* sorusunun cevabı burada.

---

## İç klasörler (konu bazlı)

| Klasör | İçerik |
|---|---|
| `planlar/` | Tamamlanmış plan ve karar belgeleri — bitmiş işin "nasıl yapıldı"sı |
| `arastirma/` | Dış araştırma raporları (platform, tür, rate-limit, SaaS, akademik) |
| `spec-tasarim/` | Eski spec / redesign / audit belgeleri — uygulanmış veya terk edilmiş |
| `oturum-notlari/` | Gece özetleri, envanterler, geçmiş oturum plan/rapor kayıtları |
| `tasarim/` | Eski tasarım sistemi kopyaları ve rehberleri |
| `skills-eski/` | Kullanımdan kalkmış skill dosyaları ve veri setleri |

## Buraya ne zaman dosya gelir?

`docs/` klasörlerinin yaşam döngüsü kuralı (bkz. `local/project rules` §4 ve
`docs/README.md`):

```
docs/decisions/   karar verildi, uygulanmadı   ★ otorite
docs/plans/       uygulanıyor                  ★ güncel takip
      ↓ iş bitti
archive/planlar/  veya  docs/reference/        ☆ referans / arşiv
```

Bir iş bitince maddesi `docs/plans/`'ten silinir; belge ya `archive/`'a taşınır
(salt tarihsel kayıt) ya da `docs/reference/`'a (hâlâ başvurulan canlı gerekçe).

**Silme değil taşıma:** Geçerliliğini yitiren belge silinmez, buraya gelir.
Ancak arşivdeki bir dosya da kalıcı değildir — gerçekten değersizleşirse
Efendim'in onayıyla silinebilir.
