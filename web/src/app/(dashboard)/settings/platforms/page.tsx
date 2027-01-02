import { redirect } from 'next/navigation'

interface PlatformsPageProps {
  searchParams: Promise<Record<string, string | string[] | undefined>>
}

/** OAuth dönüşü buraya gelebilir; yalnız `connected` ve `error` parametrelerini `/data`'ya taşır. */
export default async function PlatformsPage({ searchParams }: PlatformsPageProps) {
  const params = await searchParams
  const next = new URLSearchParams()

  if (typeof params.connected === 'string' && params.connected.length > 0) {
    next.set('connected', params.connected)
  }
  if (typeof params.error === 'string' && params.error.length > 0) {
    next.set('error', params.error)
  }

  const query = next.toString()
  redirect(query ? `/data?${query}` : '/data')
}
