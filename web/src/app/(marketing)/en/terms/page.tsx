import { notFound } from 'next/navigation'
import { isPersonalInstance } from '@/lib/site-identity'
import { KullanimSartlariSayfasi } from '@/components/marketing/sayfalar/KullanimSartlariSayfasi'
import { KULLANIM_SARTLARI_METNI } from '@/components/marketing/sayfalar/kullanim-sartlari-metni'
import { marketingMetadata } from '@/lib/marketing/metadata'

const t = KULLANIM_SARTLARI_METNI.en

export const dynamic = 'force-dynamic'

export const metadata = marketingMetadata({
  dil: 'en',
  yol: '/terms',
  baslik: t.metaBaslik,
  aciklama: t.metaAciklama,
})

export default function TermsPageEn() {
  if (!isPersonalInstance()) notFound()
  return <KullanimSartlariSayfasi dil="en" />
}
