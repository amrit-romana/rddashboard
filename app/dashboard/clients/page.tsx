'use client'

import { useState, useEffect, useCallback } from 'react'
import { Client } from '@/types'
import { formatCurrency, formatDate } from '@/lib/utils'
import { StatusBadge, EmptyState, SkeletonRows, SectionCard, Toast } from '@/components/ui'
import { Search, RefreshCw, Users, TrendingUp, MapPin, Phone, Mail } from 'lucide-react'

export default function ClientsPage() {
  const [clients, setClients] = useState<Client[]>([])
  const [loading, setLoading] = useState(true)
  const [filter, setFilter] = useState('all')
  const [search, setSearch] = useState('')
  const [selected, setSelected] = useState<Client | null>(null)
  const [toast, setToast] = useState<{ msg: string; type: 'success' | 'error' } | null>(null)

  const fetchClients = useCallback(async () => {
    setLoading(true)
    const res = await fetch('/api/data/clients')
    const data = await res.json()
    setClients(data.clients || [])
    setLoading(false)
  }, [])

  useEffect(() => { fetchClients() }, [fetchClients])

  const filtered = clients.filter(c => {
    const matchFilter = filter === 'all' ? true : c.status === filter
    const matchSearch = search === '' ? true
      : c.name.toLowerCase().includes(search.toLowerCase())
        || c.suburb?.toLowerCase().includes(search.toLowerCase())
        || c.email?.toLowerCase().includes(search.toLowerCase())
    return matchFilter && matchSearch
  })

  const statuses = ['New Lead', 'Contacted', 'Quote Sent', 'Active Project', 'Completed', 'Lost']
  const sourceCounts = clients.reduce((acc, c) => {
    acc[c.source] = (acc[c.source] || 0) + 1
    return acc
  }, {} as Record<string, number>)

  return (
    <div style={{ padding: '0 0 60px' }}>
      <div className="page-header" style={{ display: 'flex', alignItems: 'flex-end', justifyContent: 'space-between' }}>
        <div>
          <h1 className="page-title">Clients & Leads</h1>
          <p className="page-subtitle">{clients.length} total · {clients.filter(c => c.status === 'Active Project').length} active projects</p>
        </div>
        <button className="btn-ghost" onClick={fetchClients} style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
          <RefreshCw size={13} /> Refresh
        </button>
      </div>

      <div style={{ padding: '0 40px' }}>
        {/* Stats */}
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(140px, 1fr))', gap: 12, marginBottom: 24 }}>
          {statuses.map(s => {
            const count = clients.filter(c => c.status === s).length
            const value = clients.filter(c => c.status === s).reduce((sum, c) => sum + (c.estimatedValue || 0), 0)
            return (
              <div key={s} className="kpi-card" style={{ cursor: 'pointer', borderTop: filter === s ? '3px solid var(--gold)' : '3px solid transparent' }}
                onClick={() => setFilter(filter === s ? 'all' : s)}>
                <div className="kpi-label" style={{ fontSize: 9 }}>{s}</div>
                <div className="kpi-value" style={{ fontSize: 24 }}>{count}</div>
                {value > 0 && <div className="kpi-sub">{formatCurrency(value)}</div>}
              </div>
            )
          })}
        </div>

        {/* Layout: table + sidebar */}
        <div style={{ display: 'grid', gridTemplateColumns: selected ? '1fr 340px' : '1fr', gap: 20 }}>
          <div>
            {/* Filters */}
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 16 }}>
              <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
                <button onClick={() => setFilter('all')} style={{ padding: '6px 14px', borderRadius: 4, fontSize: 12, fontWeight: 500, border: '1px solid', background: filter === 'all' ? 'var(--burgundy)' : 'white', color: filter === 'all' ? 'var(--gold-light)' : 'var(--muted)', borderColor: filter === 'all' ? 'var(--burgundy)' : 'var(--divider)', cursor: 'pointer' }}>All</button>
                {statuses.map(s => (
                  <button key={s} onClick={() => setFilter(s === filter ? 'all' : s)}
                    style={{ padding: '6px 14px', borderRadius: 4, fontSize: 12, fontWeight: 500, border: '1px solid', background: filter === s ? 'var(--burgundy)' : 'white', color: filter === s ? 'var(--gold-light)' : 'var(--muted)', borderColor: filter === s ? 'var(--burgundy)' : 'var(--divider)', cursor: 'pointer' }}>
                    {s}
                  </button>
                ))}
              </div>
              <div style={{ position: 'relative' }}>
                <Search size={13} style={{ position: 'absolute', left: 10, top: '50%', transform: 'translateY(-50%)', color: 'var(--muted)' }} />
                <input value={search} onChange={e => setSearch(e.target.value)} placeholder="Search name, suburb…"
                  style={{ paddingLeft: 30, paddingRight: 12, paddingTop: 7, paddingBottom: 7, border: '1px solid var(--divider)', borderRadius: 4, fontSize: 13, fontFamily: 'Jost, sans-serif', width: 200, background: 'white', color: 'var(--ink)' }} />
              </div>
            </div>

            <div className="section-card">
              <table className="data-table">
                <thead>
                  <tr><th>Client</th><th>Location</th><th>Status</th><th>Source</th><th>Est. Value</th><th>Last Contact</th></tr>
                </thead>
                <tbody>
                  {loading ? <SkeletonRows rows={6} cols={6} /> :
                   filtered.length === 0 ? (
                    <tr><td colSpan={6}><EmptyState message="No clients found" icon="👥" /></td></tr>
                   ) : filtered.map(c => (
                    <tr key={c.id} onClick={() => setSelected(selected?.id === c.id ? null : c)} style={{ cursor: 'pointer', background: selected?.id === c.id ? 'var(--gold-faint)' : undefined }}>
                      <td>
                        <div style={{ fontSize: 13, fontWeight: 500 }}>{c.name}</div>
                        <div style={{ fontSize: 11, color: 'var(--muted)' }}>{c.email}</div>
                      </td>
                      <td>
                        <div style={{ display: 'flex', alignItems: 'center', gap: 4, fontSize: 12 }}>
                          <MapPin size={11} style={{ color: 'var(--muted)' }} /> {c.suburb || '—'}
                        </div>
                      </td>
                      <td><StatusBadge status={c.status} /></td>
                      <td><span style={{ fontSize: 11, color: 'var(--muted)' }}>{c.source}</span></td>
                      <td><span className="font-mono" style={{ fontSize: 12 }}>{c.estimatedValue ? formatCurrency(c.estimatedValue) : '—'}</span></td>
                      <td><span style={{ fontSize: 12, color: 'var(--muted)' }}>{c.lastContactDate ? formatDate(c.lastContactDate) : '—'}</span></td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          {/* Client detail sidebar */}
          {selected && (
            <div>
              <div className="section-card" style={{ position: 'sticky', top: 20 }}>
                <div className="section-header">
                  <span className="section-title">Client Profile</span>
                  <button onClick={() => setSelected(null)} style={{ background: 'none', border: 'none', cursor: 'pointer', color: 'var(--muted)', fontSize: 18 }}>×</button>
                </div>
                <div style={{ padding: 20 }}>
                  <div style={{ marginBottom: 16 }}>
                    <div style={{ fontFamily: 'Cormorant Garamond, serif', fontSize: 22, color: 'var(--burgundy)', marginBottom: 4 }}>{selected.name}</div>
                    <StatusBadge status={selected.status} />
                  </div>
                  {[
                    { icon: Mail, value: selected.email },
                    { icon: Phone, value: selected.phone },
                    { icon: MapPin, value: selected.address ? `${selected.address}, ${selected.suburb}` : selected.suburb },
                  ].filter(i => i.value).map((item, idx) => (
                    <div key={idx} style={{ display: 'flex', alignItems: 'flex-start', gap: 10, marginBottom: 10 }}>
                      <item.icon size={14} style={{ color: 'var(--gold)', marginTop: 2, flexShrink: 0 }} />
                      <span style={{ fontSize: 13, color: 'var(--muted)', wordBreak: 'break-all' }}>{item.value}</span>
                    </div>
                  ))}
                  <div style={{ borderTop: '1px solid var(--divider)', paddingTop: 14, marginTop: 14 }}>
                    {[
                      { label: 'Source', value: selected.source },
                      { label: 'Project Type', value: selected.projectType },
                      { label: 'Est. Value', value: selected.estimatedValue ? formatCurrency(selected.estimatedValue) : '—' },
                      { label: 'First Contact', value: selected.firstContactDate ? formatDate(selected.firstContactDate) : '—' },
                      { label: 'Last Contact', value: selected.lastContactDate ? formatDate(selected.lastContactDate) : '—' },
                      { label: 'Quote Ref', value: selected.assignedQuoteNumber || '—' },
                    ].map(row => (
                      <div key={row.label} style={{ display: 'flex', justifyContent: 'space-between', padding: '6px 0', borderBottom: '1px solid var(--divider)', fontSize: 12 }}>
                        <span style={{ color: 'var(--muted)' }}>{row.label}</span>
                        <span style={{ color: 'var(--espresso)', fontWeight: 500 }}>{row.value}</span>
                      </div>
                    ))}
                  </div>
                  {selected.notes && (
                    <div style={{ marginTop: 14, background: 'var(--surface)', borderRadius: 4, padding: 12 }}>
                      <div style={{ fontSize: 10, color: 'var(--muted)', letterSpacing: '0.15em', textTransform: 'uppercase', marginBottom: 6 }}>Notes</div>
                      <p style={{ fontSize: 12, color: 'var(--ink)', lineHeight: 1.6, margin: 0 }}>{selected.notes}</p>
                    </div>
                  )}
                </div>
              </div>
            </div>
          )}
        </div>
      </div>
      {toast && <Toast message={toast.msg} type={toast.type} onClose={() => setToast(null)} />}
    </div>
  )
}
