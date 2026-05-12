import { Suspense } from 'react'
import {
  getFinancialSummary, getInvoices, getQuotations,
  getPendingApprovals, getExpenses
} from '@/lib/n8n-client'
import { formatCurrency, formatDate, isOverdue, daysUntil } from '@/lib/utils'
import { KPICard, StatusBadge, SectionCard, EmptyState } from '@/components/ui'
import { RefreshButton } from '@/components/dashboard/RefreshButton'
import { ApprovalCard } from '@/components/dashboard/ApprovalCard'
import Link from 'next/link'
import { ArrowRight, AlertTriangle, Clock } from 'lucide-react'

export const dynamic = 'force-dynamic'
export const revalidate = 0

export default async function DashboardPage() {
  const [financial, invoices, quotations, approvals, expenses] = await Promise.all([
    getFinancialSummary(),
    getInvoices(),
    getQuotations(),
    getPendingApprovals(),
    getExpenses(),
  ])

  const overdueInvoices = invoices.filter(inv =>
    isOverdue(inv.dueDate, inv.status)
  )
  const recentInvoices = invoices.slice(0, 5)
  const pendingQuotes = quotations.filter(q => q.status === 'Sent').slice(0, 5)
  const pendingExpenses = expenses.filter(e => e.status === 'Pending').slice(0, 4)
  const now = new Date().toLocaleString('en-AU', {
    timeZone: 'Australia/Melbourne',
    weekday: 'long', day: 'numeric', month: 'long',
    hour: '2-digit', minute: '2-digit'
  })

  return (
    <div style={{ padding: '0 0 60px' }}>
      {/* Header */}
      <div className="page-header" style={{ display: 'flex', alignItems: 'flex-end', justifyContent: 'space-between' }}>
        <div>
          <div style={{ fontSize: 11, color: 'var(--muted)', letterSpacing: '0.1em', textTransform: 'uppercase', marginBottom: 6 }}>
            {now}
          </div>
          <h1 className="page-title">Command Centre</h1>
          <p className="page-subtitle">Renaissance Decor · Melbourne</p>
        </div>
        <RefreshButton />
      </div>

      {/* Approvals Alert Banner */}
      {approvals.length > 0 && (
        <div style={{ margin: '0 40px 24px', background: '#FEF3C7', border: '1px solid #F59E0B', borderRadius: 6, padding: '14px 20px', display: 'flex', alignItems: 'center', gap: 12 }}>
          <AlertTriangle size={16} style={{ color: '#D97706', flexShrink: 0 }} />
          <span style={{ fontSize: 13, color: '#92400E', flex: 1 }}>
            <strong>{approvals.length} item{approvals.length !== 1 ? 's' : ''} awaiting your approval</strong>
            {' '}— quotes, invoices, or emails are ready to send.
          </span>
          <Link href="/dashboard/approvals" style={{ fontSize: 12, color: '#D97706', fontWeight: 600, textDecoration: 'none', display: 'flex', alignItems: 'center', gap: 4 }}>
            Review <ArrowRight size={12} />
          </Link>
        </div>
      )}

      {/* KPI Grid */}
      <div style={{ padding: '0 40px', marginBottom: 32 }}>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))', gap: 16 }}>
          <KPICard
            label="Month Revenue"
            value={formatCurrency(financial?.monthRevenue ?? 0)}
            sub={`${formatCurrency(financial?.monthRevenueExGST ?? 0)} ex GST`}
            trend="up"
          />
          <KPICard
            label="Month Expenses"
            value={formatCurrency(financial?.monthExpenses ?? 0)}
            sub={`${formatCurrency(financial?.monthExpensesExGST ?? 0)} ex GST`}
          />
          <KPICard
            label="Gross Profit"
            value={formatCurrency(financial?.monthProfit ?? 0)}
            sub={`${financial?.profitMargin ?? 0}% margin`}
            trend={(financial?.monthProfit ?? 0) > 0 ? 'up' : 'down'}
          />
          <KPICard
            label="Outstanding"
            value={formatCurrency(financial?.totalOutstanding ?? 0)}
            sub={`${invoices.filter(i => i.status === 'Sent' || i.status === 'Partially Paid').length} invoices`}
          />
          <KPICard
            label="Overdue"
            value={formatCurrency(financial?.totalOverdue ?? 0)}
            sub={`${overdueInvoices.length} invoices`}
            alert={overdueInvoices.length > 0}
            trend={overdueInvoices.length > 0 ? 'down' : 'neutral'}
          />
          <KPICard
            label="GST Payable"
            value={formatCurrency(financial?.netGSTPayable ?? 0)}
            sub={`Collected: ${formatCurrency(financial?.gstCollected ?? 0)}`}
          />
          <KPICard
            label="Quote Pipeline"
            value={formatCurrency(financial?.pendingQuotesValue ?? 0)}
            sub={`${financial?.pendingQuotesCount ?? 0} pending quotes`}
            trend="up"
          />
          <KPICard
            label="Expected This Week"
            value={formatCurrency(financial?.expectedThisWeek ?? 0)}
            sub="Due in next 7 days"
          />
        </div>
      </div>

      {/* Main grid */}
      <div style={{ padding: '0 40px', display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 24 }}>

        {/* Pending Approvals */}
        {approvals.length > 0 && (
          <div style={{ gridColumn: '1 / -1' }}>
            <SectionCard
              title={`Pending Approvals (${approvals.length})`}
              action={<Link href="/dashboard/approvals" style={{ fontSize: 11, color: 'var(--gold)', textDecoration: 'none', fontWeight: 600, letterSpacing: '0.05em' }}>View All →</Link>}
            >
              <div style={{ padding: '16px 24px', display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(280px, 1fr))', gap: 12 }}>
                {approvals.slice(0, 4).map(a => (
                  <ApprovalCard key={a.id} approval={a} compact />
                ))}
              </div>
            </SectionCard>
          </div>
        )}

        {/* Recent Invoices */}
        <SectionCard
          title="Recent Invoices"
          action={<Link href="/dashboard/invoices" style={{ fontSize: 11, color: 'var(--gold)', textDecoration: 'none', fontWeight: 600 }}>All Invoices →</Link>}
        >
          {recentInvoices.length === 0 ? (
            <EmptyState message="No invoices yet" icon="🧾" />
          ) : (
            <table className="data-table">
              <thead>
                <tr>
                  <th>Invoice</th>
                  <th>Client</th>
                  <th>Amount</th>
                  <th>Status</th>
                </tr>
              </thead>
              <tbody>
                {recentInvoices.map(inv => (
                  <tr key={inv.id} className={isOverdue(inv.dueDate, inv.status) ? 'row-overdue' : ''}>
                    <td>
                      <span className="font-mono" style={{ fontSize: 12, color: 'var(--espresso)' }}>{inv.invoiceNumber}</span>
                      <div style={{ fontSize: 11, color: 'var(--muted)', marginTop: 2 }}>Due {formatDate(inv.dueDate)}</div>
                    </td>
                    <td style={{ fontSize: 13 }}>{inv.clientName}</td>
                    <td>
                      <span className="font-mono" style={{ fontSize: 13, fontWeight: 500 }}>{formatCurrency(inv.totalIncGST)}</span>
                      {inv.amountOutstanding > 0 && inv.amountOutstanding < inv.totalIncGST && (
                        <div style={{ fontSize: 11, color: '#D97706' }}>Owes {formatCurrency(inv.amountOutstanding)}</div>
                      )}
                    </td>
                    <td><StatusBadge status={isOverdue(inv.dueDate, inv.status) ? 'Overdue' : inv.status} /></td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </SectionCard>

        {/* Quotation Pipeline */}
        <SectionCard
          title="Quotation Pipeline"
          action={<Link href="/dashboard/quotations" style={{ fontSize: 11, color: 'var(--gold)', textDecoration: 'none', fontWeight: 600 }}>All Quotes →</Link>}
        >
          {pendingQuotes.length === 0 ? (
            <EmptyState message="No pending quotations" icon="📋" />
          ) : (
            <table className="data-table">
              <thead>
                <tr>
                  <th>Quote</th>
                  <th>Client</th>
                  <th>Value</th>
                  <th>Sent</th>
                </tr>
              </thead>
              <tbody>
                {pendingQuotes.map(q => {
                  const days = q.sentDate ? daysUntil(q.sentDate) : null
                  const daysAgo = days !== null ? Math.abs(days) : null
                  return (
                    <tr key={q.id}>
                      <td>
                        <span className="font-mono" style={{ fontSize: 12, color: 'var(--espresso)' }}>{q.quoteNumber}</span>
                        <div style={{ fontSize: 11, color: 'var(--muted)', marginTop: 2 }}>{q.finishType}</div>
                      </td>
                      <td style={{ fontSize: 13 }}>{q.clientName}</td>
                      <td><span className="font-mono" style={{ fontSize: 13, fontWeight: 500 }}>{formatCurrency(q.totalIncGST)}</span></td>
                      <td>
                        <div style={{ display: 'flex', alignItems: 'center', gap: 4 }}>
                          <Clock size={11} style={{ color: daysAgo && daysAgo >= 7 ? '#D97706' : 'var(--muted)' }} />
                          <span style={{ fontSize: 12, color: daysAgo && daysAgo >= 7 ? '#D97706' : 'var(--muted)' }}>
                            {daysAgo !== null ? `${daysAgo}d ago` : '—'}
                          </span>
                        </div>
                      </td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
          )}
        </SectionCard>

        {/* Overdue Invoices Alert */}
        {overdueInvoices.length > 0 && (
          <SectionCard
            title={`⚠ Overdue Invoices (${overdueInvoices.length})`}
            action={<Link href="/dashboard/invoices?filter=overdue" style={{ fontSize: 11, color: '#dc2626', textDecoration: 'none', fontWeight: 600 }}>View All →</Link>}
          >
            <table className="data-table">
              <thead>
                <tr><th>Invoice</th><th>Client</th><th>Amount</th><th>Days Overdue</th></tr>
              </thead>
              <tbody>
                {overdueInvoices.slice(0, 5).map(inv => {
                  const days = Math.abs(daysUntil(inv.dueDate))
                  return (
                    <tr key={inv.id} className="row-overdue">
                      <td><span className="font-mono" style={{ fontSize: 12 }}>{inv.invoiceNumber}</span></td>
                      <td style={{ fontSize: 13 }}>{inv.clientName}</td>
                      <td><span className="font-mono" style={{ fontSize: 13, fontWeight: 500, color: '#dc2626' }}>{formatCurrency(inv.amountOutstanding)}</span></td>
                      <td><span style={{ color: '#dc2626', fontWeight: 600, fontSize: 13 }}>{days}d</span></td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
          </SectionCard>
        )}

        {/* Pending Expenses */}
        <SectionCard
          title="Pending Expenses"
          action={<Link href="/dashboard/expenses" style={{ fontSize: 11, color: 'var(--gold)', textDecoration: 'none', fontWeight: 600 }}>All Expenses →</Link>}
        >
          {pendingExpenses.length === 0 ? (
            <EmptyState message="No pending expenses" icon="💳" />
          ) : (
            <table className="data-table">
              <thead>
                <tr><th>Supplier</th><th>Category</th><th>Amount</th><th>Due</th></tr>
              </thead>
              <tbody>
                {pendingExpenses.map(exp => (
                  <tr key={exp.id}>
                    <td>
                      <div style={{ fontSize: 13 }}>{exp.supplierName}</div>
                      <div style={{ fontSize: 11, color: 'var(--muted)' }}>{exp.invoiceNumber}</div>
                    </td>
                    <td><span style={{ fontSize: 11, color: 'var(--muted)' }}>{exp.category}</span></td>
                    <td><span className="font-mono" style={{ fontSize: 13 }}>{formatCurrency(exp.totalIncGST)}</span></td>
                    <td><span style={{ fontSize: 12, color: exp.dueDate && isOverdue(exp.dueDate, exp.status) ? '#dc2626' : 'var(--muted)' }}>{exp.dueDate ? formatDate(exp.dueDate) : '—'}</span></td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </SectionCard>

      </div>
    </div>
  )
}
