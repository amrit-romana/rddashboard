/**
 * /api/webhook — n8n → Dashboard real-time push
 *
 * n8n calls this endpoint when:
 * - A new supplier invoice is processed
 * - A payment is received
 * - A new lead comes in via email
 * - A quotation is approved by a client
 *
 * Uses Server-Sent Events (SSE) for real-time updates.
 * The dashboard connects to /api/webhook/stream to receive live events.
 */

import { NextRequest, NextResponse } from 'next/server'

const WEBHOOK_SECRET = process.env.WEBHOOK_SECRET || ''

// In-memory event bus (for single-server deployments)
// For multi-instance: swap with Redis pub/sub
const subscribers = new Set<(event: object) => void>()

export function addSubscriber(fn: (event: object) => void) {
  subscribers.add(fn)
  return () => subscribers.delete(fn)
}

export function broadcast(event: object) {
  subscribers.forEach(fn => fn(event))
}

// POST — n8n calls this to push an event
export async function POST(req: NextRequest) {
  const secret = req.headers.get('x-webhook-secret')
  if (WEBHOOK_SECRET && secret !== WEBHOOK_SECRET) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  }

  let body: object
  try {
    body = await req.json()
  } catch {
    return NextResponse.json({ error: 'Invalid JSON' }, { status: 400 })
  }

  broadcast(body)
  console.log('[webhook] Event received:', JSON.stringify(body).substring(0, 100))

  return NextResponse.json({ ok: true, ts: new Date().toISOString() })
}
