# Rosso Docs

## Nereye bakmalıyım?

| Soru | Bak |
|---|---|
| **Şimdi ne yapıyoruz?** | [`plans/active/rosso-production-continuous-plan.md`](plans/active/rosso-production-continuous-plan.md) — tek yol haritası |
| **Efendim'in yapması gerekenler?** | [`specs/efendim-eylem-listesi.md`](specs/efendim-eylem-listesi.md) |
| Stack, mimari, veri akışı? | [`vision/rosso-technical.md`](vision/rosso-technical.md) |
| Ürün kimliği / anlatı dili? | [`vision/rosso-identity.md`](vision/rosso-identity.md) · [`vision/rosso-narrative.md`](vision/rosso-narrative.md) |
| Modül kararları (sosyal, recap)? | [`vision/rosso-social-media.md`](vision/rosso-social-media.md) · [`vision/rosso-recap-module.md`](vision/rosso-recap-module.md) |
| Aktif teknik spec'ler? | [`specs/`](specs/) |
| UI alt-planı (74 bekleyen madde) | [`plans/active/ui-improvement-plan.md`](plans/active/ui-improvement-plan.md) |
| Tasarım? | [`design/README.md`](design/README.md) → [`design/rosso-design-system.md`](design/rosso-design-system.md) |
| Export / worker? | [`engineering/export-system.md`](engineering/export-system.md) |
| Skill seçimi (agent)? | [`vision/skills.md`](vision/skills.md) |
| Platform kısıtları (Spotify/YT/Apple)? | [`platform-dev-docs/`](platform-dev-docs/) — **ham arşiv, dokunma** |
| Marketing metinleri? | [`marketing/metin-envanteri.md`](marketing/metin-envanteri.md) |
| Özellik fikirleri (backlog)? | [`vision/feature-ideas-backlog.md`](vision/feature-ideas-backlog.md) |
| Araştırma (otorite DEĞİL)? | [`research/`](research/) |
| Tarihli denetim / envanter? | [`audits/`](audits/) |
| Geçmiş oturumların kaydı? | [`superpowers/`](superpowers/) — **arşiv, otorite değil** |

---

## Otorite zinciri

```
kod  >  specs/  >  vision/  >  research/  >  superpowers/ (arşiv)
```

**Kod her zaman kazanır.** Bir doküman kodla çelişiyorsa doküman eskimiştir —
düzelt ya da sil, ikisinin arasında bırakma.

`superpowers/` **arşivdir**: tamamlanmış oturumların plan/tasarım notları. Bir kararın
*neden* alındığını saklar (bu koddan okunamaz), ama güncel gerçeği değil. Bir soruyu
cevaplamak için oraya bakıyorsan, muhtemelen yanlış yerdesin.

`platform-dev-docs/spotify zip/` ham export arşividir (yerel, `.gitignore`'da).

---

## 2026-07-12 büyük temizlik

Docs 108 markdown'a şişmişti ve takip edilemez hâle gelmişti (Efendim'in tespiti).
**30 dosya silindi, 14.969 satır temizlendi** → **78 markdown** kaldı.

**Silme ölçütü** — her biri tek tek doğrulandı, kör silme yapılmadı:

| Ne silindi | Neden | Kanıt |
|---|---|---|
| 11 tek seferlik **Cursor promptu** | İş bitti → prompt ölü | `freshness-bar.tsx`, `journey-view.tsx`, `playlists/[id]/` canlıda |
| 9 **genre planı** + 4 genre spec'i | Aynı işin parçaları; mimari zaten `rosso-technical.md`'de | `artist_profile.py` canlı, genre %76,1 |
| 4 **platform-senkron** dosyası (~225 KB) | İş canlı — 5 cron çalışıyor | `worker/app/cron/` |
| 3 plan/spec **çifti** | Aynı iş için iki dosya | — |

**Korunanlar:** gerekçesi koddan okunamayanlar. Örneğin
[`superpowers/specs/2026-07-02-platform-senkron-karar-ozeti.md`](superpowers/specs/2026-07-02-platform-senkron-karar-ozeti.md)
— Efendim'le alınan ürün kararları.

Genre tarihçesi tek dosyada toplandı:
[`superpowers/plans/ARCHIVE-genre-dna-2026-07.md`](superpowers/plans/ARCHIVE-genre-dna-2026-07.md).

---

## Kurallar (bir daha şişmesin diye)

1. **Bir iş bitince planını sil.** Tarihsel gerekçe kalacaksa tek bir ARŞİV dosyasında topla.
2. **Tek seferlik prompt dosyası yazma** — iş bitince ölü doküman olur. Konuşmada kalsın.
3. **Aynı iş için plan + spec + araştırma üçlemesi tutma.** Karar özeti yeter.
4. **Kodla çelişen dokümanı düzelt ya da sil.** Yarı doğru doküman, yanlıştan kötüdür.
5. Yeni kalıcı entegrasyon/tablo → `vision/rosso-technical.md`'yi güncelle (project rules kuralı).
