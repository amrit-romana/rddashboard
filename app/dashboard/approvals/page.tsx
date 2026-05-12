'use client'

import { useState, useEffect, useCallback } from 'react'
import { PendingApproval } from '@/types'
import { formatCurrency, formatDate } from '@/lib/utils'
import { Toast, EmptyState } from '@/components/ui'
import { CheckCircle, XCircle, RefreshCw, FileText, Receipt, Mail, Bell } from 'lucide-react'

const typeConfig = {
  quote:    { icon: FileText, color: '#C4973A', label: 'Quotation' },
  invoice:  { icon: Receipt,  color: '#2B0607', label: 'Invoice' },
  email:    { icon: Mail,     color: '#1A4A7A', label: 'Email Draft' },
  reminder: { icon: Bell,     color: '#D97706', label: 'Reminder' },
}

export default function ApprovalsPage() {
  const [approvals, setApprovals] = useState<PendingApproval[]>([])
  const [loading, setLoading] = useState(true)
  const [acting, setActing] = useState<string | null>(null)
  const [toast, setToast] = useState<{ msg: string; type: 'success' | 'error' } | null>(null)
  const [expanded, setExpanded] = useState<string | null>(null)

  const fetchApprovals = useCallback(async () => {
    setLoading(true)
    const res = await fetch('/api/data/approvals')
    const data = await res.json()
    setApprovals(data.approvals || [])
    setLoading(false)
  }, [])

  useEffect(() => { fetchApprovals() }, [fetchApprovals])

  async function handleAction(id: string, action: 'approve' | 'reject') {
    setActing(id)
    const endpoint = action === 'approve' ? '/api/actions/approve-email' : '/api/actions/reject'
    const res = await fetch(endpoint, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ approvalId: id }),
    })
    const data = await res.json()
    setActing(null)
    if (data.success) {
      setToast({ msg: action === 'approve' ? 'Approved and sent' : 'Rejected and discarded', type: 'success' })
      setApprovals(prev => prev.filter(a => a.id !== id))
    } else {
      setToast({ msg: 'Action failed — check n8n connection', type: 'error' })
    }
  }

  if (loading) {
    return (
      <div style={{ padding: '60px 40px', textAlign: 'center' }}>
        <div style={{ fontFamily: 'Cormorant Garamond, serif', fontSize: 20, color: 'var(--espresso)' }}>Loading approvals…</div>
      </div>
    )
  }

  return (
    <div style={{ padding: '0 0 60px' }}>
      <div className="page-header" style={{ display: 'flex', alignItems: 'flex-end', justifyContent: 'space-between' }}>
        <div>
          <h1 className="page-title">Pending Approvals</h1>
          <p className="page-subtitle">
            {approvals.length === 0 ? 'Nothing to approve — all clear' : `${approvals.length} item${approvals.length !== 1 ? 's' : ''} awaiting your decision`}
          </p>
        </div>
        <button className="btn-ghost" onClick={fetchApprovals} style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
          <RefreshCw size={13} /> Refresh
        </button>
      </div>

      <div style={{ padding: '0 40px' }}>
        {approvals.length === 0 ? (
          <div style={{ background: 'white', border: '1px solid var(--divider)', borderRadius: 6, padding: '60px 24px', textAlign: 'center' }}>
            <div style={{ fontSize: 40, marginBottom: 16 }}>✓</div>
            <div style={{ fontFamily: 'Cormorant Garamond, serif', fontSize: 24, color: 'var(--espresso)', marginBottom: 8 }}>All Clear</div>
            <div style={{ fontSize: 13, color: 'var(--muted)' }}>No pending approvals. The AI will notify you here and on Telegram when action is needed.</div>
          </div>
        ) : (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
            {approvals.map(approval => {
              const config = typeConfig[approval.type]
              const Icon = config.icon
              const isExpanded = expanded === approval.id
              const isActing = acting === approval.id

              return (
                <div key={approval.id} style={{ background: 'white', border: '1px solid var(--divider)', borderRadius: 6, overflow: 'hidden' }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 16, padding: '16px 24px' }}>
                    {/* Type icon */}
                    <div style={{ width: 40, height: 40, borderRadius: 6, background: config.color + '15', display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
                      <Icon size={18} style={{ color: config.color }} />
                    </div>

                    {/* Content */}
                    <div style={{ flex: 1, minWidth: 0 }}>
                      <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 2 }}>
                        <span style={{ fontSize: 10, fontWeight: 600, letterSpacing: '0.15em', textTransform: 'uppercase', color: config.color }}>
                          {config.label}
                        </span>
                        <span className="font-mono" style={{ fontSize: 11, color: 'var(--muted)' }}>{approval.reference}</span>
                      </div>
                      <div style={{ fontSize: 14, fontWeight: 500, color: 'var(--ink)', marginBottom: 2 }}>{approval.title}</div>
                      <div style={{ fontSize: 12, color: 'var(--muted)' }}>
                        {approval.clientName}
                        {approval.amount ? ` · ${formatCurrency(approval.amount)}` : ''}
                        {' · '}
                        {approval.description}
                      </div>
                    </div>

                    {/* Actions */}
                    <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexShrink: 0 }}>
                      {approval.draftContent && (
                        <button
                          onClick={() => setExpanded(isExpanded ? null : approval.id)}
                          style={{ background: 'none', border: '1px solid var(--divider)', padding: '6px 12px', borderRadius: 4, fontSize: 11, color: 'var(--muted)', cursor: 'pointer' }}
                        >
                          {isExpanded ? 'Hide' : 'Preview'}
                        </button>
                      )}
                      <button
                        className="btn-ghost"
                        style={{ display: 'flex', alignItems: 'center', gap: 5, padding: '7px 14px', color: '#dc2626', borderColor: '#fecaca' }}
                        onClick={() => handleAction(approval.id, 'reject')}
                        disabled={!!isActing}
                      >
                        <XCircle size={13} />
                        {isActing ? '…' : 'Reject'}
                      </button>
                      <button
                        className="btn-gold"
                        style={{ display: 'flex', alignItems: 'center', gap: 5 }}
                        onClick={() => handleAction(approval.id, 'approve')}
                        disabled={!!isActing}
                      >
                        <CheckCircle size={13} />
                        {isActing ? 'Sending…' : 'Approve & Send'}
                      </button>
                    </div>
                  </div>

                  {/* Draft content preview */}
                  {isExpanded && approval.draftContent && (
                    <div style={{ borderTop: '1px solid var(--divider)', padding: '16px 24px 20px', background: 'var(--surface)' }}>
                      <div style={{ fontSize: 10, letterSpacing: '0.15em', textTransform: 'uppercase', color: 'var(--muted)', marginBottom: 10 }}>Draft Content</div>
                      <div style={{ background: 'white', border: '1px solid var(--divider)', borderRadius: 4, padding: '16px 20px', fontSize: 13, color: 'var(--ink)', lineHeight: 1.8, whiteSpace: 'pre-wrap', fontFamily: 'Georgia, serif' }}>
                        {approval.draftContent}
                      </div>
                    </div>
                  )}
                </div>
              )
            })}
          </div>
        )}
      </div>

      {toast && <Toast message={toast.msg} type={toast.type} onClose={() => setToast(null)} />}
    </div>
  )
}
