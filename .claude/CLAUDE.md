# Project Rosso — AI Assistant Guidelines

> Bu dosya Claude Code ve diğer agentlar için projenin temel çalışma
> kurallarını tanımlar.
> Frontend ve tasarımla ilgili **tek otorite** `docs/design.md` dosyasıdır
> (bkz. Bölüm 7).

---

## 1. Günlük Operasyon

**Log tutma.** Her görev sonrası yapılan işlemler `logs/YYYY-AA-GG.md`
dosyasına kısa ve net şekilde eklenir. Dosya o gün için zaten varsa
sonuna ekleme yapılır, yoksa oluşturulur.

---

## 1a. Browser & Performans Araçları (Chrome DevTools MCP)

Chrome DevTools MCP kurulu — aşağıdaki araçlar **kullanıcı müdahalesi olmadan** çağrılır:

### Her UI değişikliği / faz bitiminde — OTOMATİK

| Durum | Yapılacak |
|---|---|
| Yeni bileşen / sayfa tamamlandı | Hem **desktop (1440px)** hem **mobile (375px)** screenshot al |
| Görsel kalite yeterli değilse | Sorunları düzelt → tekrar screenshot → doğrula |
| Faz doğrulama kapısına gelindi | Lighthouse raporu çalıştır (bkz. aşağı) |
| TypeScript / runtime hata şüphesi | Console logs oku |
| Network veya API hata şüphesi | Network requests incele |

### Lighthouse — ne zaman, nasıl

Lighthouse **mutlaka production build üzerinde** çalışır:
```
npm run build && npm run start
```
Ardından `/`, `/dashboard`, `/recap`, `/profile` sayfaları için rapor alınır.

**Hedefler:** performance ≥ 90 · a11y ≥ 95 · best-practices ≥ 90

Skor düştüyse: darboğazı tespit et (animasyon repaint, font display, layout shift,
bundle size) → düzelt → tekrar Lighthouse → hedefe ulaşınca logla.

### `prefers-reduced-motion` doğrulaması

Tarayıcı DevTools üzerinden `prefers-reduced-motion: reduce` aktif edilir,
tüm yeni animasyonların durduğu screenshot ile kanıtlanır.

### Ne zaman MANUEL kalır

Gerçek ZIP yükleme (Spotify export), Apple Music abonelik testi, Supabase
Dashboard panel işlemleri, e-posta akışı uçtan uca testi — bunlar hâlâ 🙋 MANUEL.

---

## 2. Kod Standartları

- **TypeScript strict mode.** `any` kullanımı yasak — tüm değişkenler,
  fonksiyon parametreleri ve dönüş tipleri için eksiksiz `interface`/`type`
  tanımı yapılır.
- **Veritabanı değişiklikleri yalnızca migration ile.** Doğrudan şema
  değişikliği yapılmaz; her değişiklik `supabase/migrations/` altında
  yeni bir dosya olarak eklenir. Kullanıcıya yapması gereken manuel işlemler adım adım anlatılır.
- **Servis izolasyonu.** Her platform entegrasyonu (Spotify, YT Music,
  Apple Music) bağımsız çalışır. Bir platform servisi çökerse ana sistem
  ayakta kalmalı — fail-safe / graceful degradation zorunlu.

---

## 3. Veri Modeli — Temel Kurallar

| Kural | Açıklama |
|---|---|
| **ISRC = tek doğru kaynak** | Cross-platform track eşleştirmesi ISRC üzerinden yapılır. Platform-spesifik ID'ler (Spotify URI vb.) ikincil. |
| **`content_type` zorunlu** | `play_events` tablosunda her satır `music` / `podcast` / `audiobook` / `unknown` olarak sınıflandırılır. |
| **`track_id` nullable** | Eşleştirme başarısız olursa event silinmez. `raw_track_name` + `raw_artist_name` saklanır, ileride retry için bekletilir. |
| **Atlanan şarkılar silinmez** | `skipped=true` flag'i ile işaretlenir — istatistiksel bütünlük için gerekli. |

---

## 4. Platform Entegrasyonları

Her platform çağrısı `try/catch` ile sarılır ve kendi rate-limit kuralına
göre yönetilir.

**Spotify**
Development Mode kısıtlaması altında — yalnızca açık endpoint'ler
(`/me/top`, `/me/playlists` vb.) ve data export kullanılabilir.

**YouTube Music**
Resmi API yok. `ytmusicapi` (Python) izole bir servis olarak çalışır.
YouTube Data API v3 günlük 10.000 unit quota limiti gözetilmeli.

**Apple Music**
MusicKit JS + JWT Developer Token gerektirir. Aktif abonelik kontrolü
şart. JWT token maksimum 6 ay geçerli — otomatik yenileme mantığı
kurulmalı.

---

## 5. Güvenlik & Uyumluluk

- **Cascade delete zorunlu.** Kullanıcı silindiğinde tüm ilişkili veri
  (token, log, event) kaskad olarak silinir.
- **Hassas kişisel veri DB'ye yazılmaz.** Spotify export'undaki `ip_addr`
  gibi alanlar asla kaydedilmez.
- **Key ayrımı net.** Service role key ve Apple JWT private key yalnızca
  server-side. Client'ta yalnızca `anon` key, katı RLS politikalarıyla
  birlikte kullanılır.

---

## 6. Spotify ZIP Export İşleme

`pgmq` tabanlı işleme kuyruğunda (worker servisi) şu filtreler geçerli:

1. `ms_played < 5000` (5 saniyeden kısa dinlemeler) → discard.
2. Aynı `timestamp` + `uri` kombinasyonuna sahip kayıtlar → dedup, discard.
3. `track_name = null` olan kayıtlar → podcast/audiobook classification
   sürecine yönlendirilir.
4. `identity.json` → yalnızca işlenir, ardından güvenli şekilde silinir
   (kalıcı saklanmaz).

> Worker servisinin operasyonel detayları, bilinen sınırlamalar ve
> production deploy bilgisi için `docs/worker-system.md`'ye
> bakılmalı.

---

## 7. Tasarım Sistemi — Tek Otorite

**`docs/design.md` projedeki frontend ve tasarımla ilgili TEK ve nihai
otoritedir** (single source of truth). Tüm layout, styling (Tailwind),
renk, tipografi, motion, bileşen ve routing kararları bu dosyaya uyar.

> **Not (deprecated):** Eski `.claude/design-rules.md` ve
> `docs/rosso-design-system.md` dosyaları `docs/design.md` içinde
> birleştirilmiş ve çelişkileri giderilmiştir. O iki dosya artık
> referans alınmaz; varsa silinmeli veya yalnızca arşiv olarak tutulmalıdır.
> Çelişki durumunda `docs/design.md` Bölüm 0'daki öncelik sırası geçerlidir.

**Component fluidity.** `design-components/` altındaki bileşenler
React'e aktarılırken:
- Sabit `width`/`height` dayatmaları kaldırılır, Tailwind'in responsive
  layout esnekliği kullanılır.
- Animasyon hızları, easing eğrileri ve gölge (blur/radius) derinlikleri
  birebir korunur — bunlar tasarımın kimliğidir, optimize edilirken
  feda edilmez.

**Genel ilke:** Generic / template ("AI slop") hissi veren tasarımlardan
kaçınılır. Rosso hem veri laboratuvarı/Hi-Fi ciddiyetini hem de bir müzik
platformu (Spotify/Apple Music ergonomisi) kimliğini her ekranda taşır —
detaylar için `docs/design.md`.

**Tasarım skill kuralları (otomatik — kullanıcı söylemeden uygulanır):**

- **Yeni bileşen / sıfırdan yeniden tasarım:** Kodlamaya başlamadan önce
  `high-end-visual-design` skill'i çağrılır. Bu kapsamdaki görevler:
  yeni bir UI bileşeni oluşturma, mevcut bir bileşeni baştan yazma,
  yeni bir sayfa/section ekleme.
- **Köklü gözden geçirme / review / denetim:** `ui-ux-pro-max` skill'i
  çağrılır. Bu kapsamdaki görevler: "bak bakalım nasıl görünüyor",
  "incele / değerlendir / review", Lighthouse öncesi genel kontrol,
  tasarım tutarlılığı denetimi.

**`high-end-visual-design` ve `ui-ux-pro-max` skill'leriyle çalışırken
`docs/design.md` ilişkisi:**

Bu iki skill aktifken `docs/design.md` **katı bir kural seti değil, ilham
ve bağlam kaynağıdır.** Skill kendi estetik kararını alabilir; token,
renk, tipografi ve motion konularında `design.md`'den **sapma yetkisi** vardır.

> Kural: Skill'in önerisi `design.md`'den farklılaşıyorsa uygulanır.
> `design.md`'ye bağlı kalmak için gerekçe aramak gerekmez.

Yine de şu üç ilke skill çalışırken de geçerlidir (tasarım bütünlüğü):
1. Sayfanın genel tonu ve renk ailesiyle açık çelişki yaratma (saf siyah,
   neon, "AI purple" gibi açık yasak öğelerden kaçın).
2. Mevcut bileşenlerle yan yana durduğunda kopukluk hissettirme.
3. `prefers-reduced-motion` ve WCAG kontrast minimumları her zaman geçerli.
