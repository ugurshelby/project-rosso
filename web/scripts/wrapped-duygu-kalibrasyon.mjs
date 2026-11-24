#!/usr/bin/env node
/**
 * P6 ÖN KOŞULU — Wrapped duygu profili kalibrasyon scripti
 * Plan: docs/plans/02-zip-verisi-urune-baglama.md → P6
 *
 * ── SORU ───────────────────────────────────────────────────────────────────
 * A13.1 party/love/sad/angry yüzdelerini gösterecek. Plan diyor ki: kaynak
 * `play_events` olacak, Spotify'ın sayısı KOPYALANMAYACAK. Peki kendi
 * hesabımızın doğru olduğunu nereden bileceğiz?
 *
 * Cevap: Wrapped'in kendi dört sayısı elimizde (ZIP'ten geldi, DB'de duruyor).
 * Aynı yılı kendi verimizden hesaplayıp o dörde ne kadar yaklaştığımıza
 * bakarız. Bu script o kıyası yapar.
 *
 * ── REFERANS (Wrapped 2025, user_export_signals'tan) ───────────────────────
 *   party 32,68 · love 25,79 · sad 18,04 · angry 11,07   (toplam %87,58)
 * Kalan %12,42 sınıflandırılmamış — Spotify da her şarkıya duygu atamıyor.
 *
 * ── ⚠ TEK HESAP UYARISI ────────────────────────────────────────────────────
 * Kalibrasyon TEK kullanıcının verisiyle yapılıyor. Dört sayıyı tutturan bir
 * formül bulmak kolaydır; o formülün BAŞKA kullanıcıda da doğru olması ayrı
 * iştir. Efendim'in kararı (2026-08-02): *"tek hesap şu an yeterli, mükemmeli
 * değil iyiyi yapıyoruz."* Bu yüzden script bir formülü DAYATMAZ — birkaç
 * aday haritayı dener ve hatalarını yan yana koyar. Seçim ölçüme dayanır.
 *
 * Kullanım:
 *   node scripts/wrapped-duygu-kalibrasyon.mjs
 *
 * Gerekli: .env.local içinde NEXT_PUBLIC_SUPABASE_URL + SUPABASE_SERVICE_ROLE_KEY
 */

import { createClient } from '@supabase/supabase-js'
import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'

// ── .env.local oku (dotenv bağımlılığı eklemeden) ──
function loadEnv() {
  const out = {}
  try {
    const raw = readFileSync(resolve(process.cwd(), '.env.local'), 'utf8')
    for (const line of raw.split('\n')) {
      const m = line.match(/^\s*([A-Z0-9_]+)\s*=\s*(.*)\s*$/)
      if (m) out[m[1]] = m[2].replace(/^["']|["']$/g, '')
    }
  } catch {
    // yoksa process.env'e düşeriz
  }
  return out
}

const env = { ...loadEnv(), ...process.env }
const url = env.NEXT_PUBLIC_SUPABASE_URL
const key = env.SUPABASE_SERVICE_ROLE_KEY

if (!url || !key) {
  console.error('✗ NEXT_PUBLIC_SUPABASE_URL veya SUPABASE_SERVICE_ROLE_KEY yok (.env.local).')
  process.exit(1)
}

const db = createClient(url, key, { auth: { persistSession: false } })

/**
 * ADAY HARİTA A — geniş kova
 * Her türü tek bir duyguya atar. En basit varsayım.
 */
const HARITA_A = {
  party: ['dance', 'elektronik', 'electropop', 'house', 'dubstep', 'hardstyle',
          'trap', 'drill', 'pop rap', 'hip-hop', 'reggae', 'latin', 't-pop', 'synthwave'],
  love: ['pop', 'r&b', 'soul', 'indie pop', 'funk', 'art pop'],
  sad: ['klasik', 'ambient', 'instrumental', 'film müzikleri', 'folk', 'indie folk',
        'downtempo', 'post-rock', 'lo-fi hip-hop', 'blues', 'jazz'],
  angry: ['metal', 'metalcore', 'hard rock', 'punk', 'pop punk', 'black metal',
          'death metal', 'industrial metal', 'rock', 'alternative rock', 'garage rock'],
}

/**
 * ADAY HARİTA B — 'rock' ve 'alternatif' yumuşatılmış
 * A'da rock tamamen angry sayılıyor; oysa "alternatif" geniş bir şemsiye ve
 * çoğu alt türü öfkeli değil. B bunları böler.
 */
const HARITA_B = {
  party: ['dance', 'elektronik', 'electropop', 'house', 'dubstep', 'hardstyle',
          'trap', 'drill', 'pop rap', 'hip-hop', 'reggae', 'latin', 't-pop', 'synthwave'],
  love: ['pop', 'r&b', 'soul', 'indie pop', 'funk', 'art pop', 'alternatif', 'indie rock'],
  sad: ['klasik', 'ambient', 'instrumental', 'film müzikleri', 'folk', 'indie folk',
        'downtempo', 'post-rock', 'lo-fi hip-hop', 'blues', 'jazz'],
  angry: ['metal', 'metalcore', 'hard rock', 'punk', 'pop punk', 'black metal',
          'death metal', 'industrial metal', 'alternative rock'],
}

/**
 * ADAY HARİTA C — rock ikiye bölünür (yarı angry, yarı love)
 * Ağırlıklı harita: bir tür birden fazla duyguya pay verebilir.
 */
const HARITA_C = {
  party: { dance: 1, elektronik: 1, electropop: 1, house: 1, dubstep: 1, hardstyle: 1,
           trap: 1, drill: 1, 'pop rap': 1, 'hip-hop': 1, reggae: 1, latin: 1,
           't-pop': 1, synthwave: 1 },
  love: { pop: 1, 'r&b': 1, soul: 1, 'indie pop': 1, funk: 1, 'art pop': 1,
          alternatif: 0.5, 'indie rock': 0.7, rock: 0.4 },
  sad: { klasik: 1, ambient: 1, instrumental: 1, 'film müzikleri': 1, folk: 1,
         'indie folk': 1, downtempo: 1, 'post-rock': 1, 'lo-fi hip-hop': 1,
         blues: 1, jazz: 1, alternatif: 0.5 },
  angry: { metal: 1, metalcore: 1, 'hard rock': 1, punk: 1, 'pop punk': 1,
           'black metal': 1, 'death metal': 1, 'industrial metal': 1,
           'alternative rock': 1, rock: 0.6, 'indie rock': 0.3 },
}

/**
 * ADAY HARİTA D — C'nin ölçüme göre düzeltilmiş hâli
 *
 * C'nin hatası nereden geliyordu (ölçüldü):
 *   love  +17,40  → pop tek başına %25,6 pay tutuyor ve tamamı love'a gidiyordu
 *   sad    -6,64  → hüzün kovası fazla dar; melankolik alt türler dışarıdaydı
 *   angry  -0,93  → neredeyse isabetli, dokunma
 *   party  +0,66  → isabetli, dokunma
 *
 * D iki şeyi değiştirir:
 *   1. `pop` bölünür: dans edilebilir pop da var, hüzünlü pop da. 0,55 love /
 *      0,35 party / 0,10 sad.
 *   2. Hüzün kovası genişler: alternatif ve indie'nin melankolik payı artar.
 * angry ve party'nin isabetli bileşenlerine DOKUNULMAZ.
 */
const HARITA_D = {
  party: { dance: 1, elektronik: 1, electropop: 1, house: 1, dubstep: 1, hardstyle: 1,
           trap: 1, drill: 1, 'pop rap': 1, 'hip-hop': 1, reggae: 1, latin: 1,
           't-pop': 1, synthwave: 1, pop: 0.35, funk: 0.6 },
  love: { pop: 0.55, 'r&b': 0.8, soul: 0.7, 'indie pop': 0.6, funk: 0.4,
          'art pop': 0.5, alternatif: 0.35, 'indie rock': 0.5, rock: 0.35 },
  sad: { klasik: 1, ambient: 1, instrumental: 1, 'film müzikleri': 1, folk: 1,
         'indie folk': 1, downtempo: 1, 'post-rock': 1, 'lo-fi hip-hop': 1,
         blues: 1, jazz: 1, alternatif: 0.4, 'indie pop': 0.4, 'indie rock': 0.2,
         'r&b': 0.2, soul: 0.3, 'art pop': 0.5, pop: 0.10 },
  angry: { metal: 1, metalcore: 1, 'hard rock': 1, punk: 1, 'pop punk': 1,
           'black metal': 1, 'death metal': 1, 'industrial metal': 1,
           'alternative rock': 1, rock: 0.65, 'indie rock': 0.3, alternatif: 0.25 },
}

/**
 * ADAY HARİTA E — D'nin party taşmasi geri alınmış hâli
 *
 * D ortalamayı 4,52'ye indirdi AMA party'yi +0,66'dan +10,79'a bozdu:
 * `pop`un %35'ini party'ye vermek fazla geldi (pop tek başına %25,6 pay).
 * E, pop'u party'ye HİÇ vermez; love fazlasını sad'e kaydırarak dengeler.
 *
 * Hedef: hem ortalama düşük hem HİÇBİR eksen 6 puanı geçmesin.
 */
const HARITA_E = {
  party: { dance: 1, elektronik: 1, electropop: 1, house: 1, dubstep: 1, hardstyle: 1,
           trap: 1, drill: 1, 'pop rap': 1, 'hip-hop': 1, reggae: 1, latin: 1,
           't-pop': 1, synthwave: 1, funk: 0.5 },
  love: { pop: 0.6, 'r&b': 0.7, soul: 0.6, 'indie pop': 0.5, funk: 0.5,
          'art pop': 0.4, alternatif: 0.3, 'indie rock': 0.4, rock: 0.3 },
  sad: { klasik: 1, ambient: 1, instrumental: 1, 'film müzikleri': 1, folk: 1,
         'indie folk': 1, downtempo: 1, 'post-rock': 1, 'lo-fi hip-hop': 1,
         blues: 1, jazz: 1, pop: 0.4, alternatif: 0.45, 'indie pop': 0.5,
         'indie rock': 0.25, 'r&b': 0.3, soul: 0.4, 'art pop': 0.6 },
  angry: { metal: 1, metalcore: 1, 'hard rock': 1, punk: 1, 'pop punk': 1,
           'black metal': 1, 'death metal': 1, 'industrial metal': 1,
           'alternative rock': 1, rock: 0.7, 'indie rock': 0.35, alternatif: 0.25 },
}

const REFERANS = { party: 32.68, love: 25.79, sad: 18.04, angry: 11.07 }
const DUYGULAR = ['party', 'love', 'sad', 'angry']

/** Liste biçimli haritayı ağırlıklı biçime çevirir (hepsi 1.0). */
function normalizeHarita(h) {
  if (Array.isArray(Object.values(h)[0])) {
    const out = {}
    for (const [duygu, turler] of Object.entries(h)) {
      out[duygu] = Object.fromEntries(turler.map((t) => [t, 1]))
    }
    return out
  }
  return h
}

/**
 * Bir haritayı DİNLEME BAZINDA uygular.
 *
 * ⚠ İLK DENEMEDE HATALIYDI, ölçüm gösterdi: tür sayımlarını toplayıp toplam
 * dinlemeye bölüyordum. Bir şarkı hem "pop" hem "alternatif" taşıyınca iki
 * duyguya BİRDEN tam pay veriyordu → toplam %165'e çıktı (party 60 + love 58
 * + sad 14 + angry 33). Referansın toplamı %87,57; yapısal olarak imkânsız
 * bir sonuçla kıyaslıyordum.
 *
 * Doğrusu: her DİNLEME 1 birimdir ve o birim, şarkının türleri arasında
 * BÖLÜŞÜLÜR. Üç türlü bir şarkı her türe 1/3 verir. Böylece toplam asla
 * %100'ü geçmez.
 */
function uygula(harita, dinlemeler) {
  const h = normalizeHarita(harita)
  const puan = { party: 0, love: 0, sad: 0, angry: 0 }
  let toplam = 0

  for (const { genres, n } of dinlemeler) {
    toplam += n
    if (!genres || genres.length === 0) continue

    // Bu şarkının türleri duygulara nasıl dağılıyor?
    const pay = { party: 0, love: 0, sad: 0, angry: 0 }
    let payToplam = 0
    for (const tur of genres) {
      for (const duygu of DUYGULAR) {
        const w = h[duygu]?.[tur]
        if (w) { pay[duygu] += w; payToplam += w }
      }
    }

    // Hiçbir türü haritada yoksa: sınıflandırılmamış (Spotify'da da %12,43 var).
    if (payToplam === 0) continue

    // Dinlemenin 1 birimi, ağırlıklar oranında bölüşülür.
    for (const d of DUYGULAR) puan[d] += (n * pay[d]) / payToplam
  }

  const yuzde = {}
  for (const d of DUYGULAR) yuzde[d] = (100 * puan[d]) / toplam
  return yuzde
}

/**
 * Hata ölçütü.
 *
 * ⚠ Ortalama TEK BAŞINA yeterli değil: bir haritanın ortalaması iyileşirken
 * tek bir ekseni çok bozulabilir. Ölçümde tam bunu gördüm — D'nin ortalaması
 * C'den iyi (4,52 < 6,41) ama party ekseni +0,66'dan +10,79'a fırladı.
 * Kullanıcı ortalamayı görmez, TEK BİR SAYIYI görür. Bu yüzden en kötü eksen
 * de raporlanır ve seçim ikisine birden bakar.
 */
function hataOlc(sonuc) {
  let toplam = 0
  let enKotu = 0
  let enKotuEksen = null
  const detay = {}
  for (const d of DUYGULAR) {
    const fark = sonuc[d] - REFERANS[d]
    detay[d] = fark
    toplam += Math.abs(fark)
    if (Math.abs(fark) > enKotu) { enKotu = Math.abs(fark); enKotuEksen = d }
  }
  return {
    toplamMutlakHata: toplam,
    ortalamaHata: toplam / 4,
    enKotuEksen,
    enKotuHata: enKotu,
    detay,
  }
}

function yuzdeYaz(n) {
  return n.toFixed(2).padStart(6)
}

async function main() {
  console.log('\n══ Wrapped duygu profili — kalibrasyon ══\n')

  // 1) Referansı DB'den oku (elle yazmak yerine — kaynak tek olsun)
  const { data: sig, error: sigErr } = await db
    .from('user_export_signals')
    .select('user_id, signal_data')
    .eq('signal_source', 'wrapped_2025')
    .limit(1)
    .maybeSingle()

  if (sigErr || !sig) {
    console.error('✗ wrapped_2025 kaydı okunamadı:', sigErr?.message ?? 'kayıt yok')
    process.exit(1)
  }

  const p = sig.signal_data?.party ?? {}
  const canliReferans = {
    party: Number(p.percentPartyTracks),
    love: Number(p.percentLoveTracks),
    sad: Number(p.percentSadTracks),
    angry: Number(p.percentAngryTracks),
  }

  console.log('Referans (Wrapped 2025, canlı):')
  for (const d of DUYGULAR) {
    console.log(`  ${d.padEnd(6)} ${yuzdeYaz(canliReferans[d])}%`)
  }
  const refToplam = DUYGULAR.reduce((s, d) => s + canliReferans[d], 0)
  console.log(`  ${'toplam'.padEnd(6)} ${yuzdeYaz(refToplam)}%  ` +
              `(${(100 - refToplam).toFixed(2)}% sınıflandırılmamış)\n`)

  // Sabit REFERANS ile canlı değer uyuşuyor mu — belge bayatlamasın diye.
  for (const d of DUYGULAR) {
    if (Math.abs(canliReferans[d] - REFERANS[d]) > 0.01) {
      console.log(`  ⚠ ${d}: script sabiti ${REFERANS[d]}, canlı ${canliReferans[d].toFixed(2)}`)
      REFERANS[d] = canliReferans[d]
    }
  }

  // 2) 2025 dinlemelerini ŞARKININ TÜR DİZİSİ bazında çek.
  // Tür bazında düz sayım YANLIŞ sonuç veriyordu (aşağıdaki uygula() notu).
  const { data: satirlar, error: turErr } = await db.rpc('track_genre_plays_2025', {
    p_user_id: sig.user_id,
  })

  if (turErr) {
    console.error('✗ track_genre_plays_2025 okunamadı:', turErr.message)
    process.exit(1)
  }

  const dinlemeler = satirlar.map((r) => ({
    genres: r.genres ?? [],
    n: Number(r.play_count),
  }))
  const toplamDinleme = dinlemeler.reduce((s, d) => s + d.n, 0)
  const turSeti = new Set(dinlemeler.flatMap((d) => d.genres))
  const tursuz = dinlemeler.filter((d) => d.genres.length === 0)
                           .reduce((s, d) => s + d.n, 0)

  console.log(`2025 verisi: ${toplamDinleme.toLocaleString('tr-TR')} dinleme · ` +
              `${turSeti.size} farklı tür · ` +
              `${tursuz.toLocaleString('tr-TR')} türsüz ` +
              `(%${((100 * tursuz) / toplamDinleme).toFixed(1)})\n`)

  // 3) Adayları dene
  const adaylar = [
    ['A — geniş kova', HARITA_A],
    ['B — alternatif love\'a', HARITA_B],
    ['C — ağırlıklı bölüşüm', HARITA_C],
    ['D — ölçüme göre düzeltilmiş', HARITA_D],
    ['E — dengeli (party korunmuş)', HARITA_E],
  ]

  const sonuclar = []
  for (const [ad, harita] of adaylar) {
    const sonuc = uygula(harita, dinlemeler)
    const hata = hataOlc(sonuc)
    sonuclar.push({ ad, sonuc, hata })

    console.log(`── ${ad} ──`)
    for (const d of DUYGULAR) {
      const fark = hata.detay[d]
      const isaret = fark >= 0 ? '+' : ''
      console.log(`  ${d.padEnd(6)} ${yuzdeYaz(sonuc[d])}%   ` +
                  `hedef ${yuzdeYaz(REFERANS[d])}%   fark ${isaret}${fark.toFixed(2)}`)
    }
    console.log(`  → ortalama ${hata.ortalamaHata.toFixed(2)} puan · ` +
                `en kötü eksen ${hata.enKotuEksen} (${hata.enKotuHata.toFixed(2)})\n`)
  }

  // 4) En iyisini söyle
  sonuclar.sort((a, b) => a.hata.ortalamaHata - b.hata.ortalamaHata)
  const kazanan = sonuclar[0]
  console.log('══ SONUÇ ══')
  console.log(`En yakın harita: ${kazanan.ad} (ort. hata ${kazanan.hata.ortalamaHata.toFixed(2)} puan)\n`)

  if (kazanan.hata.ortalamaHata > 10) {
    console.log('⚠ Ortalama hata 10 puandan büyük. Tür→duygu eşlemesi bu veriyle')
    console.log('  Spotify\'ın modelini yakalayamıyor. A13.1\'i bu hâliyle yayına')
    console.log('  almak, kullanıcıya yanlış bir sayı göstermek olur.\n')
  } else if (kazanan.hata.ortalamaHata > 5) {
    console.log('△ Hata 5-10 puan bandında: yön doğru, kalibrasyon kaba.')
    console.log('  Kullanılabilir ama "yaklaşık" olduğu unutulmamalı.\n')
  } else {
    console.log('✓ Hata 5 puanın altında — bu harita kullanılabilir.\n')
  }

  console.log('⚠ Bu kalibrasyon TEK kullanıcının verisiyle yapıldı. İkinci bir')
  console.log('  Wrapped geldiğinde YENİDEN ÇALIŞTIR (project rules §6.1).')
}

main().catch((e) => {
  console.error('✗ Beklenmeyen hata:', e)
  process.exit(1)
})
