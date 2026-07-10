# Cursor'a Verilecek Başlangıç Promptu

> Aşağıdaki bloğu olduğu gibi Cursor'a yapıştır. Faz 1 (envanter) **tek ajanla** çalışır.
> Faz 2'ye geçerken multi-agent bölünmesini kullan (prompt en altta).

---

## 🔵 PROMPT 1 — Faz 1: Envanter ve Teşhis (tek ajan)

```
Rosso adlı Next.js projesinde UI metin ve içerik kalitesi çalışması yapacaksın.

## Önce bunları oku (bu sırayla):
1. docs/superpowers/specs/2026-07-10-cursor-ui-metin-kalitesi-spec.md   ← ANA GÖREV TANIMIN
2. docs/vision/rosso-identity.md          (marka tonu, ilkeler)
3. docs/vision/rosso-narrative.md         (anlatı dili)
4. docs/design/rosso-design-system.md     (tasarım dili)
5. docs/design/styles/Minimalism Design System_ A Production-Grade Specification.md
6. docs/marketing/metin-envanteri.md      (mevcut metin envanteri)

## Sonra görselleri incele:
docs/superpowers/reports/screens/desktop/  → 30 PNG (1440px)
docs/superpowers/reports/screens/mobile/   → 30 PNG (390px)

Bunlar CANLI ortamdan, giriş yapılmış hâlde alınmış tam sayfa görüntüler.
Spec'teki "Görsel → Rota → Kod eşlemesi" tablosu hangi PNG'nin hangi sayfa
olduğunu söylüyor. KODU OKUMADAN ÖNCE GÖRÜNTÜYE BAK.

## ⛔ MUTLAK SINIR (ihlal = işi durdur)
Bu klasörlere ASLA dokunma — başka bir ajan (Claude) şu anda orada çalışıyor:
  worker/**
  supabase/migrations/**
  src/lib/**
  src/app/api/**
  src/types/database.ts
  .env*, package.json, .gitignore
  herhangi bir *.test.ts / *.test.py

Dokunabileceğin yerler:
  src/app/**        → yalnız JSX içindeki GÖRÜNEN METİNLER + metadata başlıkları
  src/components/** → yalnız görünen metinler, aria-label, placeholder, alt
  docs/superpowers/reports/**  → kendi raporların

Bir metni düzeltmek için state/props/koşul/CSS değiştirmen gerekiyorsa
→ YAPMA. Rapora "yapısal — spec dışı" olarak yaz.

## GÖREVİN (Faz 1 — YAZMA YOK, SADECE OKUMA)
Bu fazda HİÇBİR kaynak dosyayı değiştirme. Tek çıktın bir rapordur:

  docs/superpowers/reports/ui-metin-envanteri.md

36 sayfanın her biri için tablo satırı üret:
| Sayfa | Amaç (1 cümle) | Bölümler | Metin sorunları | Minimalizm/gürültü | Öncelik |

Her sayfa için sor:
1. Bu sayfa kullanıcının hangi sorusunu cevaplıyor?
2. Hangi bölüm hangi işi görüyor?
3. Her metin parçası NEDEN orada? Otomatik-üretilmiş/boş hissi veren var mı?
4. Boş durum, yükleme, hata mesajları var mı — yoksa "EKSİK" işaretle.
5. Aynı mesaj birden fazla yerde mi tekrarlanıyor?
6. Squint testi: bulanık bakınca tek mesaj mı okunuyor, 3+ başlık mı yarışıyor?

Özellikle ara:
- Yer tutucu metin, İngilizce sızıntısı (Loading…, Submit, No data)
- Jenerik hata mesajı ("Bir hata oluştu")
- Teknik jargon sızıntısı (RPC, cron, payload, sync, not_realtime)
- Tutarsız hitap (bir yerde "siz", başka yerde "sen")
- Eksik aria-label, anlamlı görselde boş alt=""
- Dekoratif jargon ("VAULT ACCESS MODULE")

Raporun sonuna iki ayrı liste koy:
  A) Faz 2'de metin katmanında düzeltilebilecekler
  B) Yapısal/CSS/mantık gerektirenler (SPEC DIŞI — sadece rapor)

Raporu yazınca DUR ve bana özet ver. Faz 2'ye onayımla geçeceksin.
```

---

## 🔵 PROMPT 2 — Faz 2: Metin Kalitesi (multi-agent)

> Faz 1 raporu onaylandıktan sonra. 3 ajan paralel, 4. sıralı.

```
Faz 1 raporunu (docs/superpowers/reports/ui-metin-envanteri.md) ve
spec'i (docs/superpowers/specs/2026-07-10-cursor-ui-metin-kalitesi-spec.md)
temel alarak Faz 2'yi uygula.

Aynı ⛔ MUTLAK SINIR geçerli: worker/, supabase/, src/lib/, src/app/api/ → DOKUNMA.

ÖNCELİK SIRASI (spec §2.1 — en önemlisi):
Hata ve boş-durum mesajları. Kural: kullanıcıya yalan söyleme, teknik kusmuk da yapma.
Her hata mesajı 3 şey söylemeli: (1) ne oldu, (2) kimin sorunu, (3) ne yapmalı.
  ❌ "Bir hata oluştu"
  ✅ "Spotify'a şu an ulaşamıyoruz. Birkaç dakika sonra tekrar dene."

Sonra spec §2.2 (sayfa metinleri), §2.3 (Türkçe kalitesi), §2.4 (premium minimalizm).

Her fazın sonunda:
  npm run type-check   → temiz olmalı
  npm run lint         → yeni hata olmamalı

Commit: Türkçe, `content(...)` veya `ui(...)` öneki.
  örn: content(taste): sayfa metinleri profesyonelleştirildi
```

### Multi-agent bölünmesi (Faz 2)

| Ajan | Kapsam | Ne zaman |
|---|---|---|
| **A** | `src/app/(marketing)/**` — landing, pricing, blog, help, privacy | paralel |
| **B** | `src/app/(dashboard)/**` — dashboard, taste, recap, playlists, discover, messages, profile, data, settings | paralel |
| **C** | `src/app/(auth)/**` + `src/app/onboarding/**` | paralel |
| **D** | `src/components/**` | **B bittikten sonra** (çakışır) |

> Admin sayfaları (`src/app/(admin)/**`) düşük öncelik — iç kullanım. En sona bırak.

---

## 🔵 PROMPT 3 — Faz 3: Referans Analizi

> ⚠ **Efendim ekran görüntülerini sağlayana kadar bu faza BAŞLAMA.**

```
Sana makromusic, stats.fm, Spotify (Wrapped) ve Bumble uygulamalarından
ekran görüntüleri vereceğim.

Her referans için:
1. Hangi bölüm, hangi metin, NEDEN işe yarıyor?
2. Rosso'ya ÖZEL çıkarım yap — kopyalama.
   Rosso müzik-merkezli; Bumble'ın flört dili birebir alınamaz.
3. / (landing) ve /pricing içeriğini bu çıkarımlarla güçlendir.

Çıktı: docs/superpowers/reports/ui-referans-analizi.md + uygulanmış sayfalar.

Landing için otorite: docs/vision/rosso-identity.md + rosso-narrative.md.
Referanslardan aldığın fikir bu iki dosyanın tonuyla çelişiyorsa, kendi başına
karar verme — rapora yaz, onay bekle.
```

---

## 🔵 PROMPT 4 — Faz 4: Erişilebilirlik & Sözlük

```
Spec §4'ü uygula:
- Her ikon-butonun aria-label'ı var mı?
- Anlamlı her görselin alt'ı var mı?
- Form alanlarının label'ı var mı?
  (NOT: login formu WaveInput bileşeni kullanıyor, <label> yok —
   erişilebilirlik açısından incele, ama düzeltme yapıya dokunuyorsa rapora yaz.)
- Aynı kavram her yerde aynı kelimeyle mi anılıyor?
  "çalma listesi" mi "playlist" mi? Birini seç, her yerde kullan.

Çıktı: docs/superpowers/reports/ui-sozluk.md — terim sözlüğü.
```

---

## Teslim kontrolü (her fazın sonunda)

```bash
npm run type-check   # temiz
npm run lint         # yeni hata yok
npm run build        # geçiyor

# Sınır ihlali kontrolü — DEĞİŞTİRİLMİŞ (M) dosya olmamalı:
git status --short worker/ supabase/ src/lib/ src/app/api/ src/types/database.ts | grep '^ M'
```

Son komut bir şey döndürüyorsa **sınır ihlali var** — geri al.

> Not: `src/lib/journey/` zaten takipsiz (`??`) — Cursor'un işi değil, yok say.
> Yalnız `M` (değiştirilmiş) satırları ihlaldir.
