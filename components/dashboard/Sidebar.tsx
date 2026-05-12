'use client'

import Link from 'next/link'
import { usePathname } from 'next/navigation'
import {
  LayoutDashboard, FileText, Receipt, Users,
  TrendingUp, ShoppingCart, CheckSquare, BarChart2,
  Settings, Bell
} from 'lucide-react'

const nav = [
  { section: 'Overview' },
  { href: '/dashboard',           label: 'Command Centre',   icon: LayoutDashboard },
  { href: '/dashboard/approvals', label: 'Pending Approvals', icon: CheckSquare,  badge: true },

  { section: 'Finance' },
  { href: '/dashboard/invoices',   label: 'Invoices',    icon: Receipt },
  { href: '/dashboard/quotations', label: 'Quotations',  icon: FileText },
  { href: '/dashboard/expenses',   label: 'Expenses',    icon: ShoppingCart },

  { section: 'Business' },
  { href: '/dashboard/clients',    label: 'Clients & Leads', icon: Users },
  { href: '/dashboard/reports',    label: 'Reports',         icon: BarChart2 },
]

export function Sidebar() {
  const pathname = usePathname()

  return (
    <aside className="sidebar">
      {/* Logo */}
      <div style={{ padding: '28px 24px 20px', borderBottom: '1px solid rgba(196,151,58,0.2)' }}>
        <div style={{ fontFamily: 'Cormorant Garamond, serif', fontSize: 22, fontWeight: 300, color: '#E8C374', letterSpacing: '0.08em', lineHeight: 1.2 }}>
          Renaissance
        </div>
        <div style={{ fontFamily: 'Cormorant Garamond, serif', fontSize: 18, fontWeight: 300, color: 'rgba(232,195,116,0.7)', fontStyle: 'italic' }}>
          Decor
        </div>
        <div style={{ fontSize: 9, letterSpacing: '0.2em', textTransform: 'uppercase', color: 'rgba(232,195,116,0.35)', marginTop: 6, fontFamily: 'Jost, sans-serif', fontWeight: 600 }}>
          Business OS
        </div>
      </div>

      {/* Nav */}
      <nav style={{ padding: '12px 0', flex: 1 }}>
        {nav.map((item, i) => {
          if ('section' in item) {
            return <div key={i} className="nav-section">{item.section}</div>
          }
          const Icon = item.icon
          const isActive = pathname === item.href || (item.href !== '/dashboard' && pathname.startsWith(item.href))
          return (
            <Link key={item.href} href={item.href} className={`nav-link ${isActive ? 'active' : ''}`}>
              <Icon size={15} strokeWidth={1.5} />
              <span style={{ flex: 1 }}>{item.label}</span>
            </Link>
          )
        })}
      </nav>

      {/* Footer */}
      <div style={{ padding: '16px 20px', borderTop: '1px solid rgba(196,151,58,0.15)' }}>
        <div style={{ fontSize: 11, color: 'rgba(234,232,228,0.3)', letterSpacing: '0.05em' }}>
          Melbourne, VIC · AUS
        </div>
        <div style={{ fontSize: 10, color: 'rgba(234,232,228,0.2)', marginTop: 2 }}>
          v1.0.0
        </div>
      </div>
    </aside>
  )
}
