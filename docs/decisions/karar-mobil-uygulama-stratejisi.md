# Karar #8 — Mobil Uygulama (ONAYLANAN MİMARİ)

> **Durum:** ★ **OTORİTE** — karar verildi (2026-07-19) ama **kod henüz
> yazılmadı**, bu yüzden `decisions/`'ta duruyor (Belge Yaşam Döngüsü:
> karar verildi + uygulanmadı = otorite). Bundan sonraki tüm mobil geliştirme
> bu dosyaya göre ilerler. **Mobil V1 uygulanınca bu belge `reference/`'a
> taşınacak.**
>
> **Uygulama planı:** [`../plans/05-mobil-v1-teknik-plan.md`](../plans/05-mobil-v1-teknik-plan.md) (8 faz, M0-M8)
> **Efendim'in özgün vizyonu (gerekçe):** [`../reference/efendim-mobil-vizyonu.md`](../reference/efendim-mobil-vizyonu.md)
> **Eski 5-seçenek analizi:** [`../archive/planlar/karar-8-mobil-uygulama-eski-secenek-analizi.md`](../../archive/planlar/karar-8-mobil-uygulama-eski-secenek-analizi.md) (artık otorite değil)

---

## 1. Yayınlama Stratejisi

**İlk hedef Play Store / App Store DEĞİL.**

- İlk aşamada: **Android APK** çıktısı, fiziksel Android cihazda test.
- Hızlı geliştirme + iterasyon önceliklidir — mağaza gereksinimleri (ikon
  setleri, store listing, review süreci, imzalama sertifikaları vb.) mimariyi
  **şimdi karmaşıklaştırmaz.**
- Store süreçleri (Play Store / App Store) sonraki aşamaya ertelendi.

## 2. Teknoloji seçimi — ONAYLANDI (Efendim, 2026-07-19: "evet doğru")

**React Native + Expo** (eski analizdeki Seçenek 3/4) — kesin, teyit edilmiş
karar. Efendim'in maddelerinden (özellikle §4 "ayrı UI katmanları" + §1 "APK,
native kod önceliği değil" + hızlı iterasyon vurgusu) çıkan sonuç onaylandı.
Gerekçe:
- Expo, mağaza hesabı/sertifika olmadan `expo run:android` veya EAS Build ile
  doğrudan APK üretip fiziksel cihaza yükleyebiliyor — §1'in "önce APK, önce
  store değil" isteğiyle birebir uyuşuyor.
- §4 "ayrı UI katmanları kullanılacak" diyor — bu, Capacitor/WebView
  (eski Seçenek 2, "mevcut web UI'ı sarmalama") seçeneğini ELİYOR; Capacitor
  zaten aynı UI'ı native kabuğa koyar, Efendim'in istediği platforma-özgü
  ayrı arayüz değil.
- Monorepo (`apps/mobile` + paylaşımlı `packages/*`) mi ayrı repo mu — **bu
  alt-karar henüz verilmedi**, admin panel emsaliyle (`apps/admin`) tutarlılık
  için monorepo öneriliyor ama Efendim'in notu bunu açıkça belirtmedi. İlk
  APK turunda bu ayrım kritik değil, ilerleyen fazda netleştirilir.

## 3. V1 Kapsamı

MVP (birkaç ekran) DEĞİL — **web'deki TÜM temel sayfalar V1'de:**

Ana Sayfa, Profil, Zevkin, Recap, Mesajlar, Keşif, Çalma Listeleri, Ayarlar
ve diğer mevcut sayfalar — hiçbiri dışarıda bırakılmaz.

**Aşamalandırma izni olan tek katman:** sayfa içi karmaşık bileşenler, ikincil
özellikler, gelişmiş içerikler — bunlar V1 sonrası kademeli genişleyebilir.
Öncelik: tüm ürün mimarisinin mobilde **çalışır** hale gelmesi, her sayfanın
ilk günden **tam donanımlı** olması değil.

## 4. Çıktı Formatı — bu turun hedefi

İlk aşamanın amacı native kod mükemmelliği değil:
- Mobil tasarımı oluşturmak,
- Akışları tamamlamak,
- Sayfaları çalışır hale getirmek,
- **APK olarak test edilebilir bir ürün** elde etmek.

Web tarafındaki mevcut altyapı (API'ler, backend, veri modeli, iş mantığı)
mümkün olduğunca yeniden kullanılır — sıfırdan yazım yok.

## 5. UI Mimarisi

**Ayrı UI katmanları** (KESİN karar, §4 → §2'deki teknoloji seçimini belirledi).

- Web ve mobil aynı ÜRÜN, aynı ARAYÜZ değil.
- Gerekçe: mobil ve web kullanım alışkanlıkları farklı; bileşenleri zorla
  paylaşmak yerine platforma uygun deneyim önceliklidir.
- **Tasarım sistemi ortak** kalabilir (renk/token/tipografi ilkeleri —
  `docs/design/` otoritesi geçerli), ama **arayüz kodu** platforma göre
  ayrı yazılır.

## 6. Geliştirme Yaklaşımı

Aynı backend, aynı veri modeli, aynı iş mantığı, aynı akışlar — **mevcut
web mantığı mobile UYARLANIR, yeniden icat edilmez.** Supabase (DB/auth/
depolama) + API'ler + Python worker aynen kullanılır (efendim-revizyon-notu-blok-2-3.md ile
zaten uyumlu, bkz. eski dosya §2.5).

## 7. İç Bağlantılar (Deep Link / OAuth)

Spotify bağlantıları, profil bağlantıları, uygulama içi yönlendirmeler bu
kapsamda geliştirilir. **Gerekli durumlarda otomasyon/agent yapıları
kullanılabilir** — amaç manuel bağlantı yönetimi değil, mümkün olduğunca
otomatik çalışan bir sistem.

## 8. Offline Desteği

Tamamen çevrim-içi ZORUNLU değil — **uygun bölümlerde** offline destek:
- Daha önce görüntülenmiş içerikler
- Profil bilgileri
- Temel kullanıcı verileri
- Son yüklenen Recap içerikleri
- Temel istatistikler
- Son kullanılan sayfalar

Her veri offline olmak zorunda değil — kural: zayıf bağlantıda uygulama
**kullanılamaz hale gelmemeli.**

## 9. Cache Stratejisi

Güçlü önbellekleme **temel mimarinin parçası** olarak baştan planlanır (sonradan
eklenecek bir katman değil). Amaç: tekrar indirme yok, hızlı sayfa açılışı,
azaltılmış ağ kullanımı, akıcı deneyim.

## 10. Genel Amaç — V1 tanımı

Mobil uygulamanın ilk sürümü:
- [ ] Android APK olarak test edilebilir
- [ ] Web'deki tüm temel sayfaları içerir
- [ ] Aynı backend altyapısını kullanır
- [ ] Platforma özel ayrı UI katmanına sahiptir
- [ ] Gerektiğinde otomasyon/agent kullanır (deep link/OAuth)
- [ ] Güçlü cache sistemi taşır
- [ ] Temel offline deneyim sunar
- [ ] Performans/hız/akıcılık her tasarım kararının önünde

---

## 11. Alt-kararlar — NETLEŞTİ (Efendim, 2026-07-19)

Karar #8'in "nasıl başlıyoruz" adımları da kesinleşti:

- **Repo yapısı: Monorepo, `apps/mobile`.** Mevcut proje-rosso reposuna eklenir
  (admin panel `apps/admin` emsaliyle aynı desen). Web API tipleri/sözleşmeleri
  paylaşılır, CI/lint tek yapılandırma; Expo projesi bağımsız çalışır, yalnız
  aynı git geçmişini paylaşır.
- **Expo kurulumu: Managed workflow.** Expo Go ile anında test, native kod
  yazmadan hızlı iterasyon — "öncelik hızlı geliştirme" talebiyle birebir
  uyumlu. Push/deep-link/kamera gibi çoğu özellik Expo SDK içinde hazır. Özel
  native modül gerekirse ileride dev-client'a geçiş kolay (yeniden yazım
  gerekmez).
- **V1 sayfa geliştirme sırası: Müzik-çekirdek önce.** Profil → Recap → Zevkin
  → Ana Sayfa, ardından sosyal (Mesajlar/Keşif/Playlist/Ayarlar). Gerekçe:
  Rosso'nun ayrışan değeri (müzik kimliği) önce çalışır hale gelir; en
  karmaşık ekranlar (story-deck, recap) erken yazılıp mobil
  animasyon/performans riskleri erken ortaya çıkarılır.
- **Deep-link/OAuth otomasyonu: Yalnız geliştirme-zamanı.** "Agent yapıları
  kullanılabilir" notu = Claude Code kodu yazarken bu akışları kurar/test
  eder — runtime'da ayrı bir otomasyon/agent sistemi (örn. worker'da bağlantı
  senkron ajanı) YOK. En basit, en az hareketli parça; mevcut worker
  mimarisine yeni bileşen eklenmez.

**Hâlâ açık (teknik tasarım gerektiriyor, ayrı plan dosyasında ele alınacak):**
- Cache stratejisinin somut aracı (React Query/TanStack Query vb. mi, Expo'nun
  kendi mekanizmaları mı) — Mobil v1 teknik planında netleşecek.

---

## 12. Referanslar

| Dosya | Konu |
|---|---|
| `archive/planlar/karar-8-mobil-uygulama-eski-secenek-analizi.md` | Eski seçenek karşılaştırması (artık yalnız referans) |
| `docs/reference/efendim-revizyon-notu-blok-2-3.md` blok 4-5 | Instagram+Spotify UX referansı, Bottom Nav ≤5 |
| `docs/plans/admin-panel-ayri-servis-plani.md` | Monorepo `apps/*` emsali |
| `docs/reference/teknik-mimari-referansi.md` | Stack otoritesi (backend/DB/API) |
| `docs/design/` | Tasarım sistemi (ortak token/ilkeler, UI kodu ayrı) |
