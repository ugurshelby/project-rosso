/**
 * Sayfa görüntüsü — viewport viewport ekran görüntüsü alıcı.
 *
 * Efendim'in isteği (2026-08-13): *"bir sayfanın en tepeden en aşağı
 * viewport görünümünü ekran görüntüsü olarak kaydet — sayfa açıldı,
 * görüntü alındı, tam bir viewport kadar scroll edildi, ikinci görüntü…
 * sonuna kadar."*
 *
 * Amaç: Efendim'in ekranında NE GÖRDÜĞÜNÜ birebir kaydetmek, böylece
 * tasarım isteklerini somut kareler üzerinden anlatabilmek.
 *
 * ─── Neden tam sayfa (fullPage) DEĞİL ───────────────────────────────────
 * Playwright'ın `fullPage: true` seçeneği tek bir uzun görüntü üretir —
 * ama o görüntü kimsenin gördüğü şey değildir: `position: sticky`
 * başlıklar tek yerde donar, `100dvh` bölümler ezilir, scroll'a bağlı
 * animasyonlar yanlış karede yakalanır. Efendim "benim görebildiğim
 * şekilde" dedi; o yüzden gerçek viewport'ta gerçek scroll yapılıyor.
 *
 * ─── Kullanım ───────────────────────────────────────────────────────────
 *   node scripts/sayfa-goruntusu.mjs --rota /journey,/playlists
 *   node scripts/sayfa-goruntusu.mjs --rota /journey --cihaz desktop
 *   node scripts/sayfa-goruntusu.mjs --rota / --girissiz
 *
 * Seçenekler:
 *   --rota      virgülle ayrılmış yol listesi (zorunlu)
 *   --cihaz     desktop | tablet | mobil | hepsi   (varsayılan: hepsi)
 *   --cikti     kayıt klasörü (varsayılan: ekran-goruntuleri/<tarih>)
 *   --taban     site kökü (varsayılan: https://project-rosso.vercel.app)
 *   --girissiz  giriş yapmadan çek (public sayfalar için)
 *
 * Kimlik: `.env.local` → ROSSO_EMAIL + ROSSO_PASSWORD
 * ⚠ Değerler asla loglanmaz, dosya adına yazılmaz.
 */

import { chromium } from 'playwright'
import { readFileSync, mkdirSync, existsSync } from 'node:fs'
import { join, resolve } from 'node:path'

// ─── Cihaz profilleri (Efendim'in verdiği ölçüler) ───────────────────────
const CIHAZLAR = {
  /*
   * Masaüstü: 1920×1080 — en yaygın masaüstü çözünürlüğü.
   * `deviceScaleFactor: 1` = zoom %100 (Efendim'in şartı). 2 yapılsaydı
   * görüntü 2x keskin olurdu ama piksel ölçüleri yanıltırdı.
   */
  desktop: { width: 1920, height: 1080, deviceScaleFactor: 1, isMobile: false },
  tablet: { width: 1024, height: 1366, deviceScaleFactor: 1, isMobile: false },
  /*
   * Mobil: 430×932 (iPhone 15 Pro Max mantığı).
   * `isMobile: true` + `hasTouch: true` — bazı CSS/JS yolları
   * `pointer: coarse` veya dokunma desteğine bakıyor; bunlar olmadan
   * masaüstü düzeni dar bir pencerede görünür ve gerçek mobil görünüm
   * yakalanmaz.
   */
  mobil: { width: 430, height: 932, deviceScaleFactor: 1, isMobile: true, hasTouch: true },
}

// ─── Argüman ayrıştırma ──────────────────────────────────────────────────
function args() {
  const out = { cihaz: 'hepsi', taban: 'https://project-rosso.vercel.app', girissiz: false }
  const argv = process.argv.slice(2)
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i]
    if (a === '--girissiz') out.girissiz = true
    else if (a.startsWith('--')) out[a.slice(2)] = argv[++i]
  }
  return out
}

/** `.env.local`'den değer okur (değeri ASLA loglamaz). */
function env(key) {
  const p = resolve(process.cwd(), '.env.local')
  if (!existsSync(p)) return null
  const m = readFileSync(p, 'utf8').match(new RegExp(`^${key}=(.*)$`, 'm'))
  return m ? m[1].trim().replace(/^["']|["']$/g, '') : null
}

/** Dosya adı için güvenli hâle getirir: `/journey` → `journey`, `/` → `anasayfa`. */
function rotaAdi(rota) {
  const s = rota.replace(/^\/+|\/+$/g, '').replace(/[^a-zA-Z0-9-]/g, '-')
  return s || 'anasayfa'
}

/**
 * Giriş yapar ve oturumu döndürür.
 *
 * ⚠ Neden UI üzerinden: Supabase oturumu httpOnly çerezlerde ve
 * localStorage'da yaşıyor; token'ı elle üretip enjekte etmek kırılgan
 * olurdu (format değişirse sessizce bozulur). Gerçek giriş akışı
 * kullanıcının yaşadığının aynısı.
 */
async function girisYap(page, taban, email, sifre) {
  await page.goto(`${taban}/login`, { waitUntil: 'networkidle' })

  const submit = page.locator('button[type="submit"]')
  await submit.waitFor({ state: 'visible', timeout: 15_000 })

  await page.fill('input[type="email"]', email)
  await page.fill('input[type="password"]', sifre)
  await submit.click()

  /*
   * Giriş sonrası yönlendirmeyi bekle. `/login` dışına çıkmak yeterli
   * ölçüt — hedef `/dashboard` ya da `next` parametresi olabilir.
   */
  await page.waitForURL((u) => !u.pathname.startsWith('/login'), { timeout: 45_000 })
}

/**
 * Bir sayfayı viewport viewport kaydeder.
 * @returns kaydedilen dosya sayısı
 */
async function sayfayiKaydet(page, taban, rota, cihazAdi, ciktiKlasoru) {
  const url = `${taban}${rota}`
  await page.goto(url, { waitUntil: 'domcontentloaded' })

  /*
   * İçeriğin oturmasını bekle. `networkidle` tek başına yetmiyor:
   * Rosso'da görseller lazy yükleniyor ve bazı bölümler paket verisi
   * gelince yükseliyor. Kısa bir ek bekleme, "yarım yüklenmiş" kare
   * riskini büyük ölçüde kesiyor.
   */
  await page.waitForLoadState('networkidle').catch(() => {})
  await page.waitForTimeout(2500)

  /*
   * Kapatılabilir bildirim bantlarını kapat.
   *
   * Rosso'da üstte "Dinleme verisi güncelleniyor…" gibi bir bant
   * çıkabiliyor; sabit konumlu olduğu için HER karede duruyor ve
   * içeriğin bir kısmını örtüyor. Efendim tasarımı incelemek için
   * bakacak — geçici bir bildirimin 12 karede birden görünmesi
   * kareleri kirletir.
   *
   * ─── 🔴 GERÇEK VERİ SİLİNDİ — 2026-08-25 ──────────────────────────────
   * Eski seçici şuydu:
   *
   *     button[aria-label*="apat" i], button[aria-label*="lose" i]
   *
   * `/playlists/liked` karesinde ekranda şu toast yakalandı:
   *   *"Lose My Mind (feat. Doja Cat) … beğenilerden kaldırıldı."*
   *
   * Kalp butonunun etiketi `${title} — beğeniden kaldır` biçiminde;
   * şarkı adı **"Lose"** ile başlayınca `*="lose" i` deseni eşleşti ve
   * betik gerçek bir şarkıyı Efendim'in Spotify hesabından SİLDİ.
   * Ekran görüntüsü almak salt-okunur bir iş olmalıydı.
   *
   * Kırığın özü: seçici, etiketin İÇİNDE arıyordu — oysa kullanıcı
   * içeriği (şarkı/sanatçı/playlist adı) etiketin içine giriyor. Serbest
   * metin barındıran bir etikette alt dizi araması, er ya da geç
   * beklenmedik bir düğmeyi vurur.
   *
   * Çözüm iki katmanlı:
   *   1. **Tam eşleşme** — alt dizi değil. Yalnız bilinen kapatma
   *      etiketleri: "Kapat", "Bildirimi kapat", "Close".
   *   2. **Yıkıcı düğme kara listesi** — etiketinde beğeni/silme/kaldırma
   *      geçen hiçbir düğmeye dokunulmaz; tam eşleşme yanlışlıkla
   *      tutarsa bile ikinci kapı durdurur.
   */
  const KAPATMA_ETIKETLERI = ['Kapat', 'Bildirimi kapat', 'Close', 'Dismiss']
  /** Etiketinde bunlardan biri geçen düğmeye ASLA tıklanmaz. */
  const YIKICI = /beğen|begen|kaldır|kaldir|sil|çıkar|cikar|remove|delete|unlike/i

  for (const etiket of KAPATMA_ETIKETLERI) {
    // `getByLabel` + `exact: true` → alt dizi DEĞİL, tam eşleşme.
    const dugme = page.getByLabel(etiket, { exact: true }).first()
    const varMi = await dugme.count().catch(() => 0)
    if (!varMi) continue

    const gercekEtiket = (await dugme.getAttribute('aria-label').catch(() => '')) ?? ''
    if (YIKICI.test(gercekEtiket)) {
      console.warn(`  ⚠ atlandı (yıkıcı olabilir): "${gercekEtiket}"`)
      continue
    }

    await dugme.click({ timeout: 2000 }).catch(() => {})
  }
  await page.waitForTimeout(400)

  /*
   * Lazy içerikleri tetiklemek için önce sonuna kadar in, sonra başa dön.
   * Bunu yapmazsak alt bölümler ilk geçişte boş görünür (IntersectionObserver
   * henüz tetiklenmemiş olur).
   */
  await page.evaluate(async () => {
    const adim = window.innerHeight
    for (let y = 0; y < document.body.scrollHeight; y += adim) {
      window.scrollTo(0, y)
      await new Promise((r) => setTimeout(r, 120))
    }
    window.scrollTo(0, 0)
  })
  await page.waitForTimeout(1200)

  const { toplamYukseklik, viewportYuksekligi } = await page.evaluate(() => ({
    toplamYukseklik: Math.max(
      document.body.scrollHeight,
      document.documentElement.scrollHeight,
    ),
    viewportYuksekligi: window.innerHeight,
  }))

  const kareSayisi = Math.max(1, Math.ceil(toplamYukseklik / viewportYuksekligi))
  const ad = rotaAdi(rota)
  let yazilan = 0

  for (let i = 0; i < kareSayisi; i++) {
    const hedefY = i * viewportYuksekligi
    await page.evaluate((y) => window.scrollTo(0, y), hedefY)
    // Scroll sonrası sticky/parallax öğelerin yerleşmesi için kısa bekleme.
    await page.waitForTimeout(500)

    const dosya = join(
      ciktiKlasoru,
      `${ad}__${cihazAdi}__${String(i + 1).padStart(2, '0')}.png`,
    )
    await page.screenshot({ path: dosya })
    yazilan++
  }

  console.log(
    `  ${rota} · ${cihazAdi} → ${yazilan} kare ` +
      `(sayfa ${toplamYukseklik}px / viewport ${viewportYuksekligi}px)`,
  )
  return yazilan
}

async function main() {
  const o = args()

  if (!o.rota) {
    console.error('HATA: --rota zorunlu. Örnek: --rota /journey,/playlists')
    process.exit(1)
  }

  const rotalar = o.rota.split(',').map((r) => r.trim()).filter(Boolean)
  const cihazlar =
    o.cihaz === 'hepsi' ? Object.keys(CIHAZLAR) : o.cihaz.split(',').map((c) => c.trim())

  for (const c of cihazlar) {
    if (!CIHAZLAR[c]) {
      console.error(`HATA: bilinmeyen cihaz "${c}". Seçenekler: ${Object.keys(CIHAZLAR).join(', ')}, hepsi`)
      process.exit(1)
    }
  }

  const tarih = new Date().toISOString().slice(0, 10)
  const ciktiKlasoru = resolve(process.cwd(), o.cikti ?? join('ekran-goruntuleri', tarih))
  mkdirSync(ciktiKlasoru, { recursive: true })

  let email = null
  let sifre = null
  if (!o.girissiz) {
    email = env('ROSSO_EMAIL')
    sifre = env('ROSSO_PASSWORD')
    if (!email || !sifre) {
      console.error('HATA: .env.local içinde ROSSO_EMAIL / ROSSO_PASSWORD bulunamadı.')
      console.error('Public bir sayfa çekiyorsan --girissiz kullan.')
      process.exit(1)
    }
  }

  console.log(`Taban : ${o.taban}`)
  console.log(`Çıktı : ${ciktiKlasoru}`)
  console.log(`Giriş : ${o.girissiz ? 'yok (public)' : 'var'}`)
  console.log('')

  const browser = await chromium.launch()
  let toplam = 0

  try {
    for (const cihazAdi of cihazlar) {
      const profil = CIHAZLAR[cihazAdi]
      console.log(`▸ ${cihazAdi} (${profil.width}×${profil.height}, zoom %100)`)

      /*
       * Her cihaz için AYRI context: viewport ve oturum birlikte kurulmalı.
       * Tek context'te viewport değiştirmek, sayfanın ilk yüklendiği
       * genişliğe göre kurulmuş düzeni bozabiliyor (responsive bileşenler
       * ilk render'da ölçü alıyor).
       */
      const context = await browser.newContext({
        viewport: { width: profil.width, height: profil.height },
        deviceScaleFactor: profil.deviceScaleFactor,
        isMobile: profil.isMobile,
        hasTouch: profil.hasTouch ?? false,
        locale: 'tr-TR',
        timezoneId: 'Europe/Istanbul',
        // Animasyonlar kareyi bulanıklaştırmasın.
        reducedMotion: 'reduce',
      })

      const page = await context.newPage()

      if (!o.girissiz) {
        await girisYap(page, o.taban, email, sifre)
      }

      for (const rota of rotalar) {
        toplam += await sayfayiKaydet(page, o.taban, rota, cihazAdi, ciktiKlasoru)
      }

      await context.close()
    }
  } finally {
    await browser.close()
  }

  console.log('')
  console.log(`✓ ${toplam} görüntü kaydedildi → ${ciktiKlasoru}`)
}

main().catch((err) => {
  console.error('HATA:', err.message)
  process.exit(1)
})
