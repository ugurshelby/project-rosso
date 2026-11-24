import { notFound } from 'next/navigation'
import { isPersonalInstance } from '@/lib/site-identity'
import { HakkindaSayfasi } from '@/components/marketing/sayfalar/HakkindaSayfasi'
import { HAKKINDA_METNI } from '@/components/marketing/sayfalar/hakkinda-metni'
import { marketingMetadata } from '@/lib/marketing/metadata'

const t = HAKKINDA_METNI.en

export const dynamic = 'force-dynamic'

export const metadata = marketingMetadata({
  dil: 'en',
  yol: '/about',
  baslik: t.metaBaslik,
  aciklama: t.metaAciklama,
})

export default function AboutPageEn() {
  if (!isPersonalInstance()) notFound()
  return <HakkindaSayfasi dil="en" />
}
