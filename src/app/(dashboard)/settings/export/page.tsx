import Link from 'next/link'
import { Upload } from 'lucide-react'
import { PageHeader } from '@/components/ui/page-header'
import { requireAuth } from '@/lib/auth'
import { DataExportButton } from '@/components/settings/data-export-button'
import styles from './export.module.css'

/**
 * KVKK / GDPR veri taşınabilirliği — "verilerimi talep et".
 *
 * 🔄 2026-08-15: Bu sayfa eskiden **ZIP YÜKLEME** ekranıydı (`SpotifyExport`),
 * yani adının tam tersini yapıyordu: URL `/export`, başlık "Veri İçe Aktarma".
 * Üstelik aynı yükleme alanı `/data` sayfasında birebir tekrar ediyordu.
 * Kullanıcı "verilerimi indireceğim" diye gelip yükleme ekranı buluyordu
 * (2026-08-14 kullanıcı testi, Ş-34).
 *
 * Efendim'in kararı: *"/settings/export 'verilerimi talep et' olmalı; zip
 * yükleme sadece veri & bağlantılar kısmında olmalı."*
 *   → içe aktarma TEK yerde: `/data`
 *   → dışa aktarma TEK yerde: burası
 */
export default async function ExportPage() {
  await requireAuth()

  return (
    <>
      <PageHeader
        title="Verilerimi indir"
        subtitle="Rosso’da sana ait olan her şeyi tek dosyada al"
      />

      <section className={styles.card}>
        <p className={styles.lede}>
          Profilin, dinleme geçmişin, çalma listelerin, recap&rsquo;lerin ve sosyal
          bağlantıların tek bir JSON dosyasında hazırlanır ve tarayıcına iner.
          Dosya sende kalır — kimseyle paylaşılmaz.
        </p>

        <DataExportButton
          className={styles.action}
          iconClassName={styles.actionIcon}
          labelClassName={styles.actionLabel}
        />

        <p className={styles.note}>
          Veri taşınabilirliği hakkın (KVKK md. 11 / GDPR md. 20) kapsamındadır.
          Hazırlanması birkaç saniye sürebilir.
        </p>
      </section>

      {/* Karışıklığın kaynağı buydu: kullanıcı ZIP yüklemeyi burada arıyordu.
          Artık yönü açıkça gösteriyoruz. */}
      <section className={styles.card}>
        <h2 className={styles.subTitle}>Veri yüklemek mi istiyorsun?</h2>
        <p className={styles.lede}>
          Spotify&apos;dan indirdiğin ZIP arşivini yüklemek için Veri &amp;
          Bağlantılar sayfasını kullan.
        </p>
        <Link href="/data" className={styles.action}>
          <Upload size={16} className={styles.actionIcon} aria-hidden />
          <span className={styles.actionLabel}>Veri &amp; Bağlantılar&apos;a git</span>
        </Link>
      </section>
    </>
  )
}
