import { NextResponse } from 'next/server'

// Railway healthcheck — auth gerektirmez, sadece servisin ayakta olduğunu doğrular.
export async function GET() {
  return NextResponse.json({ ok: true })
}
