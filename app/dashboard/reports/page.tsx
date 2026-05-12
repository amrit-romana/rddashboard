'use client'

import { useState, useEffect, useCallback } from 'react'
import { FinancialSummary, Invoice, Expense } from '@/types'
import { formatCurrency, formatDate } from '@/lib/utils'
import { Toast, EmptyState } from '@/components/ui'
import { BarChart, Bar, LineChart, Line, XAxis, YAxis, Tooltip, ResponsiveContainer, PieChart, Pie, Cell, Legend } from 'recharts'
import { RefreshCw, Download, TrendingUp, TrendingDown } from 'lucide-react'

export default function ReportsPage() {
  const [financial, setFinancial] = useState<FinancialSummary | null>(null)
  const [invoices, setInvoices] = useState<Invoice[]>([])
  const [expenses, setExpenses] = useState<Expense[]>([])
  const [loading, setLoading] = useState(true)
  const [toast, setToast] = useState<{ msg: string; type: 'success' | 'error' } | null>(null)
  const [generating, setGenerating] = useState(false)

  const fetchData = useCallback(async () => {
    setLoading(true)
    const [finRes, invRes, expRes] = await Promise.all([
      fetch('/api/data/financial').then(r => r.json()),
      fetch('/api/data/invoices').then(r => r.json()),
      fetch('/api/data/expenses').then(r => r.json()),
    ])
    setFinancial(finRes.financial)
    setInvoices(invRes.invoices || [])
    setExpenses(expRes.expenses || [])
    setLoading(false)
  }, [])

  useEffect(() => { fetchData() }, [fetchData])

  // Build monthly chart data from invoices
  const monthlyData = (() => {
    const months: Record<string, { month: string; revenue: number; expenses: number; profit: number }> = {}
    invoices.filter(i => i.status === 'Paid' && i.paidDate).forEach(inv => {
      const parts = inv.paidDate!.split('/')
      if (parts.length !== 3) return
      const key = `${parts[2]}-${parts[1].padStart(2, '0')}`
      const label = new Date(+parts[2], +parts[1] - 1, 1).toLocaleString('en-AU', { month: 'short', year: '2-digit' })
      if (!months[key]) months[key] = { month: label, revenue: 0, expenses: 0, profit: 0 }
      months[key].revenue += inv.totalIncGST / 1.1
    })
    expenses.filter(e => e.status === 'Paid' && e.paidDate).forEach(exp => {
      const parts = exp.paidDate!.split('/')
      if (parts.length !== 3) return
      const key = `${parts[2]}-${parts[1].padStart(2, '0')}`
      const label = new Date(+parts[2], +parts[1] - 1, 1).toLocaleString('en-AU', { month: 'short', year: '2-digit' })
      if (!months[key]) months[key] = { month: label, revenue: 0, expenses: 0, profit: 0 }
      months[key].expenses += exp.totalIncGST / 1.1
    })
    return Object.keys(months).sort().slice(-6).map(k => ({
      ...months[k],
      profit: Math.round(months[k].revenue - months[k].expenses),
      revenue: Math.round(months[k].revenue),
      expenses: Math.round(months[k].expenses),
    }))
  })()

  // Expense category breakdown
  const categoryData = expenses.reduce((acc, e) => {
    const existing = acc.find(a => a.name === e.category)
    if (existing) existing.value += e.totalIncGST
    else acc.push({ name: e.category, value: e.totalIncGST })
    return acc
  }, [] as { name: string; value: number }[]).sort((a, b) => b.value - a.value)

  const PIE_COLORS = ['#C4973A', '#5B4834', '#2B0607', '#7A6248', '#9B8F87', '#4A1215']

  async function triggerReport(type: 'daily' | 'weekly') {
    setGenerating(true)
    const res = await fetch(`/api/actions/trigger-report`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ type }),
    })
    const data = await res.json()
    setGenerating(false)
    setToast({ msg: data.success ? `${type} report sent to Telegram` : 'Failed — check n8n', type: data.success ? 'success' : 'error' })
  }

  if (loading) {
    return (
      <div style={{ padding: '60px 40px', textAlign: 'center' }}>
        <div style={{ fontFamily: 'Cormorant Garamond, serif', fontSize: 20, color: 'var(--espresso)' }}>Loading financial data…</div>
      </div>
    )
  }

  return (
    <div style={{ padding: '0 0 60px' }}>
      <div className="page-header" style={{ display: 'flex', alignItems: 'flex-end', justifyContent: 'space-between' }}>
        <div>
          <h1 className="page-title">Financial Reports</h1>
          <p className="page-subtitle">{financial?.periodLabel || 'Current Period'}</p>
        </div>
        <div style={{ display: 'flex', gap: 10 }}>
          <button className="btn-ghost" onClick={fetchData} style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
            <RefreshCw size={13} /> Refresh
          </button>
          <button className="btn-ghost" onClick={() => triggerReport('daily')} disabled={generating} style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
            Daily Report → Telegram
          </button>
          <button className="btn-primary" onClick={() => triggerReport('weekly')} disabled={generating} style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
            Weekly Report → Telegram
          </button>
        </div>
      </div>

      <div style={{ padding: '0 40px' }}>
        {/* KPI Row */}
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(160px, 1fr))', gap: 12, marginBottom: 32 }}>
          {[
            { label: 'Revenue (ex GST)', value: formatCurrency(financial?.monthRevenueExGST ?? 0), color: 'var(--ink)' },
            { label: 'Expenses (ex GST)', value: formatCurrency(financial?.monthExpensesExGST ?? 0), color: 'var(--ink)' },
            { label: 'Gross Profit', value: formatCurrency(financial?.monthProfit ?? 0), color: (financial?.monthProfit ?? 0) > 0 ? '#059669' : '#dc2626' },
            { label: 'Profit Margin', value: `${financial?.profitMargin ?? 0}%`, color: 'var(--espresso)' },
            { label: 'GST Collected', value: formatCurrency(financial?.gstCollected ?? 0), color: 'var(--ink)' },
            { label: 'GST Credits', value: formatCurrency(financial?.gstCredits ?? 0), color: 'var(--ink)' },
            { label: 'Net GST Payable', value: formatCurrency(financial?.netGSTPayable ?? 0), color: '#D97706' },
          ].map(item => (
            <div key={item.label} className="kpi-card">
              <div className="kpi-label">{item.label}</div>
              <div className="kpi-value" style={{ color: item.color, fontSize: 20 }}>{item.value}</div>
            </div>
          ))}
        </div>

        {/* Revenue & Profit Chart */}
        <div style={{ display: 'grid', gridTemplateColumns: '2fr 1fr', gap: 24, marginBottom: 24 }}>
          <div className="section-card">
            <div className="section-header"><span className="section-title">Monthly Revenue & Profit (ex GST)</span></div>
            <div style={{ padding: '20px 24px 12px' }}>
              {monthlyData.length === 0 ? (
                <EmptyState message="No payment data yet" icon="📊" />
              ) : (
                <ResponsiveContainer width="100%" height={220}>
                  <BarChart data={monthlyData} barGap={4}>
                    <XAxis dataKey="month" tick={{ fontSize: 11, fill: '#6B6058' }} axisLine={false} tickLine={false} />
                    <YAxis tick={{ fontSize: 11, fill: '#6B6058' }} axisLine={false} tickLine={false}
                      tickFormatter={v => `$${(v / 1000).toFixed(0)}k`} />
                    <Tooltip
                      formatter={(value) => formatCurrency(Number(value))}
                      contentStyle={{ background: 'white', border: '1px solid rgba(91,72,52,0.12)', borderRadius: 4, fontSize: 12 }}
                    />
                    <Bar dataKey="revenue"  fill="#C4973A" radius={[3, 3, 0, 0]} name="Revenue" />
                    <Bar dataKey="expenses" fill="#EAE8E4" radius={[3, 3, 0, 0]} name="Expenses" />
                    <Bar dataKey="profit"   fill="#2B0607" radius={[3, 3, 0, 0]} name="Profit" />
                    <Legend wrapperStyle={{ fontSize: 11 }} />
                  </BarChart>
                </ResponsiveContainer>
              )}
            </div>
          </div>

          {/* Expense Breakdown Pie */}
          <div className="section-card">
            <div className="section-header"><span className="section-title">Expenses by Category</span></div>
            <div style={{ padding: '12px' }}>
              {categoryData.length === 0 ? (
                <EmptyState message="No expense data" icon="💳" />
              ) : (
                <>
                  <ResponsiveContainer width="100%" height={160}>
                    <PieChart>
                      <Pie data={categoryData} cx="50%" cy="50%" outerRadius={65} dataKey="value" stroke="none">
                        {categoryData.map((_, i) => (
                          <Cell key={i} fill={PIE_COLORS[i % PIE_COLORS.length]} />
                        ))}
                      </Pie>
                      <Tooltip formatter={(v) => formatCurrency(Number(v))} contentStyle={{ fontSize: 11, borderRadius: 4 }} />
                    </PieChart>
                  </ResponsiveContainer>
                  <div style={{ marginTop: 8 }}>
                    {categoryData.slice(0, 5).map((c, i) => (
                      <div key={c.name} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '5px 0', borderBottom: '1px solid var(--divider)', fontSize: 11 }}>
                        <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                          <div style={{ width: 8, height: 8, borderRadius: 2, background: PIE_COLORS[i % PIE_COLORS.length] }} />
                          <span style={{ color: 'var(--muted)' }}>{c.name}</span>
                        </div>
                        <span className="font-mono" style={{ fontSize: 11 }}>{formatCurrency(c.value)}</span>
                      </div>
                    ))}
                  </div>
                </>
              )}
            </div>
          </div>
        </div>

        {/* GST Summary */}
        <div className="section-card">
          <div className="section-header">
            <span className="section-title">GST Position — {financial?.periodLabel}</span>
            <span style={{ fontSize: 11, color: 'var(--muted)' }}>BAS Estimate</span>
          </div>
          <div style={{ padding: 24, display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 20 }}>
            <div style={{ background: 'var(--surface)', borderRadius: 4, padding: 16, textAlign: 'center' }}>
              <div style={{ fontSize: 10, letterSpacing: '0.15em', textTransform: 'uppercase', color: 'var(--muted)', marginBottom: 8 }}>GST Collected from Clients</div>
              <div className="font-mono" style={{ fontSize: 26, color: '#059669', fontWeight: 500 }}>{formatCurrency(financial?.gstCollected ?? 0)}</div>
              <div style={{ fontSize: 11, color: 'var(--muted)', marginTop: 4 }}>On paid invoices</div>
            </div>
            <div style={{ background: 'var(--surface)', borderRadius: 4, padding: 16, textAlign: 'center' }}>
              <div style={{ fontSize: 10, letterSpacing: '0.15em', textTransform: 'uppercase', color: 'var(--muted)', marginBottom: 8 }}>GST Credits (paid expenses)</div>
              <div className="font-mono" style={{ fontSize: 26, color: '#D97706', fontWeight: 500 }}>− {formatCurrency(financial?.gstCredits ?? 0)}</div>
              <div style={{ fontSize: 11, color: 'var(--muted)', marginTop: 4 }}>Claimable</div>
            </div>
            <div style={{ background: 'var(--gold-faint)', borderRadius: 4, padding: 16, textAlign: 'center', border: '1px solid rgba(196,151,58,0.3)' }}>
              <div style={{ fontSize: 10, letterSpacing: '0.15em', textTransform: 'uppercase', color: 'var(--muted)', marginBottom: 8 }}>Net GST Payable to ATO</div>
              <div className="font-mono" style={{ fontSize: 26, color: 'var(--espresso)', fontWeight: 600 }}>{formatCurrency(financial?.netGSTPayable ?? 0)}</div>
              <div style={{ fontSize: 11, color: 'var(--muted)', marginTop: 4 }}>Estimated BAS liability</div>
            </div>
          </div>
        </div>
      </div>

      {toast && <Toast message={toast.msg} type={toast.type} onClose={() => setToast(null)} />}
    </div>
  )
}
