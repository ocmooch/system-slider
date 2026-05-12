import { NextRequest, NextResponse } from 'next/server'
import { writeFile, mkdir } from 'fs/promises'
import { join } from 'path'

const DEV_TOOLS = process.env.NEXT_PUBLIC_DEV_TOOLS === 'true'

export async function POST(req: NextRequest) {
  if (!DEV_TOOLS) {
    return NextResponse.json({ error: 'not available' }, { status: 404 })
  }

  let body: Record<string, unknown>
  try {
    body = await req.json()
  } catch {
    return NextResponse.json({ error: 'invalid json' }, { status: 400 })
  }

  if (body.schema !== 'tuning-export/v1') {
    return NextResponse.json({ error: 'unrecognized schema' }, { status: 400 })
  }

  const scope     = typeof body.meta === 'object' && body.meta !== null
    ? (body.meta as Record<string, unknown>).scope
    : 'unknown'
  const timestamp = Date.now()
  const date      = new Date().toISOString().slice(0, 10)
  const filename  = `${date}-${scope}-${timestamp}.json`

  const dir  = join(process.cwd(), 'docs', 'tuning-sessions')
  const path = join(dir, filename)

  await mkdir(dir, { recursive: true })
  await writeFile(path, JSON.stringify(body, null, 2), 'utf8')

  return NextResponse.json({ path: `docs/tuning-sessions/${filename}` })
}
