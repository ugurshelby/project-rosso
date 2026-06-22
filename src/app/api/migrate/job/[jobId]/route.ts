import { NextResponse } from 'next/server'
import { requireAuth } from '@/lib/auth'
import { getMigrationJob } from '@/lib/migration/engine'

export async function GET(
  _req: Request,
  { params }: { params: Promise<{ jobId: string }> },
) {
  await requireAuth()
  const { jobId } = await params
  const job = await getMigrationJob(jobId)

  if (!job) {
    return NextResponse.json({ error: 'Job not found' }, { status: 404 })
  }
  return NextResponse.json({ job })
}
