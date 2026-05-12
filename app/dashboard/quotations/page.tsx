'use client'

import { useState, useEffect, useCallback } from 'react'
import { Quotation } from '@/types'
import { formatCurrency, formatDate, daysUntil } from '@/lib/utils'
import { StatusBadge, Toast, SectionCard, EmptyState, SkeletonRows, ConfirmDialog } from '@/components/ui'
import { CheckCircle, Send, RefreshCw, Search, ExternalLink, Clock } from 'lucide-react'

export default function QuotationsPage() {
  const [quotes, setQuotes] = useState<Quotation[]>([])
  const [loading, setLoading] = useState(true)
  const [filter, setFilter] = useState('all')
  const [search, setSearch] = useState('')
  const [toast, setToast] = useState<{ msg: string; type: 'success' | 'error' } | null>(null)
  const [confirming, setConfirming] = useState<{ quoteNumber: string; type: 'approve' | 'followup' } | null>(null)
  const [acting, setActing] = useState(false)

  const fetchQuotes = useCallback(async () => {
    setLoading(true)
    const res = await fetch('/api/data/quotations')
    const data = await res.json()
    setQuotes(data.quotations || [])
    setLoading(false)
  }, [])

  useEffect(() => { fetchQuotes() }, [fetchQuotes])

  const filtered = quotes.filter(q => {
    const matchFilter = filter === 'all' ? true : q.status.toLowerCase() === filter.toLowerCase()
    const matchSearch = search === '' ? true
      : q.clientName.toLowerCase().includes(search.toLowerCase())
        || q.quoteNumber.toLowerCase().includes(search.toLowerCase())
    return matchFilter && matchSearch
  })

  const pipelineValue = quotes.filter(q => q.status === 'Sent').reduce((s, q) => s + q.totalIncGST, 0)
  const wonValue = quotes.filter(q => q.status === 'Approved' || q.status === 'Converted').reduce((s, q) => s + q.totalIncGST, 0)
  const sentCount = quotes.filter(q => q.status === 'Sent').length

  async function handleApprove(quoteNumber: string) {
    setActing(true)
    const res = await fetch('/api/actions/approve-quote', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ quoteNumber }),
    })
    const data = await res.json()
    setActing(false)
    setConfirming(null)
    if (data.success) {
      setToast({ msg: `${quoteNumber} approved — email queued for sending`, type: 'success' })
      fetchQuotes()
    } else {
      setToast({ msg: 'Failed — check n8n connection', type: 'error' })
    }
  }

  async function handleFollowup(quoteNumber: string) {
    setActing(true)
    const res = await fetch('/api/actions/send-reminder', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ invoiceNumber: quoteNumber, type: 'quote_followup' }),
    })
    const data = await res.json()
    setActing(false)
    setConfirming(null)
    setToast({ msg: data.success ? 'Follow-up drafted and sent to Telegram' : 'Failed', type: data.success ? 'success' : 'error' })
  }

  const stageColors: Record<string, string> = {
    'Draft':     '#94a3b8',
    'Sent':      '#D97706',
    'Approved':  '#059669',
    'Rejected':  '#dc2626',
    'Expired':   '#6b7280',
    'Converted': '#7c3aed',
  }

  return (
    <div style={{ padding: '0 0 60px' }}>
      <div className="page-header" style={{ display: 'flex', alignItems: 'flex-end', justifyContent: 'space-between' }}>
        <div>
          <h1 className="page-title">Quotations</h1>
          <p className="page-subtitle">{sentCount} awaiting response · {formatCurrency(pipelineValue)} pipeline</p>
        </div>
        <button className="btn-ghost" onClick={fetchQuotes} style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
          <RefreshCw size={13} /> Refresh
        </button>
      </div>

      <div style={{ padding: '0 40px' }}>
        {/* Pipeline stats */}
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: 12, marginBottom: 24 }}>
          {[
            { label: 'Pipeline Value', value: pipelineValue, sub: `${sentCount} pending` },
            { label: 'Won This Month', value: wonValue, sub: `${quotes.filter(q => q.status === 'Approved').length} approved` },
            { label: 'Avg Quote Value', value: quotes.length ? quotes.reduce((s, q) => s + q.totalIncGST, 0) / quotes.length : 0, sub: 'all time' },
            { label: 'Conversion Rate', value: 0, sub: `${quotes.filter(q => q.status === 'Approved').length} / ${quotes.filter(q => q.status !== 'Draft').length} sent` },
          ].map((item, i) => (
            <div key={i} className="kpi-card">
              <div className="kpi-label">{item.label}</div>
              <div className="kpi-value" style={{ fontSize: 22 }}>
                {i === 3
                  ? `${quotes.filter(q => q.status !== 'Draft').length > 0
                      ? Math.round((quotes.filter(q => q.status === 'Approved').length / quotes.filter(q => q.status !== 'Draft').length) * 100)
                      : 0}%`
                  : formatCurrency(item.value)}
              </div>
              <div className="kpi-sub">{item.sub}</div>
            </div>
          ))}
        </div>

        {/* Pipeline stage view */}
        <div style={{ display: 'flex', gap: 12, marginBottom: 24, overflowX: 'auto', paddingBottom: 4 }}>
          {['Draft', 'Sent', 'Approved', 'Rejected', 'Expired'].map(stage => {
            const stageQuotes = quotes.filter(q => q.status === stage)
            return (
              <div key={stage} style={{ flex: '0 0 200px', background: 'white', border: '1px solid var(--divider)', borderRadius: 6, overflow: 'hidden' }}>
                <div style={{ background: stageColors[stage] + '20', borderBottom: '2px solid ' + stageColors[stage], padding: '10px 14px', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                  <span style={{ fontSize: 11, fontWeight: 600, letterSpacing: '0.1em', textTransform: 'uppercase', color: stageColors[stage] }}>{stage}</span>
                  <span style={{ fontSize: 11, color: stageColors[stage], fontWeight: 700 }}>{stageQuotes.length}</span>
                </div>
                <div style={{ padding: 10 }}>
                  {stageQuotes.length === 0 ? (
                    <div style={{ fontSize: 11, color: 'var(--muted)', textAlign: 'center', padding: '8px 0' }}>—</div>
                  ) : stageQuotes.slice(0, 3).map(q => (
                    <div key={q.id} style={{ padding: '6px 0', borderBottom: '1px solid var(--divider)', fontSize: 11 }}>
                      <div style={{ fontWeight: 500, color: 'var(--espresso)' }}>{q.clientName}</div>
                      <div style={{ color: 'var(--muted)', fontFamily: 'JetBrains Mono, monospace', fontSize: 10 }}>{formatCurrency(q.totalIncGST)}</div>
                    </div>
                  ))}
                  {stageQuotes.length > 3 && (
                    <div style={{ fontSize: 10, color: 'var(--muted)', textAlign: 'center', paddingTop: 6 }}>+{stageQuotes.length - 3} more</div>
                  )}
                </div>
              </div>
            )
          })}
        </div>

        {/* Filters + Search */}
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 16 }}>
          <div style={{ display: 'flex', gap: 6 }}>
            {['all', 'Sent', 'Draft', 'Approved', 'Rejected', 'Expired'].map(f => (
              <button
                key={f}
                onClick={() => setFilter(f)}
                style={{
                  padding: '6px 14px', borderRadius: 4, fontSize: 12, fontWeight: 500,
                  border: '1px solid',
                  background: filter === f ? 'var(--burgundy)' : 'white',
                  color: filter === f ? 'var(--gold-light)' : 'var(--muted)',
                  borderColor: filter === f ? 'var(--burgundy)' : 'var(--divider)',
                  cursor: 'pointer',
                }}
              >
                {f === 'all' ? 'All' : f}
              </button>
            ))}
          </div>
          <div style={{ position: 'relative' }}>
            <Search size={13} style={{ position: 'absolute', left: 10, top: '50%', transform: 'translateY(-50%)', color: 'var(--muted)' }} />
            <input value={search} onChange={e => setSearch(e.target.value)} placeholder="Search client or quote…"
              style={{ paddingLeft: 30, paddingRight: 12, paddingTop: 7, paddingBottom: 7, border: '1px solid var(--divider)', borderRadius: 4, fontSize: 13, fontFamily: 'Jost, sans-serif', width: 220, background: 'white', color: 'var(--ink)' }} />
          </div>
        </div>

        {/* Table */}
        <div className="section-card">
          <table className="data-table">
            <thead>
              <tr>
                <th>Quote #</th><th>Client</th><th>Project</th><th>Finish</th>
                <th>Value</th><th>Sent</th><th>Valid Until</th><th>Status</th><th>Actions</th>
              </tr>
            </thead>
            <tbody>
              {loading ? <SkeletonRows rows={6} cols={9} /> :
               filtered.length === 0 ? (
                <tr><td colSpan={9}><EmptyState message="No quotations match your filter" icon="📋" /></td></tr>
               ) : filtered.map(q => {
                const daysSent = q.sentDate ? Math.abs(daysUntil(q.sentDate)) : null
                const validDays = daysUntil(q.validUntil)
                const expiringSoon = validDays >= 0 && validDays <= 5
                return (
                  <tr key={q.id}>
                    <td><span className="font-mono" style={{ fontSize: 12, color: 'var(--espresso)', fontWeight: 500 }}>{q.quoteNumber}</span></td>
                    <td>
                      <div style={{ fontSize: 13, fontWeight: 500 }}>{q.clientName}</div>
                      <div style={{ fontSize: 11, color: 'var(--muted)' }}>{q.location}</div>
                    </td>
                    <td style={{ maxWidth: 180 }}>
                      <div style={{ fontSize: 12, color: 'var(--muted)', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{q.projectDescription}</div>
                      <div style={{ fontSize: 10, color: 'var(--muted)' }}>{q.areaSqm > 0 ? `${q.areaSqm}sqm` : ''}</div>
                    </td>
                    <td><span style={{ fontSize: 11, color: 'var(--muted)' }}>{q.finishType}</span></td>
                    <td>
                      <span className="font-mono" style={{ fontSize: 13, fontWeight: 500 }}>{formatCurrency(q.totalIncGST)}</span>
                      <div style={{ fontSize: 10, color: 'var(--muted)' }}>GST: {formatCurrency(q.gstAmount)}</div>
                    </td>
                    <td>
                      {daysSent !== null ? (
                        <div style={{ display: 'flex', alignItems: 'center', gap: 4 }}>
                          <Clock size={11} style={{ color: daysSent >= 7 ? '#D97706' : 'var(--muted)' }} />
                          <span style={{ fontSize: 12, color: daysSent >= 7 ? '#D97706' : 'var(--muted)' }}>{daysSent}d ago</span>
                        </div>
                      ) : <span style={{ color: 'var(--muted)', fontSize: 12 }}>—</span>}
                      {q.followupCount > 0 && <div style={{ fontSize: 10, color: 'var(--muted)' }}>{q.followupCount} follow-up{q.followupCount !== 1 ? 's' : ''}</div>}
                    </td>
                    <td>
                      <div style={{ fontSize: 12, color: expiringSoon ? '#D97706' : 'var(--ink)' }}>{formatDate(q.validUntil)}</div>
                      {expiringSoon && <div style={{ fontSize: 10, color: '#D97706', fontWeight: 600 }}>Expires in {validDays}d</div>}
                    </td>
                    <td><StatusBadge status={q.status} /></td>
                    <td>
                      <div style={{ display: 'flex', gap: 6 }}>
                        {q.status === 'Draft' && (
                          <button className="btn-gold" style={{ padding: '5px 10px', fontSize: 11 }}
                            onClick={() => setConfirming({ quoteNumber: q.quoteNumber, type: 'approve' })}>
                            <CheckCircle size={11} style={{ marginRight: 4, display: 'inline' }} /> Approve
                          </button>
                        )}
                        {q.status === 'Sent' && (
                          <button className="btn-ghost" style={{ padding: '5px 10px', fontSize: 11 }}
                            onClick={() => setConfirming({ quoteNumber: q.quoteNumber, type: 'followup' })}>
                            <Send size={11} style={{ marginRight: 4, display: 'inline' }} /> Follow-up
                          </button>
                        )}
                        {q.driveUrl && (
                          <a href={q.driveUrl} target="_blank" rel="noopener" style={{ display: 'flex', alignItems: 'center', gap: 3, fontSize: 11, color: 'var(--muted)', textDecoration: 'none' }}>
                            <ExternalLink size={11} /> PDF
                          </a>
                        )}
                      </div>
                    </td>
                  </tr>
                )
               })}
            </tbody>
          </table>
        </div>
      </div>

      {confirming && (
        <ConfirmDialog
          message={confirming.type === 'approve'
            ? `Approve ${confirming.quoteNumber} and trigger email send workflow?`
            : `Draft a follow-up email for ${confirming.quoteNumber} and send to Telegram for approval?`}
          onConfirm={() => confirming.type === 'approve' ? handleApprove(confirming.quoteNumber) : handleFollowup(confirming.quoteNumber)}
          onCancel={() => setConfirming(null)}
          loading={acting}
        />
      )}

      {toast && <Toast message={toast.msg} type={toast.type} onClose={() => setToast(null)} />}
    </div>
  )
}
