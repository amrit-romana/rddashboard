'use client'

import { useState, useEffect, useCallback } from 'react'
import { Invoice } from '@/types'
import { formatCurrency, formatDate, isOverdue, daysUntil, getStatusColor } from '@/lib/utils'
import { StatusBadge, Toast, SectionCard, EmptyState, SkeletonRows, ConfirmDialog } from '@/components/ui'
import { CheckCircle, Send, RefreshCw, Search, ChevronDown, ExternalLink } from 'lucide-react'

export default function InvoicesPage() {
  const [invoices, setInvoices] = useState<Invoice[]>([])
  const [loading, setLoading] = useState(true)
  const [filter, setFilter] = useState<string>('all')
  const [search, setSearch] = useState('')
  const [toast, setToast] = useState<{ msg: string; type: 'success' | 'error' } | null>(null)
  const [confirming, setConfirming] = useState<{ invoiceNumber: string; type: 'paid' | 'remind' } | null>(null)
  const [acting, setActing] = useState(false)

  const fetchInvoices = useCallback(async () => {
    setLoading(true)
    const res = await fetch('/api/data/invoices')
    const data = await res.json()
    setInvoices(data.invoices || [])
    setLoading(false)
  }, [])

  useEffect(() => { fetchInvoices() }, [fetchInvoices])

  // Check URL param for filter
  useEffect(() => {
    const params = new URLSearchParams(window.location.search)
    const f = params.get('filter')
    if (f) setFilter(f)
  }, [])

  const filtered = invoices.filter(inv => {
    const matchFilter = filter === 'all' ? true
      : filter === 'overdue' ? isOverdue(inv.dueDate, inv.status)
      : inv.status.toLowerCase() === filter.toLowerCase()
    const matchSearch = search === '' ? true
      : inv.clientName.toLowerCase().includes(search.toLowerCase())
        || inv.invoiceNumber.toLowerCase().includes(search.toLowerCase())
    return matchFilter && matchSearch
  })

  const totalOutstanding = filtered
    .filter(i => i.status !== 'Paid' && i.status !== 'Cancelled')
    .reduce((s, i) => s + i.amountOutstanding, 0)

  async function handleMarkPaid(invoiceNumber: string) {
    setActing(true)
    const res = await fetch('/api/actions/mark-paid', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ invoiceNumber }),
    })
    const data = await res.json()
    setActing(false)
    setConfirming(null)
    if (data.success) {
      setToast({ msg: `${invoiceNumber} marked as paid`, type: 'success' })
      fetchInvoices()
    } else {
      setToast({ msg: 'Failed — check n8n connection', type: 'error' })
    }
  }

  async function handleSendReminder(invoiceNumber: string) {
    setActing(true)
    const res = await fetch('/api/actions/send-reminder', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ invoiceNumber }),
    })
    const data = await res.json()
    setActing(false)
    setConfirming(null)
    if (data.success) {
      setToast({ msg: `Reminder drafted and sent to Telegram for approval`, type: 'success' })
    } else {
      setToast({ msg: 'Failed — check n8n connection', type: 'error' })
    }
  }

  const filters = [
    { key: 'all',     label: 'All' },
    { key: 'Sent',    label: 'Sent' },
    { key: 'overdue', label: 'Overdue' },
    { key: 'Paid',    label: 'Paid' },
    { key: 'Draft',   label: 'Draft' },
  ]

  return (
    <div style={{ padding: '0 0 60px' }}>
      {/* Header */}
      <div className="page-header" style={{ display: 'flex', alignItems: 'flex-end', justifyContent: 'space-between' }}>
        <div>
          <h1 className="page-title">Invoices</h1>
          <p className="page-subtitle">
            {invoices.length} total · {formatCurrency(totalOutstanding)} outstanding
          </p>
        </div>
        <button className="btn-ghost" onClick={fetchInvoices} style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
          <RefreshCw size={13} /> Refresh
        </button>
      </div>

      <div style={{ padding: '0 40px' }}>
        {/* Summary bar */}
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: 12, marginBottom: 24 }}>
          {[
            { label: 'Total Outstanding', value: invoices.filter(i => i.status !== 'Paid' && i.status !== 'Cancelled').reduce((s, i) => s + i.amountOutstanding, 0), color: 'var(--ink)' },
            { label: 'Overdue Amount', value: invoices.filter(i => isOverdue(i.dueDate, i.status)).reduce((s, i) => s + i.amountOutstanding, 0), color: '#dc2626' },
            { label: 'Paid This Month', value: invoices.filter(i => i.status === 'Paid').reduce((s, i) => s + i.totalIncGST, 0), color: '#059669' },
            { label: 'GST Collected', value: invoices.filter(i => i.status === 'Paid').reduce((s, i) => s + i.gstAmount, 0), color: 'var(--espresso)' },
          ].map(item => (
            <div key={item.label} className="kpi-card">
              <div className="kpi-label">{item.label}</div>
              <div className="kpi-value" style={{ color: item.color, fontSize: 22 }}>{formatCurrency(item.value)}</div>
            </div>
          ))}
        </div>

        {/* Filters + Search */}
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 16 }}>
          <div style={{ display: 'flex', gap: 6 }}>
            {filters.map(f => (
              <button
                key={f.key}
                onClick={() => setFilter(f.key)}
                style={{
                  padding: '6px 14px', borderRadius: 4, fontSize: 12, fontWeight: 500,
                  border: '1px solid',
                  background: filter === f.key ? 'var(--burgundy)' : 'white',
                  color: filter === f.key ? 'var(--gold-light)' : 'var(--muted)',
                  borderColor: filter === f.key ? 'var(--burgundy)' : 'var(--divider)',
                  cursor: 'pointer',
                }}
              >
                {f.label}
                {f.key === 'overdue' && invoices.filter(i => isOverdue(i.dueDate, i.status)).length > 0 && (
                  <span style={{ marginLeft: 6, background: '#dc2626', color: 'white', borderRadius: 10, padding: '1px 6px', fontSize: 10 }}>
                    {invoices.filter(i => isOverdue(i.dueDate, i.status)).length}
                  </span>
                )}
              </button>
            ))}
          </div>
          <div style={{ position: 'relative' }}>
            <Search size={13} style={{ position: 'absolute', left: 10, top: '50%', transform: 'translateY(-50%)', color: 'var(--muted)' }} />
            <input
              value={search}
              onChange={e => setSearch(e.target.value)}
              placeholder="Search client or invoice…"
              style={{
                paddingLeft: 30, paddingRight: 12, paddingTop: 7, paddingBottom: 7,
                border: '1px solid var(--divider)', borderRadius: 4, fontSize: 13,
                fontFamily: 'Jost, sans-serif', width: 220, background: 'white',
                color: 'var(--ink)',
              }}
            />
          </div>
        </div>

        {/* Table */}
        <div className="section-card">
          <table className="data-table">
            <thead>
              <tr>
                <th>Invoice #</th>
                <th>Client</th>
                <th>Description</th>
                <th>Total</th>
                <th>Outstanding</th>
                <th>Due Date</th>
                <th>Status</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              {loading ? (
                <SkeletonRows rows={6} cols={8} />
              ) : filtered.length === 0 ? (
                <tr>
                  <td colSpan={8}>
                    <EmptyState message="No invoices match your filter" icon="🧾" />
                  </td>
                </tr>
              ) : (
                filtered.map(inv => {
                  const overdue = isOverdue(inv.dueDate, inv.status)
                  const daysNum = daysUntil(inv.dueDate)
                  return (
                    <tr key={inv.id} className={overdue ? 'row-overdue' : ''}>
                      <td>
                        <span className="font-mono" style={{ fontSize: 12, color: 'var(--espresso)', fontWeight: 500 }}>
                          {inv.invoiceNumber}
                        </span>
                        <div style={{ fontSize: 10, color: 'var(--muted)', marginTop: 2, textTransform: 'uppercase', letterSpacing: '0.05em' }}>
                          {inv.invoiceType}
                        </div>
                      </td>
                      <td>
                        <div style={{ fontSize: 13, fontWeight: 500 }}>{inv.clientName}</div>
                        <div style={{ fontSize: 11, color: 'var(--muted)' }}>{inv.clientEmail}</div>
                      </td>
                      <td style={{ maxWidth: 200 }}>
                        <div style={{ fontSize: 12, color: 'var(--muted)', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                          {inv.projectDescription}
                        </div>
                      </td>
                      <td>
                        <span className="font-mono" style={{ fontSize: 13, fontWeight: 500 }}>{formatCurrency(inv.totalIncGST)}</span>
                        <div style={{ fontSize: 10, color: 'var(--muted)' }}>GST: {formatCurrency(inv.gstAmount)}</div>
                      </td>
                      <td>
                        <span className="font-mono" style={{ fontSize: 13, color: inv.amountOutstanding > 0 ? (overdue ? '#dc2626' : 'var(--ink)') : '#059669', fontWeight: inv.amountOutstanding > 0 ? 600 : 400 }}>
                          {formatCurrency(inv.amountOutstanding)}
                        </span>
                      </td>
                      <td>
                        <div style={{ fontSize: 12 }}>{formatDate(inv.dueDate)}</div>
                        {overdue && (
                          <div style={{ fontSize: 10, color: '#dc2626', fontWeight: 600 }}>{Math.abs(daysNum)}d overdue</div>
                        )}
                        {!overdue && daysNum <= 3 && daysNum >= 0 && (
                          <div style={{ fontSize: 10, color: '#D97706', fontWeight: 600 }}>Due soon</div>
                        )}
                      </td>
                      <td>
                        <StatusBadge status={overdue ? 'Overdue' : inv.status} />
                      </td>
                      <td>
                        <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
                          {inv.status !== 'Paid' && inv.status !== 'Cancelled' && (
                            <button
                              className="btn-gold"
                              style={{ padding: '5px 10px', fontSize: 11 }}
                              onClick={() => setConfirming({ invoiceNumber: inv.invoiceNumber, type: 'paid' })}
                            >
                              <CheckCircle size={11} style={{ marginRight: 4, display: 'inline' }} />
                              Mark Paid
                            </button>
                          )}
                          {(inv.status === 'Sent' || overdue) && (
                            <button
                              className="btn-ghost"
                              style={{ padding: '5px 10px', fontSize: 11 }}
                              onClick={() => setConfirming({ invoiceNumber: inv.invoiceNumber, type: 'remind' })}
                            >
                              <Send size={11} style={{ marginRight: 4, display: 'inline' }} />
                              Remind
                            </button>
                          )}
                          {inv.driveUrl && (
                            <a href={inv.driveUrl} target="_blank" rel="noopener" style={{ display: 'flex', alignItems: 'center', gap: 3, fontSize: 11, color: 'var(--muted)', textDecoration: 'none' }}>
                              <ExternalLink size={11} /> PDF
                            </a>
                          )}
                        </div>
                      </td>
                    </tr>
                  )
                })
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Confirm dialogs */}
      {confirming && (
        <ConfirmDialog
          message={
            confirming.type === 'paid'
              ? `Mark ${confirming.invoiceNumber} as fully paid?`
              : `Draft a payment reminder for ${confirming.invoiceNumber} and send to Telegram for approval?`
          }
          onConfirm={() =>
            confirming.type === 'paid'
              ? handleMarkPaid(confirming.invoiceNumber)
              : handleSendReminder(confirming.invoiceNumber)
          }
          onCancel={() => setConfirming(null)}
          loading={acting}
        />
      )}

      {toast && <Toast message={toast.msg} type={toast.type} onClose={() => setToast(null)} />}
    </div>
  )
}
