# Doküman Envanteri — Eskimiş / Çelişkili Dosyalar (Gece Turu, 2026-07-15/16)

> Bu, Efendim'in istediği "hangi dokümanlar güncel değil" listesi. Yalnızca
> araştırma — hiçbir dosya silinmedi veya değiştirilmedi.
> Tarama kapsamı: `docs/vision`, `docs/design`, `docs/plans`, `docs/audits`,
> `docs/engineering`, `docs/marketing`, `docs/specs`, `docs/research` (~90 dosya).
> Kapsam dışı: `docs/platform-dev-docs/` (resmi arşiv, project rules zaten
> "dokunma" diyor), `test-fixtures/`, `docs/superpowers/` (ayrı araç kaydı).

---

## En önemli 5 bulgu (öncelik sırasıyla)

### 1. Bir araştırma dosyası, geçmişte bize pahalıya patlamış bir hatayı hâlâ öneriyor

`docs/research/Technical Integration Blueprint_ Cross-Platform Music Data
Synchronization.md` dosyası, Spotify'dan toplu halde şarkı bilgisi çekmeyi
("50'li gruplar halinde iste") bir çözüm olarak öneriyor. Ama biz bunu
2026-07-12'de gerçekten denedik ve **6,4 saatlik bir cezaya çarptık** —
toplu istek çalışmıyor, tek tek istemek gerekiyor, ve tek tek istemek 50 kat
daha fazla istek demek. Kod bu yanlış öneriye uymuyor (doğru şekilde tek tek
istiyor), ama dosyanın kendisi hâlâ yanlış bilgi taşıyor. Biri ileride bu
dosyayı okuyup tekrar aynı hatayı yapabilir.

**Öneri:** Bu dosyaya büyük bir uyarı eklensin ya da tamamen kaldırılsın.

### 2. Bir tasarım araştırması, kullanılmayan bir renk şemasını taşıyor

`docs/design/research/tasarim-ilkeleri-research.md` dosyası kendi renk
paletini içeriyor (koyu kırmızı tonlu, "Garnet" diye adlandırılmış). Ama
Rosso'nun gerçek, canlı rengi turuncu-amber tonlu ve bu iki dosyada net
şekilde onaylı: `docs/design/rosso-design-system.md` ve
`docs/design/tokens/colour-palettes.md`. Yani bu araştırma dosyası, artık
kullanılmayan eski bir fikri taşıyor ama bunu belirtmiyor — biri buraya
bakıp yanlış renk kullanabilir.

**Öneri:** Dosyanın başına "bu fikir kullanılmadı, güncel renk şeması
rosso-design-system.md'dedir" notu eklensin.

### 3. Bir "henüz yapılmadı" notu aslında yanlış — iş zaten bitmiş

`docs/archive/yillik-recap-14-kart-spec.md` dosyası en üstte "uygulama öncesi
teknik netleştirme bekliyor" yazıyor. Ama gerçekte bu iş aynı gün (bugün,
15 Temmuz) tamamlanıp canlıya alınmış. Dosya kendi durumunu yanlış söylüyor.

**Öneri:** Durum satırı "✅ Tamamlandı, canlı" olarak güncellensin.

### 4. Bir plan dosyasında işaretlenmemiş iki madde, aslında bitmiş

`docs/plans/sosyal-filtreleme-ve-oneri-plani.md` içinde iki madde
(FAZ 2 ve FAZ 3) hâlâ "yapılmadı" kutucuğuyla duruyor, ama bu ikisi de bugün
gerçekten tamamlanıp canlıya alındı (Karar #7 dosyasında bu doğrulanmış).

**Öneri:** İki kutucuk işaretlensin — küçük, tek satırlık bir düzeltme.

### 5. Ana teknik doküman, bugünkü yeni felsefe dosyalarına hiç bağlanmamış

Bugün eklenen iki yeni felsefe dosyası (`urun-felsefesi-kuzey-yildizi.md`,
`yaratici-vizyon-ui-copy.md`) neredeyse tüm diğer dosyalara köprü olarak
eklenmiş — ama en önemli teknik dosyalardan biri olan
`docs/reference/teknik-mimari-referansi.md`'ye eklenmemiş. Küçük bir eksiklik ama
tutarlılık açısından tamamlanması iyi olur.

---

## Tam liste (durum bazlı gruplandı)

### Güncel ve sağlıklı (çoğunluk — özetle geçiyorum)

`urun-felsefesi-kuzey-yildizi.md`, `yaratici-vizyon-ui-copy.md`, `kimlik-ve-ilkeler.md`,
`konumlandirma-ve-narratif.md`, `recap-journey-backend-mimarisi.md`, `sosyal-platform-kararlari.md`,
`fikir-backlogu.md`, `musical-journey-nedir.md`, `skill-haritasi.md`,
`docs/design/README.md`, `rosso-design-system.md`, `tokens/colour-palettes.md`,
tüm aktif kararlar (`karar-7`, `karar-8`, `karar-9`, `karar-10`),
`acik-kararlar-indeks.md`, `rosso-production-continuous-plan.md`,
`recap-journey-buyuk-revizyon-plani.md` (bitmiş, doğru işaretli), tüm
`docs/audits/` dosyaları (tarihsel kayıt olarak doğru etiketli),
`docs/reference/marketing-metin-envanteri.md`, çoğu `docs/specs/` ve `docs/research/`
dosyası.

### Şüpheli / gözden geçirilmeli

| Dosya | Sorun |
|---|---|
| `docs/reference/teknik-mimari-referansi.md` | Yeni felsefe dosyalarına köprü yok |
| `docs/design/foundations/master-architecture.md`, `mobile-principles.md` | Genel/jenerik bir mimariden bahsediyor, Rosso'nun gerçek yapısıyla konuşmuyor (yanlış değil, ama alakasız) |
| `docs/archive/spotify-rate-limit-research.md` | "Bekle" öneriyor ama kod artık "bekleme, veritabanına kaydet" mantığına geçti — 2026-07-12 olayından önce yazılmış |
| `docs/archive/plans-done/eylem-listesi-2026-07-12-tamamlanan.md` | Manuel bir yapılacaklar listesi, hangi maddelerin bitip bitmediği bu taramada netleşmedi — elle kontrol edilmeli |
| `docs/reference/saas-growth-strategy-research.md` | Dosyanın kendisi "orijinal kaynağı kayboldu" diyor |

### Kullanılmayan / bağlantısız (yetim)

| Dosya | Not |
|---|---|
| `docs/reference/vibe-kartlari-sanat-eseri-spec.md` | Hiçbir yerden linklenmiyor |
| `docs/archive/journey-v2-hayat-arsivi-spec.md` | Hiçbir yerden linklenmiyor, ama içeriği zaten uygulanmış (bugünkü loglarda görülüyor) |
| `docs/design/premium-design-philosophy.md`, `universal-design-principles.md`, `tasarim-skilleri-rehberi.md` | Genel kütüphane dosyaları, hiçbir yerden çağrılmıyor |
| `docs/design/typography/cinematic-fonts-reference.md` | Listelenen fontlar Rosso'da hiç kullanılmıyor |

### Görsel bağlantısı kırık

`docs/design/references/60-30-10-renk-kurali.md` ve ona bağlı birkaç dosya,
artık var olmayan resim dosyalarına link veriyor (resimler silinmiş ama bu
silme henüz kaydedilmemiş — muhtemelen bu gece/bugün başka bir oturumda
yapılan bir işlem). Bu dosyalar okunduğunda resimler görünmeyecek.

### Eskimiş (yerini başka bir dosya almış)

`docs/archive/recap-redesign-spec.md` — bu bir ilk taslak notuydu, yerini artık
`docs/plans/recap-journey-buyuk-revizyon-plani.md` almış. Silinmesi
gerekmez (tarihsel kayıt olarak kalabilir) ama aktif referans olarak
kullanılmamalı.

---

## Not: `docs/plans/implemented/` klasörü hiç yok

Bazı dosyalarda "tamamlanan planlar implemented/ klasörüne taşınır" gibi bir
izlenim olabilir ama böyle bir klasör hiç oluşturulmamış — tamamlanan işler
`docs/plans/` içinde "✅ Tamamlandı" etiketiyle tutuluyor. Bu bir hata
değil, sadece bilgi: sistem böyle çalışıyor.
