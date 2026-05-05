import { NextResponse } from 'next/server'
import { validateInput } from '@/lib/validate/validate'

const MAX_INPUT_LENGTH = 200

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
    !('input' in body) ||
    typeof (body as Record<string, unknown>).input !== 'string'
  ) {
    return NextResponse.json({ error: 'input is required and must be a string' }, { status: 400 })
  }

  const { input } = body as { input: string }

  if (input.trim().length === 0) {
    return NextResponse.json({ error: 'input must not be empty' }, { status: 400 })
  }

  if (input.length > MAX_INPUT_LENGTH) {
    return NextResponse.json(
      { error: `input must not exceed ${MAX_INPUT_LENGTH} characters` },
      { status: 400 },
    )
  }

  try {
    const result = await validateInput(input)
    return NextResponse.json(result)
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Unknown error'
    return NextResponse.json({ error: message }, { status: 500 })
  }
}
