import { ProfileSkeleton } from '@/components/social/profile-skeleton'

// /profile artık birleşik public-profile-view'i render ediyor (B düzeni),
// bu yüzden iskelet de ortak ProfileSkeleton.
export default function ProfileLoading() {
  return <ProfileSkeleton />
}
