import { NextResponse } from 'next/server'
import { getCachedSpectrum } from '@/lib/spectrum/cache'

export async function POST(request: Request) {
  let body: unknown
  try {
    body = await request.json()
  } catch {
    return NextResponse.json({ error: 'Invalid JSON body' }, { status: 400 })
  }

  if (
    typeof body !== 'object' ||
    body === null ||
    !('concept' in body) ||
    typeof (body as Record<string, unknown>).concept !== 'string'
  ) {
    return NextResponse.json({ error: 'concept is required and must be a string' }, { status: 400 })
  }

  const { concept, framing } = body as { concept: string; framing?: string }

  if (concept.trim().length === 0) {
    return NextResponse.json({ error: 'concept must not be empty' }, { status: 400 })
  }

  if (framing !== undefined && typeof framing !== 'string') {
    return NextResponse.json({ error: 'framing must be a string when present' }, { status: 400 })
  }

  try {
    const result = await getCachedSpectrum(concept, framing)
    return NextResponse.json(result)
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Unknown error'
    return NextResponse.json({ error: message }, { status: 500 })
  }
}
