/**
 * n8n Client
 * All dashboard → n8n communication goes through here.
 * n8n reads Google Sheets and returns structured JSON.
 */

import type {
  Invoice, Quotation, Client, Expense,
  FinancialSummary, PendingApproval, DailyReport, N8NResponse
} from '@/types'

const N8N_BASE_URL = process.env.N8N_BASE_URL || 'http://localhost:5678'
const N8N_API_KEY  = process.env.N8N_API_KEY  || ''

// ─── Base fetcher ──────────────────────────────────────────────────────────────
async function n8nFetch<T>(
  path: string,
  options: RequestInit = {}
): Promise<N8NResponse<T>> {
  const url = `${N8N_BASE_URL}/webhook/${path}`

  try {
    const res = await fetch(url, {
      ...options,
      headers: {
        'Content-Type': 'application/json',
        'X-API-Key': N8N_API_KEY,
        ...options.headers,
      },
      next: { revalidate: 0 }, // always fresh — n8n is source of truth
    })

    if (!res.ok) {
      throw new Error(`n8n returned ${res.status}: ${res.statusText}`)
    }

    const json = await res.json()
    return { success: true, data: json, timestamp: new Date().toISOString() }
  } catch (err) {
    console.error(`[n8n] ${path} failed:`, err)
    return {
      success: false,
      data: null as T,
      error: err instanceof Error ? err.message : 'Unknown error',
      timestamp: new Date().toISOString(),
    }
  }
}

// ─── READ endpoints (dashboard pulls from n8n) ─────────────────────────────────

export async function getFinancialSummary(): Promise<FinancialSummary | null> {
  const res = await n8nFetch<FinancialSummary>('dashboard-financials')
  return res.success ? res.data : null
}

export async function getInvoices(): Promise<Invoice[]> {
  const res = await n8nFetch<Invoice[]>('dashboard-invoices')
  return res.success ? res.data : []
}

export async function getQuotations(): Promise<Quotation[]> {
  const res = await n8nFetch<Quotation[]>('dashboard-quotations')
  return res.success ? res.data : []
}

export async function getClients(): Promise<Client[]> {
  const res = await n8nFetch<Client[]>('dashboard-clients')
  return res.success ? res.data : []
}

export async function getExpenses(): Promise<Expense[]> {
  const res = await n8nFetch<Expense[]>('dashboard-expenses')
  return res.success ? res.data : []
}

export async function getPendingApprovals(): Promise<PendingApproval[]> {
  const res = await n8nFetch<PendingApproval[]>('dashboard-approvals')
  return res.success ? res.data : []
}

export async function getDailyReport(date?: string): Promise<DailyReport | null> {
  const path = date ? `dashboard-report?date=${date}` : 'dashboard-report'
  const res = await n8nFetch<DailyReport>(path)
  return res.success ? res.data : null
}

// ─── WRITE endpoints (dashboard triggers n8n actions) ─────────────────────────

export async function markInvoicePaid(invoiceNumber: string, paidDate?: string) {
  return n8nFetch('action-mark-paid', {
    method: 'POST',
    body: JSON.stringify({ invoiceNumber, paidDate: paidDate || new Date().toLocaleDateString('en-AU') }),
  })
}

export async function approveQuotation(quoteNumber: string) {
  return n8nFetch('action-approve-quote', {
    method: 'POST',
    body: JSON.stringify({ quoteNumber }),
  })
}

export async function sendPaymentReminder(invoiceNumber: string) {
  return n8nFetch('action-send-reminder', {
    method: 'POST',
    body: JSON.stringify({ invoiceNumber }),
  })
}

export async function approveAndSendEmail(approvalId: string) {
  return n8nFetch('action-approve-email', {
    method: 'POST',
    body: JSON.stringify({ approvalId }),
  })
}

export async function rejectApproval(approvalId: string) {
  return n8nFetch('action-reject', {
    method: 'POST',
    body: JSON.stringify({ approvalId }),
  })
}

export async function triggerDailyReport() {
  return n8nFetch('trigger-daily-report', { method: 'POST', body: '{}' })
}

export async function triggerWeeklyReport() {
  return n8nFetch('trigger-weekly-report', { method: 'POST', body: '{}' })
}
