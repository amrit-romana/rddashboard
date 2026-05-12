import { NextRequest, NextResponse } from 'next/server'

const N8N_BASE = process.env.N8N_BASE_URL || 'http://localhost:5678'
const N8N_KEY  = process.env.N8N_API_KEY  || ''

const ROUTE_MAP: Record<string, string> = {
  invoices:   'dashboard-invoices',
  quotations: 'dashboard-quotations',
  clients:    'dashboard-clients',
  expenses:   'dashboard-expenses',
  approvals:  'dashboard-approvals',
  financial:  'dashboard-financials',
}

export async function GET(
  req: NextRequest,
  context: { params: Promise<{ resource: string }> }
) {
  const { resource } = await context.params
  const n8nPath = ROUTE_MAP[resource]

  if (!n8nPath) {
    return NextResponse.json({ error: `Unknown resource: ${resource}` }, { status: 404 })
  }

  try {
    const res = await fetch(`${N8N_BASE}/webhook/${n8nPath}`, {
      headers: { 'X-API-Key': N8N_KEY, 'Content-Type': 'application/json' },
      cache: 'no-store',
    })
    if (!res.ok) return NextResponse.json(getEmpty(resource))
    const data = await res.json()
    return NextResponse.json(data)
  } catch {
    return NextResponse.json(getEmpty(resource))
  }
}

function getEmpty(r: string): object {
  const map: Record<string, object> = {
    invoices:   { invoices: [] },
    quotations: { quotations: [] },
    clients:    { clients: [] },
    expenses:   { expenses: [] },
    approvals:  { approvals: [] },
    financial:  { financial: { monthRevenue:0, monthRevenueExGST:0, monthExpenses:0, monthExpensesExGST:0, monthProfit:0, profitMargin:0, gstCollected:0, gstCredits:0, netGSTPayable:0, totalOutstanding:0, totalOverdue:0, overdueCount:0, pendingQuotesValue:0, pendingQuotesCount:0, weekRevenue:0, weekExpenses:0, expectedThisWeek:0, expectedNextWeek:0, periodLabel:'—' } },
  }
  return map[r] || {}
}
