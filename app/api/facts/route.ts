import { NextResponse } from 'next/server'
import { FactsRequestSchema } from '@/lib/facts/types'
import { generateFacts, FACTS_BATCH_SIZE } from '@/lib/facts/generate'

export async function POST(request: Request) {
  let body: unknown
  try {
    body = await request.json()
  } catch {
    return NextResponse.json({ error: 'Invalid JSON body' }, { status: 400 })
  }

  const parsed = FactsRequestSchema.safeParse(body)
  if (!parsed.success) {
    return NextResponse.json(
      { error: 'Invalid request body', details: parsed.error.flatten() },
      { status: 400 },
    )
  }

  const { entries, system, axis, framing } = parsed.data

  if (entries.length > FACTS_BATCH_SIZE) {
    return NextResponse.json(
      { error: `Batch too large: maximum ${FACTS_BATCH_SIZE} entries per request` },
      { status: 400 },
    )
  }

  try {
    const result = await generateFacts(entries, system, axis, framing)
    return NextResponse.json(result)
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Unknown error'
    return NextResponse.json({ error: message }, { status: 500 })
  }
}
