# Rosso Docs

> **Klasör düzeni 2026-07-17'de yeniden kuruldu.** Aktif/bitmiş planlar ayrıldı,
> kararlar ve felsefe kendi klasörlerine alındı. Taşıma tamamlandı; geçici günlük
> dosyaları (`_envanter-taramasi.md`, `_belirsiz-durum.md`) kaldırıldı.

## Klasör haritası

```
docs/
├── plans/active/       → şu an gerçekten üzerinde çalışılan planlar
├── plans/done/         → tamamlanmış planlar (arşiv, silinmez)
├── decisions/          → açık/ertelenmiş kararlar (karar-N, acik-kararlar-indeks, storage önerisi)
├── vision/philosophy/  → uzun vadeli felsefe (nadiren değişir)
├── vision/backlog/     → plana alınmamış fikirler + öneriler
├── reference/          → canlı "nasıl çalışıyor" referansları (teknik, modül kararları, veri rehberleri, skills)
├── archive/            → zaman damgalı / uygulanmış / superseded raporlar ve spec'ler
├── design/             → tasarım sistemi ve yönergeler
├── platform-dev-docs/  → platform ham arşivi — DOKUNMA
└── superpowers/        → geçmiş oturum plan/spec/rapor arşivi (zaten arşiv; olduğu gibi kaldı)
```

> `research/`, `audits/`, `engineering/`, `marketing/` klasörleri #4 kuralıyla
> `reference/` (canlı) ve `archive/` (zaman damgalı) altına dağıtıldı; kalmadılar.
> `test-users/` operasyonel fixture olduğu için `docs/` dışına, kökteki
> **`test-fixtures/`**'a taşındı. Tamamlanmış ana-plan fazları
> `plans/done/rosso-plan-tamamlanan-fazlar.md`'de.

## Nereye bakmalıyım?

| Soru | Bak |
|---|---|
| **Şimdi ne yapıyoruz?** | [`plans/active/rosso-production-continuous-plan.md`](plans/active/rosso-production-continuous-plan.md) — tek yol haritası |
| **Bekleyen işler (öncelik sıralı)?** | [`plans/active/bekleyen-isler-envanteri.md`](plans/active/bekleyen-isler-envanteri.md) |
| **Ürün felsefesi / vizyona yakınlık?** | [`vision/philosophy/rosso-philosophy.md`](vision/philosophy/rosso-philosophy.md) — kuzey yıldızı + yakınlık takibi |
| **Yaratıcı / uygulamalı ürün vizyonu?** | [`vision/philosophy/rosso-creative-vision.md`](vision/philosophy/rosso-creative-vision.md) — landing, dil, bekleme, Veri→Anlam→Kimlik |
| **Açık kararlar (#7–10)?** | [`decisions/acik-kararlar-indeks.md`](decisions/acik-kararlar-indeks.md) |
| **Tamamlanmış planlar?** | [`plans/done/`](plans/done/) — arşiv |
| Gece turu önerileri (2026-07-15)? | [`archive/GECE-OZETI-2026-07-15.md`](archive/GECE-OZETI-2026-07-15.md) — jargonsuz, Efendim için |
| Efendim'in yapması gerekenler? | [`decisions/spotify-extended-quota-basvurusu.md`](decisions/spotify-extended-quota-basvurusu.md) — açık karar · tamamlananlar: [`plans/done/eylem-listesi-2026-07-12-tamamlanan.md`](plans/done/eylem-listesi-2026-07-12-tamamlanan.md) |
| Stack, mimari, veri akışı? | [`reference/rosso-technical.md`](reference/rosso-technical.md) |
| Ürün kimliği / anlatı dili? | [`vision/philosophy/rosso-identity.md`](vision/philosophy/rosso-identity.md) · [`vision/philosophy/rosso-narrative.md`](vision/philosophy/rosso-narrative.md) |
| Arka plan (Efendim dili)? | [`ROSSO-ARKA-PLAN-REHBERI.md`](ROSSO-ARKA-PLAN-REHBERI.md) |
| Modül kararları (sosyal, recap)? | [`reference/rosso-social-media.md`](reference/rosso-social-media.md) · [`reference/rosso-recap-module.md`](reference/rosso-recap-module.md) |
| Canlı teknik referanslar (veri rehberleri, harita)? | [`reference/`](reference/) |
| UI alt-planı? | [`plans/active/ui-improvement-plan.md`](plans/active/ui-improvement-plan.md) |
| Tasarım? | [`design/README.md`](design/README.md) → [`design/rosso-design-system.md`](design/rosso-design-system.md) |
| Export / worker? | [`reference/export-system.md`](reference/export-system.md) |
| Skill seçimi (agent)? | [`reference/skills.md`](reference/skills.md) |
| Platform kısıtları (Spotify/YT/Apple)? | [`platform-dev-docs/`](platform-dev-docs/) — **ham arşiv, dokunma** |
| Marketing metinleri (canlı envanter)? | [`reference/metin-envanteri.md`](reference/metin-envanteri.md) |
| Özellik fikirleri (backlog)? | [`vision/backlog/feature-ideas-backlog.md`](vision/backlog/feature-ideas-backlog.md) |
| Araştırma / tarihli denetim (otorite DEĞİL)? | [`archive/`](archive/) |
| Geçmiş oturumların kaydı? | [`superpowers/`](superpowers/) — **arşiv, otorite değil** |

---

## Otorite zinciri

```
kod  >  reference/  >  vision/philosophy/ (rosso-philosophy.md)  >  archive/ · superpowers/ (arşiv)
```

**Kod her zaman kazanır.** Bir doküman kodla çelişiyorsa doküman eskimiştir —
düzelt ya da sil, ikisinin arasında bırakma.

**Ürün amacı / öncelik tartışması** için önce `vision/philosophy/rosso-philosophy.md` —
özellik backlog'u veya yeni modül önerisi buradaki süzgeçten geçer.
**UI / landing / copy / bekleme deneyimi** için `vision/philosophy/rosso-creative-vision.md`.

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
5. Yeni kalıcı entegrasyon/tablo → `reference/rosso-technical.md`'yi güncelle (project rules kuralı).
