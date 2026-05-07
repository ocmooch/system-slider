import { NextResponse } from 'next/server'

export async function GET() {
  const useLiveApi = process.env.USE_LIVE_API === 'true'
  return NextResponse.json({ useLiveApi })
}
