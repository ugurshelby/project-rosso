import type { Dil } from '@/lib/marketing/dil'
import { SITE_IDENTITY } from '@/lib/site-identity'

/**
 * Kullanım şartları — iki dilin tek kaynağı (2026-10-12).
 *
 * `/terms` o güne dek YOKTU; footer'da bağlantı verilecek bir sayfa
 * bulunmuyordu. Bu metin davetli alfa aşamasındaki, Spotify verisi işleyen
 * tek kişilik bir ürüne göre yazıldı ve gerçek davranışa dayanır:
 *  - kayıt yalnız davetle (migration 0359, `lib/auth/davet.ts`),
 *  - Spotify hesabı bağlama + Spotify'ın dışa aktarma ZIP'i,
 *  - silme akışı ve veri kategorileri `gizlilik-metni.ts`te (tekrar edilmez,
 *    bağlantı verilir; iki metin birbirinden ayrışmasın).
 *
 * ⚠ Buraya tescilli şirket, adres, vergi no, mahkeme/yetki maddesi ya da
 * ekip YAZILMAZ — hiçbiri doğrulanmış bir bilgi değil. Rosso, kurucusu
 * adıyla anılan bağımsız bir üründür (`lib/site-identity.ts`). Bu metin hukuki
 * danışmanlık yerine geçmez; ticari lansman öncesinde bir hukukçuya gösterilmeli.
 */

export interface SartBolumu {
  baslik: string
  govde: string[]
  maddeler?: string[]
  /** Gizlilik politikasına satır içi bağlantı: `once` + [link] + `sonra`. */
  gizlilikBagi?: { once: string; link: string; sonra: string }
}

export interface KullanimSartlariMetni {
  metaBaslik: string
  metaAciklama: string
  geri: string
  baslik: string
  guncelleme: string
  giris: string
  bolumler: SartBolumu[]
  iletisim: { baslik: string; epostaliOnce: string; epostaliSonra: string }
}

const tr: KullanimSartlariMetni = {
  metaBaslik: 'Kullanım şartları',
  metaAciklama:
    'Rosso’yu kullanırken geçerli sade şartlar: davetli alfa aşaması, Spotify bağlantısı, ' +
    'hesabın ve sorumlulukların sınırları.',
  geri: 'Ana sayfa',
  baslik: 'Kullanım şartları',
  guncelleme: 'Son güncelleme: 12 Ekim 2026',
  giris:
    'Rosso, Spotify dinleme geçmişini recap’lere, bir müzik kimliğine ve çalma ' +
    'listelerine dönüştüren, bağımsız olarak geliştirilen bir üründür. Rosso’yu ' +
    'kullanarak aşağıdaki şartları kabul etmiş olursun. Kısa tuttuk; anlamadığın ' +
    'bir yer olursa yaz.',

  bolumler: [
    {
      baslik: 'Hizmeti kim sunuyor',
      govde: [
        `Rosso (Project Rosso), ${SITE_IDENTITY.founder} tarafından bağımsız olarak ` +
          'geliştirilir ve yürütülür. Bu metinde “biz” dediğimizde proje sahibini kastediyoruz.',
      ],
    },
    {
      baslik: 'Davetli alfa aşaması',
      govde: [
        'Rosso şu an davetli alfa aşamasındadır. Kayıt davet listesiyle sınırlıdır; ' +
          'özellikler değişebilir, eklenip kaldırılabilir ve hizmet zaman zaman kesintiye ' +
          'uğrayabilir.',
        'Alfa boyunca kullanım ücretsizdir. Kalıcı fiyatlar yayından önce duyurulur; o ' +
          'güne kadar ödeme yoktur.',
      ],
    },
    {
      baslik: 'Spotify bağlantın ve verilerin',
      govde: [
        'Rosso’yu kullanmak için Spotify hesabını bağlayabilir ve/veya Spotify’dan ' +
          'indirdiğin dinleme geçmişi dosyasını (ZIP) yükleyebilirsin. Bunu yalnızca kendi ' +
          'hesabın ve kendi verin için yap.',
        'Rosso, Spotify ile bağlantılı değildir ve Spotify tarafından onaylanmamıştır. ' +
          'Spotify adı ve logosu Spotify’a aittir; Spotify hesabın için Spotify’ın kendi ' +
          'şartları geçerli olmaya devam eder.',
        'Bağlantıyı istediğin an Settings’ten kaldırabilirsin.',
      ],
      gizlilikBagi: {
        once: 'Verilerinin nasıl işlendiği, nerede saklandığı ve nasıl silindiği ',
        link: 'gizlilik politikasında',
        sonra: ' anlatılır.',
      },
    },
    {
      baslik: 'Hesabın ve kabul edilebilir kullanım',
      govde: ['Rosso’yu kullanırken şunları kabul edersin:'],
      maddeler: [
        'Hesabının güvenliğinden sen sorumlusun; şifreni ve bağlı hesapları başkasıyla paylaşma.',
        'Başkasının Spotify hesabını ya da verisini, onun izni olmadan bağlama veya yükleme.',
        'Hizmeti bozmaya, aşırı yüklemeye, otomatik araçlarla toplu istek göndermeye ya da güvenlik önlemlerini aşmaya çalışma.',
        'Rosso’yu yasa dışı bir amaçla kullanma.',
      ],
    },
    {
      baslik: 'İçerik ve fikri mülkiyet',
      govde: [
        'Rosso’nun adı, arayüzü, tasarımı ve yazılımı proje sahibine aittir. Şarkı, sanatçı ' +
          've albüm adları ile kapak görselleri Spotify’a ve ilgili hak sahiplerine aittir; ' +
          'Rosso bunları yalnızca senin kendi hesabının verisini sana göstermek için kullanır.',
        'Yüklediğin dinleme geçmişi ve oluşturduğun listeler sende kalır; Rosso onları ' +
          'yalnızca hizmeti sunmak için işler.',
      ],
    },
    {
      baslik: 'Otomatik üretilen çıktılar',
      govde: [
        'Müzik kimliğin, recap’lerin ve ruh haline göre listeler gibi çıktılar dinleme ' +
          'verinden otomatik üretilir. Keşif ve eğlence içindir; hatalı ya da eksik ' +
          'olabilir. Önemli bir karar için dayanak yapma.',
      ],
    },
    {
      baslik: 'Sorumluluğun sınırı',
      govde: [
        'Rosso alfa aşamasında “olduğu gibi” sunulur; kesintisizlik, hatasızlık ya da ' +
          'belirli bir amaca uygunluk garanti edilmez. Yasaların izin verdiği ölçüde, ' +
          'hizmetin kullanımından ya da kullanılamamasından doğan dolaylı zararlardan ' +
          'sorumlu tutulamayız. Bu madde, yasal olarak sınırlanamayacak haklarını etkilemez.',
      ],
    },
    {
      baslik: 'Hesabı kapatma',
      govde: [
        'Hesabını istediğin an Settings → “Delete account” ile silebilirsin. Şartlara ' +
          'aykırı kullanım ya da hizmete zarar veren davranış hâlinde erişimi kısıtlama ya ' +
          'da hesabı kapatma hakkımız saklıdır.',
      ],
    },
    {
      baslik: 'Şartlarda değişiklik',
      govde: [
        'Rosso alfa aşamasında olduğu için bu şartlar değişebilir. Önemli bir değişiklikte ' +
          'bu sayfadaki “Son güncelleme” tarihi yenilenir; Rosso’yu kullanmaya devam etmen ' +
          'güncel şartları kabul ettiğin anlamına gelir.',
      ],
    },
  ],

  iletisim: {
    baslik: 'İletişim',
    epostaliOnce: 'Bu şartlarla ilgili sorular için: ',
    epostaliSonra: '.',
  },
}

const en: KullanimSartlariMetni = {
  metaBaslik: 'Terms of use',
  metaAciklama:
    'The plain terms that apply when you use Rosso: the invite-only alpha, the Spotify ' +
    'connection, and the limits of your account and our responsibility.',
  geri: 'Home',
  baslik: 'Terms of use',
  guncelleme: 'Last updated: 12 October 2026',
  giris:
    'Rosso is an independently developed product that turns your Spotify listening ' +
    'history into recaps, a musical identity and playlists. By using Rosso you accept ' +
    'the terms below. We kept them short; if anything is unclear, write to us.',

  bolumler: [
    {
      baslik: 'Who provides the service',
      govde: [
        `Rosso (Project Rosso) is developed and run independently by ${SITE_IDENTITY.founder}. ` +
          'In this text, “we” means the project owner.',
      ],
    },
    {
      baslik: 'Invite-only alpha',
      govde: [
        'Rosso is currently in an invite-only alpha. Sign-up is limited to an invite list; ' +
          'features may change, be added or removed, and the service may be interrupted ' +
          'from time to time.',
        'Rosso is free during the alpha. Permanent pricing will be announced before launch; ' +
          'until then there is nothing to pay.',
      ],
    },
    {
      baslik: 'Your Spotify connection and data',
      govde: [
        'To use Rosso you can connect your Spotify account and/or upload the listening ' +
          'history file (ZIP) you downloaded from Spotify. Do this only for your own ' +
          'account and your own data.',
        'Rosso is not affiliated with Spotify and is not endorsed by Spotify. The Spotify ' +
          'name and logo belong to Spotify; Spotify’s own terms continue to apply to your ' +
          'Spotify account.',
        'You can remove the connection at any time from Settings.',
      ],
      gizlilikBagi: {
        once: 'How your data is processed, where it is stored and how it is deleted is described in the ',
        link: 'privacy policy',
        sonra: '.',
      },
    },
    {
      baslik: 'Your account and acceptable use',
      govde: ['By using Rosso you agree to the following:'],
      maddeler: [
        'You are responsible for the security of your account; do not share your password or connected accounts.',
        'Do not connect or upload someone else’s Spotify account or data without their permission.',
        'Do not try to break or overload the service, send bulk requests with automated tools, or bypass its security measures.',
        'Do not use Rosso for any unlawful purpose.',
      ],
    },
    {
      baslik: 'Content and intellectual property',
      govde: [
        'The Rosso name, interface, design and software belong to the project owner. Track, ' +
          'artist and album names and cover art belong to Spotify and the respective rights ' +
          'holders; Rosso uses them only to show you the data of your own account.',
        'The listening history you upload and the playlists you create stay yours; Rosso ' +
          'processes them only to provide the service.',
      ],
    },
    {
      baslik: 'Automatically generated output',
      govde: [
        'Output such as your musical identity, your recaps and mood-based playlists is ' +
          'generated automatically from your listening data. It is for discovery and fun; ' +
          'it can be wrong or incomplete. Do not rely on it for important decisions.',
      ],
    },
    {
      baslik: 'Limits of responsibility',
      govde: [
        'During the alpha Rosso is provided “as is”: no guarantee of uninterrupted or ' +
          'error-free operation or of fitness for a particular purpose. To the extent the ' +
          'law allows, we cannot be held liable for indirect damages arising from using or ' +
          'being unable to use the service. This does not affect any rights you have that ' +
          'cannot legally be limited.',
      ],
    },
    {
      baslik: 'Closing your account',
      govde: [
        'You can delete your account at any time from Settings → “Delete account”. If the ' +
          'service is used against these terms or in a way that harms it, we reserve the ' +
          'right to restrict access or close the account.',
      ],
    },
    {
      baslik: 'Changes to these terms',
      govde: [
        'Because Rosso is in alpha, these terms may change. When a change is significant, ' +
          'the “Last updated” date on this page is refreshed; continuing to use Rosso means ' +
          'you accept the current terms.',
      ],
    },
  ],

  iletisim: {
    baslik: 'Contact',
    epostaliOnce: 'For questions about these terms: ',
    epostaliSonra: '.',
  },
}

export const KULLANIM_SARTLARI_METNI: Record<Dil, KullanimSartlariMetni> = { tr, en }
