import { HakkindaSayfasi } from '@/components/marketing/sayfalar/HakkindaSayfasi'
import { HAKKINDA_METNI } from '@/components/marketing/sayfalar/hakkinda-metni'
import { marketingMetadata } from '@/lib/marketing/metadata'

const t = HAKKINDA_METNI.tr

export const metadata = marketingMetadata({
  dil: 'tr',
  yol: '/about',
  baslik: t.metaBaslik,
  aciklama: t.metaAciklama,
})

export default function AboutPage() {
  return <HakkindaSayfasi dil="tr" />
}
