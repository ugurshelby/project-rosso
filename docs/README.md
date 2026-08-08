# Rosso Docs

> **Klasör düzeni 2026-07-17'de yeniden kuruldu.** Aktif/bitmiş planlar ayrıldı,
> kararlar ve felsefe kendi klasörlerine alındı.
> **2026-07-19:** Belge Yaşam Döngüsü kuralı eklendi (aşağıda), `plans/`
> ve `decisions/` bu kurala göre temizlendi.

---

## Belge Yaşam Döngüsü (Efendim'in kuralı, 2026-07-19)

> Efendim: *"plans/active ve decisions klasörleri günceli takip etmesi gereken
> klasörler."*

**`decisions/` ve `plans/` yalnız GÜNCELİ tutar.** Bir belge şu yolu izler:

```
1. Karar verildi, henüz uygulanmadı
   → decisions/          ★ OTORİTE — çelişkide bu kazanır

2. Uygulanıyor
   → plans/       güncel takip, faz/madde listesi

3. Bitti
   → archive/planlar/         (iş planları — "nasıl yapıldı")
   → reference/          (vizyon/gerekçe — "neden böyle istendi")
     ☆ REFERANS — artık otorite DEĞİL
```

**Neden bu ayrım:** Bir belge "otorite" olarak durduğu sürece, uygulanmış olsa
bile yeni işleri bağlar — oysa iş bitince o metnin rolü değişir: artık
*"Efendim geçmişte şunu istemişti, benzer bir durumda aynı mantığı uygularız"*
diye başvurulan bir **çıkarım kaynağı** olur. Bağlayıcı değil, aydınlatıcı.

**Uygulama kuralı:**
- İş bitince maddesi `plans/`'ten **silinir** (özeti
  [`archive/planlar/rosso-tamamlanan-fazlar-ozeti.md`](../archive/planlar/rosso-tamamlanan-fazlar-ozeti.md)'ye).
- Planın tamamı bitince dosya `archive/planlar/`'a **taşınır**.
- Bir karar uygulanınca belge `decisions/`'tan çıkar: iş planıysa `archive/planlar/`'a,
  vizyon/gerekçe metniyse `reference/`'a.
- Bir belgenin bir kısmı bitmiş bir kısmı bekliyorsa **bölünür** (örnek:
  Efendim'in revizyon notu — blok 4-5 `reference/`'a gitti, blok 2-3
  `decisions/`'ta kaldı).

**Canlı örnek (2026-07-19):**

| Belge | Nereye | Neden |
|---|---|---|
| [`reference/efendim-revizyon-notu-blok-2-3.md`](reference/efendim-revizyon-notu-blok-2-3.md) | `decisions/` | ★ Blok 2-3 henüz uygulanmadı — hâlâ otorite |
| [`reference/efendim-mobil-vizyonu.md`](reference/efendim-mobil-vizyonu.md) | `reference/` | ☆ Karara dönüştü — artık gerekçe kaynağı |
| [`archive/planlar/big-changes-journey-blogu-uygulandi.md`](../archive/planlar/big-changes-journey-blogu-uygulandi.md) | `archive/planlar/` | ☆ Uygulandı (`a59fcd0`+`a02d14b`) |

---

## Adlandırma

Dosya adı içeriği **doğrudan** anlatır: `rosso-technical.md` ❌ →
`teknik-mimari-referansi.md` ✓. Sayı öneki **yalnız `plans/`** için kullanılır
(orada sayı = öncelik).

`archive/` bir kararın *neden* alındığını saklar, güncel gerçeği değil. Cevap
ararken oradaysan muhtemelen yanlış yerdesin. **Arşivden silme Efendim'in
onayını ister.**

---

## İnceleme belgesi: yöntem yazılır, ölçüm dondurulmaz

> Kaynak: `local/project rules` §6.1'den taşındı (2026-08-04, sadeleştirme).
> Bedeli: `performans-anatomisi.md` 4.447 satır oldu, dört düzeltme turu
> geçirdi ve uygulama turunda kapsamı yine yanlış çıktı →
> [`reference/ogrenilen-dersler.md`](reference/ogrenilen-dersler.md) §9.

Bir sorunu araştırıp belgeye dökerken **amaç–yöntem–kural** yazılır; sayfa sayfa
ölçüm dökümü değil. Belge şu dördünü içerir, fazlasını değil:

| # | Ne | Örnek |
|---|---|---|
| 1 | **Sorun** — Efendim ne dedi, belirti ne | "dashboard yavaş açılıyor" |
| 2 | **Nerede olabilir + neden** (hipotez, *iddia değil*) | "şu 3 sorgu şüpheli, şu nedenle" |
| 3 | **Nasıl ölçülecek** — yöntem ve kabul eşiği | kimlikli `EXPLAIN ANALYZE`; 🟢<100ms 🔴>1500ms |
| 4 | **Kalite/güvenlik standardı** — düzeltme neye uymalı | RLS · CASCADE · `tz` damgası · "paket yoksa hazırlanıyor" |

**Bağlayıcı kurallar:**

- **Ölçüm bozulur, yöntem bozulmaz.** Sayı belgeye girerse yanına **ölçüm
  tarihi** + *"karar anında yeniden ölç"* damgası girer. Damgasız sayı yasak
- **Kapsam kapsamlılıkla doğrulanmaz.** Bir bölümü ikinci kez ölçmek, onu
  üçüncü kez yazmaktan daha çok hata bulur
- **Bir işe başlarken belgedeki sayıya güvenme** — o kısmı **yeniden ölç.**
  Belge nereye bakacağını söyler, ne bulacağını değil
- **Ölçülmüş sayı kod yorumuna yazılmaz** (yorum eskir, kimse fark etmez).
  Yoruma davranış kuralı yazılır, oran değil

## Klasör haritası

```
docs/
├── plans/              → ★ AÇIK planlar (iç klasör YOK — 2026-08-05'te 6 dosya, aşağıda)
├── decisions/          → ★ AÇIK kararlar (uygulanınca çıkar)
├── reference/          → ☆ canlı referanslar — "nasıl çalışıyor" + gerekçe
├── vision/             → felsefe + modül kavramları + gerilimler/backlog; iç klasör YOK
├── design/             → tasarım sistemi ve yönergeler
└── platform-dev-docs/  → platform ham arşivi — DOKUNMA

(bitmiş her şey → kök dizindeki  ../archive/  — bkz. archive/README.md)
```

### Açık planlar — ne bekliyor? (2026-08-07)

**`plans/` klasöründe yalnız İKİ dosya var** (Efendim kararı, 2026-08-07):

| Plan | Durum |
|---|---|
| [`00-rosso-ana-plan.md`](plans/00-rosso-ana-plan.md) | çatı — hep açık. Kalan maddelerin çoğu **Efendim'in kararına** bağlı |
| [`mobil-app-yeniden-kurulum-plani.md`](plans/mobil-app-yeniden-kurulum-plani.md) | 🔴 **AKTİF, 1. ÖNCELİK** — mobil app web seviyesine çıkarılıyor. 9 faz: bileşen kütüphanesi → navigasyon → **web yapısal değişimi** → veri → ekranlar → offline/bildirim. ⏸ OAuth + iOS **Faz 8-EK**'te, Efendim tetikler |

> **2026-08-07'de arşive taşınan (3):**
> `06-mobil-v2-teknik-plan` (**devralındı** — M2-C→Faz 0/3, M2-B/M2-A→Faz 8-EK) ·
> `10-sosyal-modul-revizyonu` (**tamamlandı** — FAZ 1-13, migration 0222-0250;
> kalan 2 teknik borç `00`'a taşındı) ·
> `mobil-web-yapi-kararlari` (**kararlar alındı** — plana ve `mobil-design.md` V3'e işlendi).
>
> **2026-08-06'da arşive taşınanlar (5):** `05-mobil-v1` · `06-mobil-v2` eski
> sürüm · `09-instagram-ux` · `08-gorsel-mimarisi` · `ui-revision-plan`.

> **İç klasörleme yok** (Efendim, 2026-07-19): `plans/active`+`plans/done` ve
> `vision/philosophy`+`vision/backlog` ayrımları kaldırıldı — *"plan varsa henüz
> uygulanmamıştır, yani zaten aktiftir."* Biten planlar `archive/planlar/`'a
> gider. `superpowers/` klasörü de kaldırıldı (aşağı bkz.).
>
> **Dosya adı içeriği anlatır** (Efendim, 2026-07-19): `reference/` ve `vision/`
> dosyaları yeniden adlandırıldı — `rosso-technical.md` yerine
> `teknik-mimari-referansi.md`, `data-feature-relations-spec.md` yerine
> `veri-ozellik-kilit-haritasi.md` gibi.
>
> **Sayı öneki (`00-`, `01-`…) YALNIZ `plans/` için** (Efendim, 2026-07-19):
> orada sayı = öncelik sırası. Diğer klasörlerde ad doğrudan konuyu anlatır.

> `research/`, `audits/`, `engineering/`, `marketing/` klasörleri #4 kuralıyla
> `reference/` (canlı) ve `archive/` (zaman damgalı) altına dağıtıldı; kalmadılar.
> `test-users/` operasyonel fixture olduğu için `docs/` dışına, kökteki
> **`test-fixtures/`**'a taşındı. Tamamlanmış ana-plan fazları
> `archive/planlar/rosso-plan-tamamlanan-fazlar.md`'de.

## Nereye bakmalıyım?

| Soru | Bak |
|---|---|
| **Şimdi ne yapıyoruz?** | [`plans/00-rosso-ana-plan.md`](plans/00-rosso-ana-plan.md) — tek yol haritası |
| **Bekleyen işler (öncelik sıralı)?** | [`plans/00-rosso-ana-plan.md`](plans/00-rosso-ana-plan.md) (bug planı 06 uygulandı → [`archive/planlar/06-...-TAMAMLANDI.md`](../archive/planlar/06-bug-ve-hata-onarimlari-TAMAMLANDI.md)) |
| **Vision klasörü haritası?** | [`vision/README.md`](vision/README.md) — dosya rehberi |
| **Ürün felsefesi / vizyona yakınlık?** | [`vision/kuzey-yildizi.md`](vision/kuzey-yildizi.md) — süzgeç + yakınlık takibi |
| **Uygulamalı vizyon (UI/copy)?** | [`vision/uygulamali-vizyon.md`](vision/uygulamali-vizyon.md) — landing, dil, bekleme, katmanlar |
| **Açık kararlar?** | [`decisions/`](decisions/) — uygulanınca çıkar |
| **Tamamlanmış planlar?** | [`archive/planlar/`](../archive/planlar/) — arşiv |
| Gece turu özeti (2026-07-15, arşiv)? | [`archive/oturum-notlari/GECE-OZETI-2026-07-15.md`](../archive/oturum-notlari/GECE-OZETI-2026-07-15.md) — güncel özet: [`vision/gerilimler.md`](vision/gerilimler.md) |
| Efendim'in yapması gerekenler? | [`decisions/karar-spotify-extended-quota.md`](decisions/karar-spotify-extended-quota.md) — açık karar · tamamlananlar: [`archive/planlar/eylem-listesi-2026-07-12-tamamlanan.md`](../archive/planlar/eylem-listesi-2026-07-12-tamamlanan.md) |
| Stack, mimari, veri akışı? | [`reference/teknik-mimari-referansi.md`](reference/teknik-mimari-referansi.md) |
| **Mobil ekranlarda ne var, ne kırık?** | [`reference/mobil-ekran-denetimi-2026-08-05.md`](reference/mobil-ekran-denetimi-2026-08-05.md) — 14 ekran tek tek; 3 kırık (Recap · Keşif · Ayarlar linkleri) |
| **Spotify'a nasıl yazılır (playlist/beğeni)?** | [`reference/spotify-veri-yonergesi.md`](reference/spotify-veri-yonergesi.md) §2 — 10 işlem, hepsi canlı ölçüm damgalı |
| Ürün kimliği / anlatı dili? | [`vision/kimlik-ve-ilkeler.md`](vision/kimlik-ve-ilkeler.md) · [`vision/konumlandirma.md`](vision/konumlandirma.md) |
| Vizyon ↔ ürün boşlukları? | [`vision/gerilimler.md`](vision/gerilimler.md) |
| Arka plan (Efendim dili)? | [`ROSSO-ARKA-PLAN-REHBERI.md`](ROSSO-ARKA-PLAN-REHBERI.md) |
| Modül kararları (sosyal, recap)? | [`reference/sosyal-platform-kararlari.md`](reference/sosyal-platform-kararlari.md) · [`vision/recap-journey-ilkeleri.md`](vision/recap-journey-ilkeleri.md) · [`design/katmanlar/recap-journey-design.md`](design/katmanlar/recap-journey-design.md) |
| Canlı teknik referanslar (veri rehberleri, harita)? | [`reference/`](reference/) |
| **Bir şarkının karakteri nereden gelir (dış kaynak kapsaması)?** | [`reference/sarki-karakteri-dis-kaynak-olcumu.md`](reference/sarki-karakteri-dis-kaynak-olcumu.md) — 40 şarkı × 6 kaynak ölçümü; yöntem otorite, sayılar damgalı |
| **Üç katmanlı model gerçek veride ne veriyor?** | [`reference/uc-katmanli-model-orneklem-denemesi.md`](reference/uc-katmanli-model-orneklem-denemesi.md) — top 100/20/20 örneklem; Last.fm yakınlığın %83'ünü kaçırıyor, 6 yeni özellik önerisi |
| UI alt-planı (eski, geçerliliği düşük)? | [`archive/planlar/ui-improvement-plan.md`](../archive/planlar/ui-improvement-plan.md) |
| Tasarım? | [`design/README.md`](design/README.md) → [`design/katmanlar/landing-page-rehberi.md`](design/katmanlar/landing-page-rehberi.md) (landing UX) · [`design/rosso-kimligi/rosso-design-system.md`](design/rosso-kimligi/rosso-design-system.md) |
| Export / worker? | [`reference/export-zip-sistemi.md`](reference/export-zip-sistemi.md) |
| Skill seçimi (agent)? | [`reference/skill-haritasi.md`](reference/skill-haritasi.md) |
| Platform kısıtları (Spotify/YT/Apple)? | [`platform-dev-docs/`](platform-dev-docs/) — **ham arşiv, dokunma** |
| Marketing metinleri (canlı envanter)? | [`reference/marketing-metin-envanteri.md`](reference/marketing-metin-envanteri.md) |
| **UI terim sözlüğü (metin yazarken UY)?** | [`reference/ui-terim-sozlugu.md`](reference/ui-terim-sozlugu.md) · [`reference/ui-metin-envanteri.md`](reference/ui-metin-envanteri.md) · [`reference/ui-referans-analizi.md`](reference/ui-referans-analizi.md) |
| Özellik fikirleri (backlog)? | [`vision/fikir-backlogu.md`](vision/fikir-backlogu.md) |
| Araştırma / tarihli denetim (otorite DEĞİL)? | [`archive/`](../archive/) |
| Geçmiş oturumların kaydı? | [`archive/oturum-notlari/`](../archive/oturum-notlari/) — **arşiv, otorite değil** |

---

## Otorite zinciri

```
kod  >  plans/ · decisions/ (açık iş)  >  reference/  >  vision/  >  archive/ (arşiv)
```

**Kod her zaman kazanır.** Bir doküman kodla çelişiyorsa doküman eskimiştir —
düzelt ya da sil, ikisinin arasında bırakma.

**Ürün amacı / öncelik tartışması** için önce [`vision/kuzey-yildizi.md`](vision/kuzey-yildizi.md) —
özellik backlog'u veya yeni modül önerisi buradaki süzgeçten geçer.
**UI / landing / copy / bekleme** için [`vision/uygulamali-vizyon.md`](vision/uygulamali-vizyon.md).

**Kök dizindeki `../archive/`** arşivdir: tamamlanmış planlar, geçmiş oturum
notları, dış araştırmalar, eski spec'ler. Bir kararın *neden* alındığını saklar (bu koddan okunamaz), ama güncel
gerçeği değil. Bir soruyu cevaplamak için oraya bakıyorsan, muhtemelen yanlış yerdesin.

> **`docs/superpowers/` AÇILMAZ** (Efendim, 2026-07-19): superpowers skill'i
> plan/spec/rapor üretirse çıktı bizim düzenimize yazılır — açık iş `plans/`,
> canlı referans `reference/`, bitmiş kayıt `archive/`. Paralel bir klasör
> hiyerarşisi kurulmaz. Eski içerik `archive/oturum-notlari/`'te.

`platform-dev-docs/spotify zip/` ham export arşividir (yerel, `.gitignore`'da).

---

## 2026-07-12 büyük temizlik

Docs 108 markdown'a şişmişti ve takip edilemez hâle gelmişti (Efendim'in tespiti).
**30 dosya silindi, 14.969 satır temizlendi** → **78 markdown** kaldı.

**Silme ölçütü** — her biri tek tek doğrulandı, kör silme yapılmadı:

| Ne silindi | Neden | Kanıt |
|---|---|---|
| 11 tek seferlik **Cursor promptu** | İş bitti → prompt ölü | `freshness-bar.tsx`, `journey-view.tsx`, `playlists/[id]/` canlıda |
| 9 **genre planı** + 4 genre spec'i | Aynı işin parçaları; mimari zaten `teknik-mimari-referansi.md`'de | `artist_profile.py` canlı, genre %76,1 |
| 4 **platform-senkron** dosyası (~225 KB) | İş canlı — 5 cron çalışıyor | `worker/app/cron/` |
| 3 plan/spec **çifti** | Aynı iş için iki dosya | — |

**Korunanlar:** gerekçesi koddan okunamayanlar. Örneğin
[`superpowers/specs/2026-07-02-platform-senkron-karar-ozeti.md`](../archive/oturum-notlari/2026-07-02-platform-senkron-karar-ozeti.md)
— Efendim'le alınan ürün kararları.

Genre tarihçesi tek dosyada toplandı:
[`superpowers/plans/ARCHIVE-genre-dna-2026-07.md`](../archive/oturum-notlari/ARCHIVE-genre-dna-2026-07.md).

---

## Kurallar (bir daha şişmesin diye)

1. **Bir iş bitince planını sil.** Tarihsel gerekçe kalacaksa tek bir ARŞİV dosyasında topla.
2. **Tek seferlik prompt dosyası yazma** — iş bitince ölü doküman olur. Konuşmada kalsın.
3. **Aynı iş için plan + spec + araştırma üçlemesi tutma.** Karar özeti yeter.
4. **Kodla çelişen dokümanı düzelt ya da sil.** Yarı doğru doküman, yanlıştan kötüdür.
5. Yeni kalıcı entegrasyon/tablo → `reference/teknik-mimari-referansi.md`'yi güncelle (project rules kuralı).
