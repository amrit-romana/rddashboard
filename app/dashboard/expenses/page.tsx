'use client'

import { useState, useEffect, useCallback } from 'react'
import { Expense } from '@/types'
import { formatCurrency, formatDate, isOverdue } from '@/lib/utils'
import { StatusBadge, EmptyState, SkeletonRows, Toast } from '@/components/ui'
import { RefreshCw, Search } from 'lucide-react'

export default function ExpensesPage() {
  const [expenses, setExpenses] = useState<Expense[]>([])
  const [loading, setLoading] = useState(true)
  const [filter, setFilter] = useState('all')
  const [search, setSearch] = useState('')
  const [toast, setToast] = useState<{ msg: string; type: 'success' | 'error' } | null>(null)

  const fetchExpenses = useCallback(async () => {
    setLoading(true)
    const res = await fetch('/api/data/expenses')
    const data = await res.json()
    setExpenses(data.expenses || [])
    setLoading(false)
  }, [])

  useEffect(() => { fetchExpenses() }, [fetchExpenses])

  const filtered = expenses.filter(e => {
    const matchFilter = filter === 'all' ? true : e.status === filter || e.category === filter
    const matchSearch = search === '' ? true
      : e.supplierName.toLowerCase().includes(search.toLowerCase())
        || e.invoiceNumber?.toLowerCase().includes(search.toLowerCase())
    return matchFilter && matchSearch
  })

  const totalPending = expenses.filter(e => e.status === 'Pending').reduce((s, e) => s + e.totalIncGST, 0)
  const totalPaid = expenses.filter(e => e.status === 'Paid').reduce((s, e) => s + e.totalIncGST, 0)
  const totalGSTCredits = expenses.filter(e => e.status === 'Paid').reduce((s, e) => s + e.gstAmount, 0)

  const categories = [...new Set(expenses.map(e => e.category))]

  return (
    <div style={{ padding: '0 0 60px' }}>
      <div className="page-header" style={{ display: 'flex', alignItems: 'flex-end', justifyContent: 'space-between' }}>
        <div>
          <h1 className="page-title">Expenses</h1>
          <p className="page-subtitle">{formatCurrency(totalPending)} pending payment · {formatCurrency(totalGSTCredits)} GST credits</p>
        </div>
        <button className="btn-ghost" onClick={fetchExpenses} style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
          <RefreshCw size={13} /> Refresh
        </button>
      </div>

      <div style={{ padding: '0 40px' }}>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: 12, marginBottom: 24 }}>
          {[
            { label: 'Pending Payment', value: totalPending, color: '#D97706' },
            { label: 'Paid This Month', value: totalPaid, color: '#059669' },
            { label: 'GST Credits', value: totalGSTCredits, color: 'var(--espresso)' },
            { label: 'Total Expenses', value: expenses.reduce((s, e) => s + e.totalIncGST, 0), color: 'var(--ink)' },
          ].map(item => (
            <div key={item.label} className="kpi-card">
              <div className="kpi-label">{item.label}</div>
              <div className="kpi-value" style={{ color: item.color, fontSize: 22 }}>{formatCurrency(item.value)}</div>
            </div>
          ))}
        </div>

        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 16 }}>
          <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
            {['all', 'Pending', 'Paid', 'Overdue'].map(f => (
              <button key={f} onClick={() => setFilter(f)}
                style={{ padding: '6px 14px', borderRadius: 4, fontSize: 12, fontWeight: 500, border: '1px solid', background: filter === f ? 'var(--burgundy)' : 'white', color: filter === f ? 'var(--gold-light)' : 'var(--muted)', borderColor: filter === f ? 'var(--burgundy)' : 'var(--divider)', cursor: 'pointer' }}>
                {f === 'all' ? 'All' : f}
              </button>
            ))}
          </div>
          <div style={{ position: 'relative' }}>
            <Search size={13} style={{ position: 'absolute', left: 10, top: '50%', transform: 'translateY(-50%)', color: 'var(--muted)' }} />
            <input value={search} onChange={e => setSearch(e.target.value)} placeholder="Search supplier…"
              style={{ paddingLeft: 30, paddingRight: 12, paddingTop: 7, paddingBottom: 7, border: '1px solid var(--divider)', borderRadius: 4, fontSize: 13, fontFamily: 'Jost, sans-serif', width: 200, background: 'white', color: 'var(--ink)' }} />
          </div>
        </div>

        <div className="section-card">
          <table className="data-table">
            <thead>
              <tr><th>Date</th><th>Supplier</th><th>Invoice #</th><th>Category</th><th>Ex GST</th><th>GST</th><th>Total</th><th>Due</th><th>Status</th><th>Source</th></tr>
            </thead>
            <tbody>
              {loading ? <SkeletonRows rows={6} cols={10} /> :
               filtered.length === 0 ? (
                <tr><td colSpan={10}><EmptyState message="No expenses found" icon="💳" /></td></tr>
               ) : filtered.map(exp => {
                const overdue = exp.dueDate ? isOverdue(exp.dueDate, exp.status) : false
                return (
                  <tr key={exp.id} className={overdue ? 'row-overdue' : ''}>
                    <td style={{ fontSize: 12 }}>{formatDate(exp.date)}</td>
                    <td>
                      <div style={{ fontSize: 13, fontWeight: 500 }}>{exp.supplierName}</div>
                    </td>
                    <td><span className="font-mono" style={{ fontSize: 11, color: 'var(--muted)' }}>{exp.invoiceNumber || '—'}</span></td>
                    <td><span style={{ fontSize: 11, background: 'var(--surface)', padding: '2px 8px', borderRadius: 3, color: 'var(--espresso)' }}>{exp.category}</span></td>
                    <td><span className="font-mono" style={{ fontSize: 12 }}>{formatCurrency(exp.subtotalExGST)}</span></td>
                    <td><span className="font-mono" style={{ fontSize: 12, color: 'var(--muted)' }}>{formatCurrency(exp.gstAmount)}</span></td>
                    <td><span className="font-mono" style={{ fontSize: 13, fontWeight: 500 }}>{formatCurrency(exp.totalIncGST)}</span></td>
                    <td><span style={{ fontSize: 12, color: overdue ? '#dc2626' : 'var(--muted)' }}>{exp.dueDate ? formatDate(exp.dueDate) : '—'}</span></td>
                    <td><StatusBadge status={overdue ? 'Overdue' : exp.status} /></td>
                    <td><span style={{ fontSize: 10, color: 'var(--muted)' }}>{exp.source}</span></td>
                  </tr>
                )
               })}
            </tbody>
          </table>
        </div>
      </div>
      {toast && <Toast message={toast.msg} type={toast.type} onClose={() => setToast(null)} />}
    </div>
  )
}
