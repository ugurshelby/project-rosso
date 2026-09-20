import { NextResponse } from 'next/server'
import { apiAuth } from '@/lib/auth'
import { getProfileData } from '@/lib/profile/queries'
import { createServiceClient } from '@/lib/supabase/server'
import { isUuid } from '@/lib/security/route-params'

/**
 * Profil verisi: Kendi profili ('me' veya kendi userId'si) veya
 * başka bir kullanıcının public profil verisi (block korumalı).
 */
export async function GET(
  _request: Request,
  { params }: { params: Promise<{ userId: string }> },
) {
  const oturum = await apiAuth()
  if (!oturum.ok) return oturum.response
  const user = oturum.user
  const { userId } = await params

  const isSelf = userId === 'me' || userId === user.id
  const targetUserId = isSelf ? user.id : userId

  if (!isSelf && !isUuid(targetUserId)) {
    return NextResponse.json(
      { error: 'Invalid user ID' },
      { status: 400 },
    )
  }

  if (!isSelf) {
    const serviceClient = await createServiceClient()
    const { data: isBlocked } = await serviceClient.rpc('are_blocked', {
      a: user.id,
      b: targetUserId,
    })
    if (isBlocked) {
      return NextResponse.json(
        { error: 'Profile not accessible' },
        { status: 404 },
      )
    }

    const data = await getProfileData(targetUserId, null, serviceClient)
    return NextResponse.json(data, { status: 200 })
  }

  const data = await getProfileData(user.id)
  return NextResponse.json(data, { status: 200 })
}
