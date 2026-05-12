import { NextRequest, NextResponse } from 'next/server'

const N8N_BASE = process.env.N8N_BASE_URL || 'http://localhost:5678'
const N8N_KEY  = process.env.N8N_API_KEY  || ''

const ACTION_MAP: Record<string, string> = {
  'mark-paid':      'action-mark-paid',
  'approve-quote':  'action-approve-quote',
  'approve-email':  'action-approve-email',
  'send-reminder':  'action-send-reminder',
  'reject':         'action-reject',
  'trigger-report': 'trigger-report',
}

export async function POST(
  req: NextRequest,
  context: { params: Promise<{ action: string }> }
) {
  const { action } = await context.params
  const n8nPath = ACTION_MAP[action]
  if (!n8nPath) return NextResponse.json({ success: false, error: 'Unknown action' }, { status: 404 })

  let body: object = {}
  try { body = await req.json() } catch {}

  try {
    const res = await fetch(`${N8N_BASE}/webhook/${n8nPath}`, {
      method: 'POST',
      headers: { 'X-API-Key': N8N_KEY, 'Content-Type': 'application/json' },
      body: JSON.stringify(body),
    })
    const data = await res.json().catch(() => ({}))
    return NextResponse.json({ success: res.ok, ...data })
  } catch {
    return NextResponse.json({ success: false, error: 'n8n unreachable' }, { status: 503 })
  }
}
