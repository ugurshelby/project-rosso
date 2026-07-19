# Admin Panel — Ayrı Servis/Deploy Planı

> **Kaynak:** `docs/ROSSO-ARKA-PLAN-REHBERI.md` §11, Efendim'in notu (2026-07-12) +
> 2026-07-13 sabah kararı: "admin paneli ayrı bir deploy olmalı başka bir servis...
> aynı DB ve backend'e bağlı olsa da UI ile aynı yerde olması çok güvenli değil."
> **GÜNCELLEME (2026-07-16):** Efendim, aşağıdaki §4'teki "Yaklaşım B" (Vercel'de ikinci
> proje) yerine **Railway**'i seçti — admin panelinin Vercel'den TAMAMEN bağımsız
> çalışması isteniyor (Vercel'de sorun olsa bile panele erişilebilsin). Detaylı,
> uygulamaya hazır plan artık ayrı bir dosyada: uygulama sırasında bu dosya güncel
> tutulacak, adımlar tamamlandıkça işaretlenecek.
> **Durum:** 🚧 UYGULANIYOR — Aşama A (kod ayrıştırma) sürüyor.
> **Hazırlayan:** Jarvis, 2026-07-13 (ilk taslak) · 2026-07-16 güncelleme (Railway kararı).

---

## 1. Şu An Ne Var

Admin paneli bugün ana kullanıcı sitesiyle **aynı Next.js uygulaması, aynı Vercel
deploy'u** içinde yaşıyor — yalnızca bir route group (`src/app/(admin)/admin/*`)
ile ayrılmış. İki katmanlı auth zaten sağlam:

1. **Katman 1 — rol kontrolü:** `user.app_metadata.role === 'admin'` (kullanıcı
   kendi değiştiremez, sunucu tarafında `app_metadata` üzerinden).
2. **Katman 2 — PIN oturumu:** `admin_session` cookie'si + `verifyAdminSession`
   (`src/lib/admin/auth.ts`) — rol yetmez, ayrıca PIN girilmiş olmalı.

Bu **iyi bir güvenlik temeli** — kod tarafında zafiyet yok. Efendim'in endişesi kod
güvenliği değil, **blast radius** (etki alanı): ana sitede bir hata/saldırı/aşırı
yük olduğunda admin paneli de aynı process'te olduğu için etkilenebilir.

## 2. Efendim'in İstediği — Somutlaştırma

"Aynı DB ve backend'e bağlı olsa da UI ile aynı yerde olmaması" şu anlama geliyor:
- ✅ Aynı Supabase projesi, aynı tablolar — **değişmiyor**
- ✅ Aynı Python worker, aynı Railway servisleri — **değişmiyor**
- 🔄 Admin panelinin **kendi Next.js deploy'u**, kendi Vercel projesi, kendi domain/subdomain'i

Yani mimari olarak "iki frontend, bir backend" — ikisi de aynı Supabase'e client
olarak bağlanıyor, ama kod tabanı ve deploy süreci ayrı.

## 3. Neden Bu Değerli — Somut Senaryolar

- Ana sitede bir bug (örn. bir sayfa sonsuz döngüye girer, memory sızdırır) **admin
  panelini düşürmez** — Efendim panelden hâlâ sistemi görüp müdahale edebilir
  ("Rosso çökse bile panel ayakta kalmalı" — orijinal not).
- Ana sitedeki bir güvenlik açığı (XSS, dependency açığı) admin route'larına
  **hiç ulaşamaz** çünkü farklı bir process/deploy.
- Admin paneli farklı bir rate-limit/DDoS koruması alabilir (herkese açık site
  trafiğinden izole).

## 4. İki Uygulama Yaklaşımı

### Yaklaşım A — Ayrı Next.js projesi (öneri)

Yeni bir `apps/admin` (ya da ayrı repo) — kendi `package.json`, kendi Vercel deploy'u,
`admin.rosso.app` gibi bir subdomain. Aynı Supabase `service_role`/`anon` key'lerini
`.env`'den okur (sırlar yine `.env.local`, kurala uygun).

**Artıları:** Tam izolasyon, bağımsız deploy takvimi, ana site build'i büyümez.
**Eksileri:** Kod tekrarı riski (bazı `src/lib/` yardımcıları paylaşılmalı — ya npm
workspace/monorepo yapısına geçilir ya da ortak kod bir paket haline getirilir).
Bu, **orta-büyük bir refactor** — mevcut `src/lib/admin/`, `src/lib/observability/`
gibi paylaşılan modüllerin nasıl bölüneceği ayrıca tasarlanmalı.

### Yaklaşım B — Aynı repo, ayrı Vercel proje/deploy hedefi

Next.js'in tek repo içinde birden fazla "app" olarak deploy edilmesi (Vercel'in
monorepo desteğiyle, `vercel.json`'da farklı `outputDirectory`/build komutu) —
kod hâlâ `src/app/(admin)` altında ama **ayrı bir Vercel projesi olarak deploy
edilir**, ayrı domain alır.

**Artıları:** Kod paylaşımı sorunsuz (tek `src/`), daha az refactor.
**Eksileri:** Next.js'in route group'unu "ayrı build hedefi" yapmak standart bir
Next.js özelliği değil — bunun için ya `next.config.ts`'te giriş noktası ayrımı
gerekir ya da gerçekten iki ayrı Next.js app (bir nevi Yaklaşım A'ya yaklaşır).
Vercel'in "Multiple Projects from One Repo" özelliği (her proje farklı bir "Root
Directory" seçer) burada işe yarayabilir — `apps/admin` gibi bir alt-klasöre admin
kodu taşınıp o klasör ayrı bir Vercel projesi olarak bağlanabilir. Bu aslında
Yaklaşım A'ya çok yakın, yalnızca tek repo içinde.

## 5. Önerim

**Yaklaşım B (tek repo, `apps/admin` alt-klasörü, ayrı Vercel proje bağlantısı)** —
Yaklaşım A'nın izolasyon faydasının çoğunu verir, ama ayrı repo yönetiminin
(versiyon senkronu, CI ayrımı) getirdiği ek yükü almaz. Rosso hâlâ tek geliştirici
(Efendim) + tek asistan (ben) tarafından yönetiliyor — çoklu repo koordinasyonu şu
aşamada gereksiz karmaşıklık olur.

## 6. Kapsam Uyarısı

Bu **küçük bir iş değil** — mevcut `src/app/(admin)/`, `src/lib/admin/`,
`src/components/admin/` (varsa) kod tabanının bir kısmını yeni bir workspace'e
taşımak, paylaşılan tipleri (`src/types/database.ts` gibi) ortak bir pakete
çıkarmak, iki ayrı `next.config.ts`/`package.json` kurmak, Vercel'de iki proje
bağlamak gerekiyor. Playlist taşıma ve Apple Music işleri bittikten sonra,
ayrı bir oturumda ele alınması daha sağlıklı olur.

## 7. Uygulama Adımları (taslak, ileride detaylandırılacak)

- [ ] Mevcut admin route'larının hangi `src/lib/` modüllerine bağımlı olduğunu
      tam olarak çıkar (bağımlılık haritası)
- [ ] Monorepo yapısına karar ver (npm workspaces / Turborepo / basit klasör ayrımı)
- [ ] `apps/admin` iskeletini kur, admin route'larını taşı
- [ ] Ortak tipler/yardımcılar için paylaşım stratejisi (`packages/shared` gibi)
- [ ] Vercel'de ikinci proje oluştur, `apps/admin`'i Root Directory olarak bağla
- [ ] Subdomain/DNS ayarı (örn. `admin.rosso.app`)
- [ ] İki katmanlı auth'un yeni deploy'da da çalıştığını doğrula
- [ ] Eski `(admin)` route group'unu ana siteden kaldır

## 8. Açık Sorular (Efendim kararı gerekiyor)

1. Subdomain mi (`admin.rosso.app`) yoksa tamamen ayrı bir domain mi tercih edilir?
2. Bu işi ne zaman ele alalım — playlist taşıma + Apple Music bitince mi, yoksa
   daha erken bir öncelik mi? (Şimdilik plana "sonra" olarak düşüyorum, siz
   isterseniz sırayı değiştirebiliriz.)

---

## 9. GÜNCEL DURUM (2026-07-16) — Railway kararı + uygulama planı

Efendim admin panel ekran görüntülerini inceledi, birkaç somut hata tespit edildi
(test/organik kullanıcı ayrımı yok, Spotify e-postası "403" gösteriyor, süresi geçmiş
kotalar ayrışmıyor, eşik/alarm mantığı yok) ve mimari karar netleşti: **Railway**,
Vercel'de ikinci proje değil. Amaç aynı ("Rosso çökse bile admin ayakta kalmalı") ama
platform tercihi değişti — worker zaten Railway'de (bkz. `worker/RAILWAY.md`, 8 servis),
admin de aynı platforma katılacak.

Detaylı, dosya-seviyeli uygulama planı `C:\Users\ts\.claude\plans\rustling-petting-cupcake.md`
altında yazıldı ve Efendim tarafından onaylandı (bu dosyanın kopyası, iş ilerledikçe
buraya da yansıtılacak). Özet:

- **Aşama A (Claude yapıyor):** `apps/admin` altında bağımsız bir Next.js uygulaması,
  npm workspaces (`packages/shared-types`, `packages/shared-admin-auth`), ana app
  (`src/app/(admin)`, `src/lib/admin/`, `src/app/api/admin/`, middleware'deki admin
  kapı bloğu) tamamen temizleniyor. Auth modeli değişiyor: admin app kendi bağımsız
  Supabase email+şifre girişine sahip olacak (mevcut cookie-tabanlı model farklı
  domain'de çalışmıyor çünkü tarayıcı cross-origin cookie göndermez).
- **Aşama B (Efendim kuracak, Claude ayarları verecek):** Railway'de `rosso-admin`
  adında ayrı bir proje (worker projesinden bağımsız), Root Directory `apps/admin`,
  env değişkenleri (ADMIN_PIN, ADMIN_SESSION_SECRET, SUPABASE_SERVICE_ROLE_KEY vb.).
- **Aşama C (Claude, MCP ile):** `mcp__railway__*` araçlarıyla deploy doğrulaması.
- **Aşama D (ayrı iş turu, bu plan kapsamı dışı):** ops-dashboard özellikleri —
  test/organik kullanıcı ayrımı, eşik/alarm mantığı (durum ışıkları), Railway canlı
  veri entegrasyonu, ve en kritik olarak **güvenli/geri-alınabilir kullanıcı silme**
  (şu an `DELETE /api/admin/users/[id]` tamamen geri dönüşsüz — soft-delete + 30 gün
  bekleme + elle onaylı kalıcı silme akışına çevrilecek).

Eski §4-7'deki "Yaklaşım B" tartışması artık **geçmiş bağlam** olarak korunuyor
(neden Railway'e karar verildiğini anlamak için), ama uygulama artık yukarıdaki
Railway planını izliyor.
