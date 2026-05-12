'use client'

import { useState } from 'react'
import { PendingApproval } from '@/types'
import { formatCurrency } from '@/lib/utils'
import { CheckCircle, XCircle, FileText, Receipt, Mail, Bell } from 'lucide-react'

const typeConfig = {
  quote:    { icon: FileText, color: '#C4973A' },
  invoice:  { icon: Receipt,  color: '#2B0607' },
  email:    { icon: Mail,     color: '#1A4A7A' },
  reminder: { icon: Bell,     color: '#D97706' },
}

export function ApprovalCard({ approval, compact = false }: { approval: PendingApproval; compact?: boolean }) {
  const [acting, setActing] = useState(false)
  const [done, setDone] = useState(false)
  const config = typeConfig[approval.type]
  const Icon = config.icon

  async function act(action: 'approve' | 'reject') {
    setActing(true)
    const endpoint = action === 'approve' ? '/api/actions/approve-email' : '/api/actions/reject'
    await fetch(endpoint, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ approvalId: approval.id }),
    })
    setActing(false)
    setDone(true)
  }

  if (done) {
    return (
      <div style={{ background: '#f0fdf4', border: '1px solid #bbf7d0', borderRadius: 6, padding: 16, display: 'flex', alignItems: 'center', gap: 10 }}>
        <CheckCircle size={16} style={{ color: '#059669' }} />
        <span style={{ fontSize: 12, color: '#065f46' }}>Done — {approval.title}</span>
      </div>
    )
  }

  return (
    <div style={{ background: 'white', border: '1px solid var(--divider)', borderRadius: 6, padding: 16 }}>
      <div style={{ display: 'flex', alignItems: 'flex-start', gap: 10, marginBottom: 12 }}>
        <div style={{ width: 32, height: 32, borderRadius: 4, background: config.color + '15', display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
          <Icon size={14} style={{ color: config.color }} />
        </div>
        <div>
          <div style={{ fontSize: 12, fontWeight: 500, color: 'var(--ink)', marginBottom: 2 }}>{approval.title}</div>
          <div style={{ fontSize: 11, color: 'var(--muted)' }}>
            {approval.clientName}
            {approval.amount ? ` · ${formatCurrency(approval.amount)}` : ''}
          </div>
        </div>
      </div>
      <div style={{ display: 'flex', gap: 6 }}>
        <button
          onClick={() => act('reject')}
          disabled={acting}
          style={{ flex: 1, background: 'none', border: '1px solid #fecaca', borderRadius: 3, padding: '6px 0', fontSize: 11, color: '#dc2626', cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 4 }}
        >
          <XCircle size={11} /> Reject
        </button>
        <button
          onClick={() => act('approve')}
          disabled={acting}
          style={{ flex: 2, background: 'var(--burgundy)', border: 'none', borderRadius: 3, padding: '6px 0', fontSize: 11, color: 'var(--gold-light)', cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 4 }}
        >
          <CheckCircle size={11} /> {acting ? '…' : 'Approve & Send'}
        </button>
      </div>
    </div>
  )
}
