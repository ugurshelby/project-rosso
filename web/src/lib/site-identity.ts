/**
 * Site kimliği — TEK doğruluk kaynağı (2026-10-12).
 *
 * Kurucu adı, alan adı, iletişim adresi ve profil bağlantıları SİTENİN HER
 * YERİNDE buradan okunur: footer, /about, /terms, /privacy, /help ve kök
 * layout'taki JSON-LD. Başka bir dosyada bu değerlerden birini elle yazmak
 * yasaktır — iki yerde farklı yazılmış bir ad ya da adres, doğrulama
 * sırasında "tutarsız kimlik" olarak görünür.
 *
 * ⚠ Buraya YALNIZ doğrulanabilir alanlar girer. Tescilli şirket, adres,
 * telefon, vergi no, ekip, yatırım, müşteri, ödül, basın veya kullanıcı
 * sayısı ASLA eklenmez; Rosso, kurucusu adıyla anılan bağımsız bir üründür.
 * Kullanıcı hakkında tek söylenebilen şey "davetli alfa aşamasında"dır.
 */
export const SITE_IDENTITY = {
  /** Ürün adı — arayüzde ve başlıklarda geçen kısa ad. */
  productName: 'Rosso',
  /** Proje adı — telif satırında ve JSON-LD `alternateName`inde. */
  projectName: 'Project Rosso',
  /** Kurucu — Rosso'yu bağımsız olarak geliştiren kişi. */
  founder: 'Muhammed Uğur Acıelma',
  /** Kanonik site adresi, sonunda eğik çizgi YOK. */
  url: 'https://www.project-rosso.site',
  /** Tek iletişim kanalı: destek, gizlilik/KVKK başvurusu ve genel yazışma. */
  email: 'iletisim@project-rosso.site',
  /** Kurucunun LinkedIn profili (adres olduğu gibi, yüzde-kodlu). */
  linkedin: 'https://www.linkedin.com/in/u%C4%9Fur-ac%C4%B1elma-06182b378/',
  /** Kurucunun GitHub profili. */
  github: 'https://github.com/ugurshelby',
  /** Telif satırındaki yıl. */
  copyrightYear: 2026,
} as const

export function isPersonalInstance(profile = process.env.NEXT_PUBLIC_ROSSO_INSTANCE): boolean {
  return profile === 'personal'
}

/** `mailto:` bağlantısı — e-postayı her yerde aynı biçimde bağlar. */
export function kimlikMailto(email: string = SITE_IDENTITY.email): string {
  return `mailto:${email}`
}

/** Footer telif satırı: "© 2026 Project Rosso · Muhammed Uğur Acıelma". */
export function telifSatiri(): string {
  const k = SITE_IDENTITY
  const project = `© ${k.copyrightYear} ${k.projectName}`
  return isPersonalInstance() ? `${project} · ${k.founder}` : project
}
