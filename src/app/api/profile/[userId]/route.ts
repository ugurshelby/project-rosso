import { NextResponse } from 'next/server'
import { apiAuth } from '@/lib/auth'
import { getProfileData } from '@/lib/profile/queries'

/**
 * Profil verisi (Faz 8 öncesi).
 * Yalnızca kendi profili (`/me` veya kendi userId'si) desteklenir; başkasının
 * profili Faz 9+ sosyal özelliktir. Başkasının id'si istenirse 403.
 */
export async function GET(
  _request: Request,
  { params }: { params: Promise<{ userId: string }> },
) {
  const oturum = await apiAuth()
  if (!oturum.ok) return oturum.response
  const user = oturum.user
  const { userId } = await params

  if (userId !== 'me' && userId !== user.id) {
    return NextResponse.json(
      { error: 'Yalnızca kendi profilini görüntüleyebilirsin.' },
      { status: 403 },
    )
  }

  const data = await getProfileData(user.id)
  return NextResponse.json(data, { status: 200 })
}
