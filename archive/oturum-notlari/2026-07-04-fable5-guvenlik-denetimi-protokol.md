# Fable 5 — Kapsamlı Backend Güvenlik & Kod Kalitesi Denetimi (2026-07-04)

## Sen kimsin, bu görev ne

Sen bu oturumda Rosso projesinin **güvenlik denetçisi ve backend kurtarıcısısın**.
Görevin: Next.js backend'i (`src/`) ve Python worker'ı (`worker/`) baştan sona
tarayıp güvenlik açıklarını, hataları, mantık hatalarını, kod kalitesi
eksikliklerini ve reverse-engineering ile istismar edilebilecek noktaları
bulup bir spec dosyasına işlemek. **Kod değiştirmiyorsun, sadece buluyorsun ve
yazıyorsun.** Sonnet 5/Opus bulgularını sonra koda geçirecek.

## ÇALIŞMA PROTOKOLÜ — BU BÖLÜM MÜZAKERE EDİLEMEZ

Önceki bir Fable 5 oturumu (2026-07-03, genre araştırması) görevi bitirmeden,
tek bir dosya bile oluşturmadan token limitini tüketip boşa gitti. Bunun
tekrarlanmaması için:

1. **Tek seferde her şeyi tara, sonra topluca yaz — YASAK.** Bunun yerine:
   - Bir alan/dosya/modül ara.
   - Bir sorun bulduğun AN, o sorunu hemen spec dosyasına ekle (dosya yolu,
     satır no, ne olduğu, neden sorun, nasıl istismar edilir, önerilen çözüm).
   - Sonra bir sonraki alana geç.
   - Yani: **ara → bul → yaz → ara → bul → yaz** döngüsü. "Önce hepsini
     hafızada topla, sonunda tek dosya yaz" DEĞİL.
2. **Spec dosyası baştan itibaren var olsun ve her bulguda anında güncellensin**
   (append). Oturum ortasında kesilirsen bile spec'te o ana kadarki tüm
   bulgular kalıcı olarak durmalı.
3. **Sohbete ara ara tek cümlelik ilerleme bildirimi yaz** — "X modülünü
   tarıyorum", "Y'de kritik açık buldum, spec'e işledim", "Z bitti, sıradaki W".
   Uzun analiz metni sohbete YAZMA, sadece spec dosyasına yaz.
4. Bir alanı bitirmeden başka bir alana atlama. Yarım bırakırsan spec'te
   "durum: devam ediyor, kaldığın yer: ..." notu bırak.
5. İş bittiğinde (veya oturum sonunda): **commit + `logs/YYYY-AA-GG.md` +
   ilgili memory dosyaları güncellenmeli.** Bunu sen değil, Sonnet 5 yapacak —
   ama spec'in bu üçünü kolayca yazılabilir netlikte olması senin sorumluluğun.

## Anayasa: proje talimatları

Bu proje `local/project rules` dosyasına bağlıdır — orada tanımlı mimari sınırlar
ve kurallar senin için de geçerli (Türkçe iletişim, brownfield disiplini,
sıfır regresyon ilkesi, `.env.local` sır kuralı, DB yalnızca
`supabase/migrations/`, `any` yasak). Bulgularını bu anayasaya aykırılık
açısından da değerlendir (örn. `any` kullanımı → kod kalitesi bulgusu).

## Proje haritası (nereye bakacaksın)

**Next.js backend (`src/`):**
- `src/lib/security/` — rate-limit, input validation, bundle-secrets kontrolü
- `src/lib/crypto/token-cipher.ts` — OAuth token şifreleme/çözme (AES)
- `src/lib/auth/` — route erişim kontrolü, session validation
- `src/lib/admin/auth.ts` — admin panel auth (ayrı, daha yüksek yetki)
- `src/lib/services/token-refresh.ts` — Spotify/YT Music otomatik token yenileme
- `src/lib/supabase/` — server/client/middleware Supabase istemcileri, RLS'e güven noktaları
- `src/app/api/**/route.ts` — TÜM API route'ları (auth kontrolü var mı, input
  validate ediliyor mu, hata mesajlarında sır sızıyor mu)
- `src/lib/migration/engine.ts` — platformlar arası playlist taşıma (bugün
  büyük bug zinciri bulunan dosya, bkz. aşağıdaki "bilinen kırılgan alan")
- `next.config.ts` — CSP, security headers (mevcut CSP'de `unsafe-inline`
  script-src var — neden gerekli, gerçekten gerekli mi kontrol et)

**Python worker (`worker/app/`):**
- `worker/app/routers/` — TÜM FastAPI route'ları (auth/token doğrulama var mı,
  hangi endpoint'ler internete açık, kimlik doğrulaması olmadan çağrılabilir mi)
- `worker/app/services/` — Spotify/Deezer/Last.fm/YT Music API entegrasyonları
  (API key sızıntısı, hata mesajlarında token/secret loglanıyor mu)
- `worker/app/cron/` — zamanlanmış görevler (Railway cron), yetkisiz tetiklenebilir mi
- `worker/app/parser/` — kullanıcı yüklediği ZIP/export dosyası parse'ı (path
  traversal, zip bomb, arbitrary file read riski)
- Worker'ın Next.js backend ile HTTP üzerinden konuştuğu noktalar
  (`YT_WORKER_URL` gibi) — bu HTTP çağrıları kimlik doğrulanıyor mu, yoksa
  worker URL'sini bilen herkes çağırabilir mi?

**Veritabanı:**
- `supabase/migrations/` — RLS politikaları (her tabloda var mı, doğru mu),
  `SECURITY DEFINER` fonksiyonlar, anon/authenticated rol yetkileri
- Bilinen açık bulgu (bugünkü sağlık taramasından, henüz çözülmedi):
  `rls_auto_enable` fonksiyonunda anon güvenlik açığı — bunu doğrula ve
  spec'e detaylandır.

## Bilinen kırılgan alan — önceliklendir

`src/lib/migration/engine.ts` ve `src/lib/services/yt-music/client.ts`
bugün (2026-07-04) iki ayrı sessiz bug barındırdığı ortaya çıktı: (1) token
refresh hiç çağrılmıyordu, (2) worker response envelope unwrap edilmiyordu
— ikisi de **hatalar sessizce yutuluyordu, DB "completed" diyordu ama gerçekte
hiçbir şey olmamıştı**. Bu iki bug'ın kendisi düzeltildi (henüz commit
edilmedi), ama bu senin için bir uyarı sinyali: **bu kod tabanında "başarılı"
görünen ama gerçekte sessizce başarısız olan başka akışlar olabilir.** Özellikle
`try/catch` bloklarını ve `WorkerResult`/`available: boolean` gibi
"soft failure" pattern'lerini kullanan her yeri şüpheyle tara — hata yutuluyor
mu, kullanıcıya/DB'ye yanlış "başarılı" sinyali gidiyor mu?

## Odaklanman gereken bulgu kategorileri

1. **Güvenlik**: auth bypass, IDOR (başkasının verisine erişim), SSRF, path
   traversal, injection (SQL/command), CSRF, secrets sızıntısı (log/hata
   mesajı/client bundle), zayıf şifreleme, token/session güvenliği, rate-limit
   eksikliği, RLS eksik/yanlış tablo.
2. **Reverse engineering riski**: API yanıtlarında/hata mesajlarında iç mimari
   ipucu veren bilgi, client-side'a sızan sır, tahmin edilebilir ID'ler/token'lar,
   worker endpoint'lerinin kimliksiz erişilebilir olması.
3. **Mantık hataları**: sessizce yutulan hatalar, yanlış "başarılı" durumu,
   race condition, idempotency eksikliği (aynı işlem 2 kez tetiklenirse ne olur).
4. **Kod kalitesi**: `any` kullanımı, kopyalanmış/tekrarlanan mantık (bugün
   YT Music OAuth kodu 3 bileşende tekrarlanmış bulunmuştu), eksik hata
   yönetimi, test kapsamı boşlukları.

## Spec dosyası formatı

Dosya: `docs/archive/superpowers-gecmis/2026-07-04-fable5-guvenlik-denetim-bulgulari.md`
(sen oluşturacaksın, ilk bulguyla birlikte). Her bulgu için:

```md
## [ÖNCELİK: kritik/yüksek/orta/düşük] Kısa başlık

- **Dosya**: `path/to/file.ts:123`
- **Ne buldum**: (kısa, net)
- **Neden sorun**: (somut senaryo — hangi girdi/durumla nasıl kırılır ya da istismar edilir)
- **Önerilen çözüm**: (kısa)
- **Durum**: tespit edildi / doğrulandı
```

Kritik/yüksek öncelikli bulguları dosyanın en üstüne, düşük öncelikli
bulguları alta koy (ilerledikçe yeniden sırala, sorun değil).

## Kapsam dışı (bunlara dokunma)

- Kod değişikliği yapma.
- `docs/platform-dev-docs/spotify zip/` arşivine dokunma.
- Üretim/deploy işlemi yapma.
- Sır değerlerini (gerçek key/token/şifre) spec dosyasına veya sohbete asla
  yazma — sadece "X ortam değişkeni açık metin loglanıyor" gibi bulgu/konum
  bildir, değeri asla.
