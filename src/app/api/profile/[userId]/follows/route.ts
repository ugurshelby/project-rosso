import { NextResponse } from 'next/server'
import { apiAuth } from '@/lib/auth'
import { getFollowList } from '@/lib/social/profile'

/**
 * Takipçi/Takip listesi (Instagram tarzı). `userId` burada bakılan profilin
 * gerçek user_id'si (username değil — public-profile-view zaten profile.userId'yi
 * biliyor). Block edilen kullanıcılar social_profiles_public view'ının
 * block-filtresi sayesinde otomatik elenir (ayrı bir kontrol gerekmez).
 * 2026-07-17 — Efendim: takipçi sayısına tıklayınca liste açılmıyordu.
 */
export async function GET(
  request: Request,
  { params }: { params: Promise<{ userId: string }> },
) {
  const oturum = await apiAuth()
  if (!oturum.ok) return oturum.response
  const { userId } = await params
  const { searchParams } = new URL(request.url)

  const kind = searchParams.get('kind') === 'following' ? 'following' : 'followers'
  const offset = Number(searchParams.get('offset') ?? '0')

  const result = await getFollowList(userId, kind, Number.isFinite(offset) ? offset : 0)
  return NextResponse.json(result, { status: 200 })
}
