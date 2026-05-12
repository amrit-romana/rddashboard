'use client'

import { useState, useEffect } from 'react'
import { getStatusColor } from '@/lib/utils'
import { TrendingUp, TrendingDown, Minus, AlertTriangle } from 'lucide-react'

// ─── Status Badge ──────────────────────────────────────────────────────────────
export function StatusBadge({ status }: { status: string }) {
  return (
    <span className={`badge ${getStatusColor(status)}`}>
      {status}
    </span>
  )
}

// ─── KPI Card ──────────────────────────────────────────────────────────────────
interface KPICardProps {
  label: string
  value: string
  sub?: string
  trend?: 'up' | 'down' | 'neutral'
  alert?: boolean
  onClick?: () => void
}
export function KPICard({ label, value, sub, trend, alert, onClick }: KPICardProps) {
  return (
    <div
      className="kpi-card"
      onClick={onClick}
      style={{ cursor: onClick ? 'pointer' : 'default', borderLeft: alert ? '3px solid #dc2626' : undefined }}
    >
      <div className="kpi-label" style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
        {alert && <AlertTriangle size={10} style={{ color: '#dc2626' }} />}
        {label}
      </div>
      <div className="kpi-value" style={{ color: alert ? '#dc2626' : undefined }}>{value}</div>
      {sub && (
        <div className="kpi-sub" style={{ display: 'flex', alignItems: 'center', gap: 4 }}>
          {trend === 'up'   && <TrendingUp size={11}  style={{ color: '#059669' }} />}
          {trend === 'down' && <TrendingDown size={11} style={{ color: '#dc2626' }} />}
          {trend === 'neutral' && <Minus size={11} style={{ color: '#6B6058' }} />}
          {sub}
        </div>
      )}
    </div>
  )
}

// ─── Toast ─────────────────────────────────────────────────────────────────────
interface ToastProps {
  message: string
  type?: 'success' | 'error'
  onClose: () => void
}
export function Toast({ message, type = 'success', onClose }: ToastProps) {
  useEffect(() => {
    const t = setTimeout(onClose, 3500)
    return () => clearTimeout(t)
  }, [onClose])

  return (
    <div
      className="toast"
      style={{ background: type === 'error' ? '#7f1d1d' : 'var(--burgundy)', display: 'flex', alignItems: 'center', gap: 10 }}
    >
      <span style={{ fontSize: 16 }}>{type === 'success' ? '✓' : '⚠'}</span>
      <span>{message}</span>
    </div>
  )
}

// ─── Empty State ───────────────────────────────────────────────────────────────
export function EmptyState({ message, icon }: { message: string; icon?: string }) {
  return (
    <div className="empty-state">
      {icon && <div style={{ fontSize: 32, marginBottom: 12 }}>{icon}</div>}
      <p>{message}</p>
    </div>
  )
}

// ─── Loading Skeleton ──────────────────────────────────────────────────────────
export function SkeletonRows({ rows = 5, cols = 4 }: { rows?: number; cols?: number }) {
  return (
    <>
      {Array.from({ length: rows }).map((_, i) => (
        <tr key={i}>
          {Array.from({ length: cols }).map((_, j) => (
            <td key={j} style={{ padding: '14px 16px' }}>
              <div className="skeleton" style={{ height: 14, width: j === 0 ? '80%' : '60%' }} />
            </td>
          ))}
        </tr>
      ))}
    </>
  )
}

// ─── Section Card ──────────────────────────────────────────────────────────────
export function SectionCard({
  title,
  action,
  children,
}: {
  title: string
  action?: React.ReactNode
  children: React.ReactNode
}) {
  return (
    <div className="section-card">
      <div className="section-header">
        <span className="section-title">{title}</span>
        {action}
      </div>
      {children}
    </div>
  )
}

// ─── Confirm Dialog ────────────────────────────────────────────────────────────
export function ConfirmDialog({
  message,
  onConfirm,
  onCancel,
  loading,
}: {
  message: string
  onConfirm: () => void
  onCancel: () => void
  loading?: boolean
}) {
  return (
    <div style={{
      position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.4)',
      display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 1000
    }}>
      <div style={{ background: 'white', borderRadius: 8, padding: 32, maxWidth: 400, width: '90%' }}>
        <p style={{ fontSize: 15, marginBottom: 24, color: 'var(--ink)' }}>{message}</p>
        <div style={{ display: 'flex', gap: 12, justifyContent: 'flex-end' }}>
          <button className="btn-ghost" onClick={onCancel}>Cancel</button>
          <button className="btn-primary" onClick={onConfirm} disabled={loading}>
            {loading ? 'Processing…' : 'Confirm'}
          </button>
        </div>
      </div>
    </div>
  )
}
