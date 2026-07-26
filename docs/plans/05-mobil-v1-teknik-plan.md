# Mobil V1 — Teknik Plan

> **Otorite kararı:** [`../decisions/karar-mobil-uygulama-stratejisi.md`](../decisions/karar-mobil-uygulama-stratejisi.md)
> **Efendim'in vizyonu:** [`../reference/efendim-mobil-vizyonu.md`](../reference/efendim-mobil-vizyonu.md)
> **Durum (2026-07-27):** M0-M7 + M3 + M6 (okuma+mesaj GÖNDERME) CANLI —
> `apps/mobile` Expo SDK 54, 5 sekme, gerçek RPC, Metro bundle 953 modül sıfır
> hata. **KALAN TEK İŞ: M8 APK build** (Efendim'in EAS hesabı gerekir —
> `apps/mobile/APK-NASIL-ALINIR.md`). Kod tarafı %100 bitti.

---

## 1. Temel Vizyon ve Ürün Kimliği

### Mobil Öncelikli Ürün
Rosso sadece responsive bir web sitesi değildir. Instagram gibi asıl evi mobil uygulama olan, web'in ise bunu desteklediği sosyal + müzik odaklı bir platformdur.

### UX Referansları (Alışkanlık Transferi)
- Sosyal/mesajlaşma/profil akışlarında **Instagram**
- Müzik deneyimi, geçiş animasyonları ve mini-player yapısında **Spotify** alışkanlıkları referans alınır.

### Öncelik Sıralaması
Performans > Hız > Güvenlik > Kullanılabilirlik > Tasarım. Süslü ama takılan bir arayüz yerine sade ve 60 fps çalışan akıcı bir deneyim esastır.

---

## 2. Teknoloji Stack'i (Tech Stack)

### Çerçeve (Framework)
**React Native + Expo (Managed Workflow)**. Neden?
- Mağaza süreçleriyle (sertifika, review vb.) vakit kaybetmeden doğrudan APK çıktısı alıp fiziksel Android cihazda test etmeye imkan tanır.
- Expo, mağaza hesabı/sertifika olmadan `expo run:android` veya EAS Build ile doğrudan APK üretip fiziksel cihaza yükleyebiliyor.
- Expo Go ile anında test, native kod yazmadan hızlı iterasyon — "öncelik hızlı geliştirme" talebiyle birebir uyumlu.
- Push/deep-link/kamera gibi çoğu özellik Expo SDK içinde hazır. Özel native modül gerekirse ileride dev-client'a geçiş kolay (yeniden yazım gerekmez).

### Repo Yapısı
**Monorepo, `apps/mobile`**. Mevcut proje-rosso reposuna eklenir (admin panel `apps/admin` emsaliyle aynı desen).
- Web API tipleri/sözleşmeleri paylaşılır, CI/lint tek yapılandırma.
- Expo projesi bağımsız çalışır, yalnız aynı git geçmişini paylaşır.

### Backend & Veritabanı
**Mevcut Web Altyapısı (Sıfırdan backend yazılmıyor)**.
- Supabase (DB/Auth/Storage), mevcut REST/GraphQL API'ler ve Python worker'lar aynen kullanılır.
- Web ile mobil tek bir veri kaynağını paylaşır.

---

## 3. UI/UX & Frontend Mimarisi

### Ayrı UI Katmanı
Web arayüzü doğrudan WebView/Capacitor ile sarmalanmaz. **Mobil platforma özel ayrı React Native arayüzü** yazılır.
- Gerekçe: mobil ve web kullanım alışkanlıkları farklı; bileşenleri zorla paylaşmak yerine platforma uygun deneyim önceliklidir.
- **Tasarım sistemi ortak** kalır (renk/token/tipografi ilkeleri — `docs/design/` otoritesi geçerli), ama **arayüz kodu** platforma göre ayrı yazılır.

### Bottom Navigation (Strict Kural)
- **En fazla 5 ana sekme.** 6. sekme kesinlikle eklenmez.
- Benzer sayfalar (örneğin Keşif + Mesajlar) tek bir sekme altında segment/toggle ile birleştirilir.
- **Başparmak bölgesi prensibi geçerlidir** (ana aksiyonlar ekranın alt yarısında, dokunma hedefleri minimum $44 \times 44\text{pt}$).

### Stil & Tema
- **Dark-First:** OLED ekranlarda pil tasarrufu için koyu zemin.
- **Card-Based (%50), Dark Mode (%30), Bento Grid (%20)** stil karması.
- **Blur/Glassmorphism ve layout animasyonları** RN tarafında performans maliyeti yüksek olduğu için liste içinde **yasaktır** (yalnızca native driver animasyonları kullanılır).

---

## 4. V1 Kapsamı ve Yayın Stratejisi

### MVP Değil, Tam Sürüm
Web'de olan tüm ana sayfalar V1'de yer alır:
- Ana Sayfa
- Profil
- Zevkin
- Recap
- Mesajlar
- Keşif
- Çalma Listeleri
- Ayarlar

**Aşamalandırma izni olan tek katman:** sayfa içi karmaşık bileşenler, ikincil özellikler, gelişmiş içerikler — bunlar V1 sonrası kademeli genişleyebilir. Öncelik: tüm ürün mimarisinin mobilde **çalışır** hale gelmesi, her sayfanın ilk günden **tam donanımlı** olması değil.

### Aşamalı Geliştirme Sırası
Müzik-çekirdek önceliklidir:
1. Profil
2. Recap
3. Zevkin
4. Ana Sayfa
5. Ardından sosyal özellikler (Mesajlar/Keşif/Playlist/Ayarlar)

Gerekçe: Rosso'nun ayrışan değeri (müzik kimliği) önce çalışır hale gelir; en karmaşık ekranlar (story-deck, recap) erken yazılıp mobil animasyon/performans riskleri erken ortaya çıkarılır.

### İlk Hedef
Play Store / App Store mağaza yayınları değil, **Android APK** çıktısı alarak fiziksel cihazda akışları ve performansı test etmektir.
- Hızlı geliştirme + iterasyon önceliklidir — mağaza gereksinimleri (ikon setleri, store listing, review süreci, imzalama sertifikaları vb.) mimariyi **şimdi karmaşıklaştırmaz.**
- Store süreçleri sonraki aşamaya ertelendi.

### Offline & Önbellekleme
- Temel profiller, son recap'ler ve son gezilen sayfalar için güçlü bir local cache ve çevrimdışı (offline) görünüm baştan kurgulanır.
- Bağlantı kopmasında uygulama çökmez, cache'ten veriyi gösterir.
- Her veri offline olmak zorunda değil — kural: zayıf bağlantıda uygulama **kullanılamaz hale gelmemeli.**

### Cache Stratejisi
Güçlü önbellekleme **temel mimarinin parçası** olarak baştan planlanır (sonradan eklenecek bir katman değil). Amaç: tekrar indirme yok, hızlı sayfa açılışı, azaltılmış ağ kullanımı, akıcı deneyim.
- Somut araç seçimi (React Query/TanStack Query vb. mi, Expo'nun kendi mekanizmaları mı) sonraki fazlarda netleştirilecek.

---

## 5. İç Bağlantılar (Deep Link / OAuth)
Spotify bağlantıları, profil bağlantıları, uygulama içi yönlendirmeler bu kapsamda geliştirilir. **Yalnız geliştirme-zamanı otomasyon/agent kullanılabilir** — amaç manuel bağlantı yönetimi değil, mümkün olduğunca otomatik çalışan bir sistem. Runtime'da ayrı bir otomasyon/agent sistemi (örn. worker'da bağlantı senkron ajanı) YOK; en basit, en az hareketli parça, mevcut worker mimarisine yeni bileşen eklenmez.

---

## 6. Faz Planı (M0-M8)

| Faz | Kısa Ad | Detay |
|---|---|---|
| M0 | Monorepo Kurulumu | Expo projesini `apps/mobile`'ye ekle, ortak paketleri (tipler, kontratlar) ayarla |
| M1 | Auth & Altyapı | Supabase entegrasyonu, temel navigation (bottom nav), login/onboarding |
| M2 | Profil Sayfası | Profil detayları, cover art, takipçi/takip, istatistikler |
| M3 | Recap Story-Deck | Recap ekranları, story-deck animasyonları (native driver), 1:1 görsel kuralı |
| M4 | Zevkin Sayfası | Dinleme geçmişi, sanatçılar, türler, istatistikler |
| M5 | Ana Sayfa | Ana akış, keşif, öneriler, mini-player (varsa) |
| M6 | Sosyal & Çalma Listeleri | Mesajlar, Keşif, Playlist detayları, Ayarlar |
| M7 | Cache & Offline | Local cache, offline görünüm, veri yenileme |
| M8 | APK & Test | Android APK çıktısı, fiziksel cihaz testleri, hata düzeltmeleri |

---

## 7. Başarı Kriterleri (V1)
- [ ] Android APK olarak test edilebilir
- [ ] Web'deki tüm temel sayfaları içerir
- [ ] Aynı backend altyapısını kullanır
- [ ] Platforma özel ayrı UI katmanına sahiptir
- [ ] Gerektiğinde otomasyon/agent kullanır (deep link/OAuth)
- [ ] Güçlü cache sistemi taşır
- [ ] Temel offline deneyim sunar
- [ ] Performans/hız/akıcılık her tasarım kararının önünde
- [ ] Bottom Navigation 5 sekmeyi geçmez
- [ ] Dark-First tema uygulanır
- [ ] Yalnızca native driver animasyonları kullanılır
- [ ] 1:1 görsel oranı kuralına uyar
