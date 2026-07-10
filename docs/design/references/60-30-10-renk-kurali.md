# 60:30:10 Renk Kuralı — Samurai Jack Referansı & Rosso Uygulaması

> Tarih: 2026-07-10 · Otorite: `rosso-design-system.md` §2.1 · `tokens/colour-palettes.md`
> Görseller: Samurai Jack kareleri (Efendim referansı) — animasyon olsa da **kompozisyon ve renk dağılımı** için pedagojik örnek.

---

## 1. Kural ne diyor?

| Oran | Rol | UI karşılığı |
|---|---|---|
| **%60** | Baskın zemin — atmosfer, dinlenme alanı | `--color-bg`, sayfa canvas, boş alan |
| **%30** | İkincil katman — yapı, derinlik, destek | Kartlar (`--color-bg-elevated`), border, ikincil metin blokları, nav zemini |
| **%10** | Vurgu — tek odak kanalı | Birincil CTA, aktif nav, tek kritik metrik, aktif durum — `--color-accent` |

**Çekirdek ders:** Az renkle çok hiyerarşi. Vurgu **seyrek** kullanıldığında güçlü olur; her yere accent koyunca premium hissi kaybolur.

---

## 2. Samurai Jack örnekleri — ne öğretiyor?

Her kare aynı kuralı farklı paletle kanıtlıyor. Pie chart'lar oranı görselleştiriyor.

### Örnek A — Sıcak manzara (kırmızı-turuncu + sarı güneş + siyah silüet)

| Oran | Renk | Karede ne |
|---|---|---|
| 60% | Kırmızı-turuncu zemin | Çöl / kayalık — atmosfer |
| 30% | Sarı disk | İkincil odak, derinlik |
| 10% | Siyah silüet | Jack + at — **asıl kahraman** |

**Ders:** Vurgu rengi “parlak” olmak zorunda değil; **en yüksek kontrast** olan öğe 10%'u alır.

### Örnek B — Kış (gri gökyüzü + beyaz kar + siyah figür)

| Oran | Renk | Karede ne |
|---|---|---|
| 60% | Orta gri | Gökyüzü, sis |
| 30% | Açık gri / beyaz | Kar, ağaç gövdeleri |
| 10% | Siyah | Karakter ve ince dallar |

**Ders:** Monokrom palet bile 60:30:10 ile çalışır — Rosso'nun charcoal zemin + elevated kart mantığı.

### Örnek C — Aku (gri zemin + siyah gövde + kırmızı gözler)

| Oran | Renk | Karede ne |
|---|---|---|
| 60% | Açık gri | Arka plan |
| 30% | Siyah | Karakter kütlesi |
| 10% | Kırmızı | Yalnızca gözler |

**Ders:** **10% tek detay** tüm kareyi taşır. UI'da: bir amber buton, bir aktif sekme — onlarca badge değil.

### Örnek D — Çatlak çöl (terrakota + kahve gölge + beyaz cübbe)

| Oran | Renk | Karede ne |
|---|---|---|
| 60% | Terrakota | Güneşli zemin |
| 30% | Koyu kahve | Gölge bandı |
| 10% | Beyaz | Jack'in cübbesi |

**Ders:** Kahraman bazen **en açık** ton olur (10% accent = kontrast, her zaman “marka rengi” değil).

### Örnek E — Endüstriyel duman (okra duman + lacivert gökyüzü + siyah silüet)

| Oran | Renk | Karede ne |
|---|---|---|
| 60% | Okra / hardal duman | Baskın sıcak kütle |
| 30% | Koyu lacivert | Gökyüzü |
| 10% | Siyah | Bacalar, platform |

**Ders:** Sıcak-soğuk ikili 60+30 içinde kalır; accent yine nadir ve keskin.

### Örnek F — Kanyon (bordo gölge + açık kaya + beyaz cübbe)

| Oran | Renk | Karede ne |
|---|---|---|
| 60% | Koyu bordo | Derin gölge, uçurum |
| 30% | Açık bordo / kahve | Kaya yüzeyi |
| 10% | Beyaz | Karakter |

**Ders:** Aynı hue ailesinde 60+30 = derinlik; 10% farklı hue veya parlaklık = odak.

### Örnek G — Aku silüet (siyah + bej gökyüzü + beyaz göz)

| Oran | Renk | Karede ne |
|---|---|---|
| 60% | Siyah | Dominant figür |
| 30% | Bej / ochre | Gökyüzü |
| 10% | Beyaz | Göz vurgusu |

**Ders:** 60% bazen **koyu kütle** olabilir — dark-first Rosso'da sayfa zemini + sidebar birlikte 60 bandında.

### Örnek H — Alacakaranlık uçurum (koyu mor kayalar + teal-gri gökyüzü + siyah Jack)

| Oran | Renk | Karede ne |
|---|---|---|
| 60% | Koyu mor-gri | Kayalık kütlesi |
| 30% | Soluk teal-gri | Gökyüzü |
| 10% | Siyah | Tırmanan figür |

**Ders:** Düşük doygunluk = premium / laboratuvar hissi; Rosso amber accent bu sakin zemin üzerinde “tek sıcak nokta”.

---

## 3. Animasyondan UI'ya çeviri

| Samurai Jack tekniği | Rosso karşılığı | Yapma |
|---|---|---|
| Tek silüet odak | Sayfada **bir** birincil CTA / bir hero metrik | 3+ amber buton aynı viewport'ta |
| Seyrek sıcak renk | `--color-accent` yalnızca aksiyon + aktif durum | Accent border her kartta |
| 60% sakin zemin | `--color-bg` + geniş negatif boşluk (Canvas modu) | Her pikseli kartla doldurma |
| 30% yapı katmanı | Bento kartları, nav, liste satırları | Kart içi kart içi kart |
| 10% kontrast sıçraması | Amber buton, aktif nav, tek uyarı | PLANLANAN badge, eyebrow, tag üçlüsü |
| Squint testi | Bulanık bakınca tek mesaj okunur | Başlık + badge + CTA hepsi bağırıyor |

---

## 4. Rosso token eşlemesi (palette-v1 default)

| 60:30:10 | Token | Örnek kullanım |
|---|---|---|
| **60%** | `--color-bg`, `--color-bg-sunken` | Sayfa zemini, recap boş alan, taste hero arka planı |
| **30%** | `--color-bg-elevated`, `--color-border`, `--color-text-primary/secondary`, `--color-nav-bg` | Kartlar, sidebar, track list, metin blokları |
| **10%** | `--color-accent`, `--color-accent-subtle` (çok seyrek) | “Müziğini taşı”, aktif bottom-nav, tek progress vurgusu |

**Kapak görselleri (cover art):** İçerik — 30% katmanında yaşar; accent bütçesinden **sayılmaz**. Ama bir ekranda 12 renkli kapak + 6 amber badge = kural ihlali.

**Çoklu palet seçici (settings):** 18 accent rengi stats.fm anti-örneği; 60:30:10 için **tek varsayılan amber + isteğe bağlı gelişmiş** (spec dışı yapısal madde).

---

## 5. Sayfa bazlı denetim listesi (iyileştirme)

Squint testi + 60:30:10 birlikte uygulanır.

| Sayfa | 60% olmalı | 30% olmalı | 10% olmalı | Bilinen risk |
|---|---|---|---|---|
| `/` landing | Hero boşluk, koyu zemin | Feature kartları, önizleme çerçevesi | **Tek** primary CTA (hero veya band — ikisi değil) | CTA tekrarı, IdentityMarquee renk gürültüsü |
| `/dashboard` | Zemin, grafik arka planı | Metrik kartları, listeler | Tek hero metrik veya tek aksiyon | Çoklu eşit kart, accent badge |
| `/taste` | Uzun scroll zemin | Bento bölümler, grafikler | Persona başlığı veya tek CTA | Her bölümde eyebrow |
| `/playlists` | Liste zemin | Satırlar, kapak thumb | Aktif sıralama / birincil “oluştur” | Platform rengi her satırda bağıran |
| `/pricing` | Sayfa zemin | Plan kartları | Featured plan CTA | Üst üste “ücretsiz” vurguları |
| `/recap` | Story kart zemin | İstatistik blokları | “Paylaş” tek aksiyon | Wrapped tarzı neon (Rosso'da yok) |

---

## 6. Karar özeti

1. **Accent = para birimi.** Harcandıkça değer kaybeder.
2. **Koyu zemin 60%** Rosso kimliğinin omurgası; Samurai Jack'in karanlık kareleri bunu doğrular.
3. **10% her zaman “en önemli tek şey”.** İkinci bir “birincil” aksiyon eklenecekse ilki secondary'ye düşürülür.
4. **Referans ilhamı, kopya değil.** Jack'in kırmızı çölü Rosso amber değil; **oran disiplini** alınır.

---

## 7. İlişkili dosyalar

| Dosya | Rol |
|---|---|
| `rosso-design-system.md` §2.1 | Kanonik 60-30-10 + token listesi |
| `tokens/colour-palettes.md` §BÖLÜM 1B | Palet başına oran rehberi |
| `styles/Minimalism Design System_…md` §5 | Squint testi, surface lightness |
| `references/ui-referans-ekran-spec.md` §0.1 | Referans ilham ilkesi |
| `superpowers/reports/ui-metin-envanteri.md` | Metin gürültüsü ↔ renk gürültüsü paraleli |

---

*Görsel arşiv: oturum `assets/` — Samurai Jack 60:30:10 kareleri (8 örnek).*
