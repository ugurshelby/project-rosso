import type { Dil } from '@/lib/marketing/dil'
import { SITE_IDENTITY } from '@/lib/site-identity'

/**
 * Hakkında sayfası metni — iki dilin tek kaynağı (2026-10-12).
 *
 * Bu sayfanın işi bir ziyaretçiye (ve bir inceleme sürecine) şunu
 * söylemek: Rosso nedir, kim yapıyor, nasıl ulaşılır, hangi aşamada.
 *
 * ⚠ SADECE doğrulanabilir bilgi yazılır:
 *  - kurucu adı ve profil bağlantıları `lib/site-identity.ts`ten gelir,
 *  - "bağımsız olarak geliştirilen bir ürün" dışında bir kurumsal yapı
 *    (şirket, adres, ekip, yatırım, müşteri, ödül, basın) İDDİA EDİLMEZ,
 *  - kullanıcı hakkında tek ifade "davetli alfa aşamasında"dır — sayı yok,
 *  - ürün iddiası yalnız çalışan özelliklerdir; Rosso saf Spotify
 *    platformudur, çok platform vaadi YAZILMAZ (bkz. `sozluk.ts` notu).
 */

export interface HakkindaMetni {
  metaBaslik: string
  metaAciklama: string
  geri: string
  baslik: string
  /** Konumlandırma cümlesi — sayfanın en büyük yazısı. */
  slogan: string
  giris: string

  nedir: {
    baslik: string
    govde: string
    maddeler: string[]
    kapsamNotu: string
  }

  alfa: { baslik: string; govde: string }

  kurucu: {
    baslik: string
    rol: string
    govde: string
    profilEtiketi: string
    linkedin: string
    github: string
    yeniSekme: string
  }

  iletisim: { baslik: string; epostaliOnce: string; epostaliSonra: string }

  guven: {
    baslik: string
    govde: string
    gizlilik: string
    sartlar: string
    spotifyNotu: string
  }
}

const tr: HakkindaMetni = {
  metaBaslik: 'Hakkında',
  metaAciklama:
    `Rosso, ${SITE_IDENTITY.founder} tarafından bağımsız olarak geliştirilen, ` +
    'Spotify geçmişini müzik kimliğine dönüştüren bir ürün. Şu an davetli alfa aşamasında.',
  geri: 'Ana sayfa',
  baslik: 'Rosso hakkında',
  slogan: 'Spotify ne dinlediğini gösterir, Rosso seni anlatır.',
  giris:
    'Rosso, Spotify dinleme geçmişini recap’lere, bir müzik kimliğine ve yıllara yayılan ' +
    'bir yolculuğa dönüştürür. Kurucusu adıyla anılan, bağımsız olarak geliştirilen bir üründür.',

  nedir: {
    baslik: 'Rosso nedir',
    govde:
      'Spotify sana en çok neyi dinlediğini gösterir. Rosso bir adım ötesine geçer: ' +
      'dinleme geçmişini bir hikâyeye çevirir, hangi dönemde nasıl bir dinleyici ' +
      'olduğunu ve zevkinin yıllar içinde nasıl değiştiğini anlatır.',
    maddeler: [
      'Recap: ay ve yıl bitince dinlediklerinin özeti.',
      'Taste: baskın türlerin, gün içi ritmin ve bırakmadığın sanatçılarla bir müzik kimliği.',
      'Journey: yıllara yayılan dinleme yolculuğun.',
      'Ruh haline göre çalma listeleri.',
    ],
    kapsamNotu: 'Rosso şu an yalnızca Spotify ile çalışır.',
  },

  alfa: {
    baslik: 'Şu an: davetli alfa',
    govde:
      'Rosso şu an davetli alfa aşamasında. Kayıt davet listesiyle sınırlı, ' +
      'özellikler hâlâ şekilleniyor ve alfa boyunca kullanım ücretsiz. ' +
      'Erken kullanıcıların geri bildirimi ürünün yönünü doğrudan belirliyor.',
  },

  kurucu: {
    baslik: 'Kurucu',
    rol: 'Kurucu',
    govde:
      `Rosso’yu ${SITE_IDENTITY.founder} kurdu ve bağımsız olarak geliştiriyor. ` +
      'Ürünün yönü ile kullanıcı verisine dair sorumluluk doğrudan onda. ' +
      'Soru ve geri bildirimlerin için aşağıdaki adres açık.',
    profilEtiketi: 'Kurucunun profilleri',
    linkedin: 'LinkedIn',
    github: 'GitHub',
    yeniSekme: '(yeni sekmede açılır)',
  },

  iletisim: {
    baslik: 'İletişim',
    epostaliOnce: 'Soru, geri bildirim ya da veri talebi için: ',
    epostaliSonra: '.',
  },

  guven: {
    baslik: 'Verin senin',
    govde: 'Verilerin satılmaz, reklam için kullanılmaz. Ayrıntılar iki kısa metinde:',
    gizlilik: 'Gizlilik politikası',
    sartlar: 'Kullanım şartları',
    spotifyNotu:
      'Rosso, Spotify ile bağlantılı değildir ve Spotify tarafından onaylanmamıştır.',
  },
}

const en: HakkindaMetni = {
  metaBaslik: 'About',
  metaAciklama:
    `Rosso is an independently developed product by ${SITE_IDENTITY.founder} that turns ` +
    'your Spotify history into a musical identity. Currently in an invite-only alpha.',
  geri: 'Home',
  baslik: 'About Rosso',
  slogan: 'Spotify shows what you listened to. Rosso tells who you are.',
  giris:
    'Rosso turns your Spotify listening history into recaps, a musical identity and a ' +
    'journey across the years. It is an independently developed product, and it is ' +
    'named after its founder.',

  nedir: {
    baslik: 'What Rosso is',
    govde:
      'Spotify shows you what you played most. Rosso goes one step further: it turns ' +
      'your listening history into a story, telling you what kind of listener you were ' +
      'in each period and how your taste has changed over the years.',
    maddeler: [
      'Recap: a summary of what you listened to when a month or year ends.',
      'Taste: a musical identity from your dominant genres, your rhythm through the day and the artists you never left.',
      'Journey: your listening story across the years.',
      'Mood-based playlists.',
    ],
    kapsamNotu: 'Rosso currently works with Spotify only.',
  },

  alfa: {
    baslik: 'Right now: invite-only alpha',
    govde:
      'Rosso is currently in an invite-only alpha. Sign-up is limited to an invite list, ' +
      'features are still taking shape, and it is free during the alpha. Feedback from ' +
      'early users directly shapes where the product goes.',
  },

  kurucu: {
    baslik: 'Founder',
    rol: 'Founder',
    govde:
      `${SITE_IDENTITY.founder} founded Rosso and develops it independently. ` +
      'The direction of the product and responsibility for user data rest directly with ' +
      'them. The address below is open for questions and feedback.',
    profilEtiketi: 'Founder profiles',
    linkedin: 'LinkedIn',
    github: 'GitHub',
    yeniSekme: '(opens in a new tab)',
  },

  iletisim: {
    baslik: 'Contact',
    epostaliOnce: 'For questions, feedback or data requests: ',
    epostaliSonra: '.',
  },

  guven: {
    baslik: 'Your data is yours',
    govde: 'Your data is never sold or used for advertising. The details are in two short texts:',
    gizlilik: 'Privacy policy',
    sartlar: 'Terms of use',
    spotifyNotu: 'Rosso is not affiliated with Spotify and is not endorsed by Spotify.',
  },
}

export const HAKKINDA_METNI: Record<Dil, HakkindaMetni> = { tr, en }
