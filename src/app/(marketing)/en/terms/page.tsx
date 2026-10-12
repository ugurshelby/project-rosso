import { KullanimSartlariSayfasi } from '@/components/marketing/sayfalar/KullanimSartlariSayfasi'
import { KULLANIM_SARTLARI_METNI } from '@/components/marketing/sayfalar/kullanim-sartlari-metni'
import { marketingMetadata } from '@/lib/marketing/metadata'

const t = KULLANIM_SARTLARI_METNI.en

export const metadata = marketingMetadata({
  dil: 'en',
  yol: '/terms',
  baslik: t.metaBaslik,
  aciklama: t.metaAciklama,
})

export default function TermsPageEn() {
  return <KullanimSartlariSayfasi dil="en" />
}
