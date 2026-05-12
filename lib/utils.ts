import { type ClassValue, clsx } from 'clsx'

export function cn(...inputs: ClassValue[]) {
  // Simple className merger without clsx dependency
  return inputs.filter(Boolean).join(' ')
}

export function formatCurrency(amount: number): string {
  return new Intl.NumberFormat('en-AU', {
    style: 'currency',
    currency: 'AUD',
    minimumFractionDigits: 0,
    maximumFractionDigits: 0,
  }).format(amount)
}

export function formatCurrencyFull(amount: number): string {
  return new Intl.NumberFormat('en-AU', {
    style: 'currency',
    currency: 'AUD',
  }).format(amount)
}

export function formatDate(dateStr: string): string {
  if (!dateStr) return '—'
  // Handle DD/MM/YYYY (from Sheets) and ISO formats
  if (dateStr.includes('/')) {
    const [d, m, y] = dateStr.split('/')
    return new Date(+y, +m - 1, +d).toLocaleDateString('en-AU', {
      day: 'numeric', month: 'short', year: 'numeric'
    })
  }
  return new Date(dateStr).toLocaleDateString('en-AU', {
    day: 'numeric', month: 'short', year: 'numeric'
  })
}

export function daysUntil(dateStr: string): number {
  if (!dateStr) return 0
  let date: Date
  if (dateStr.includes('/')) {
    const [d, m, y] = dateStr.split('/')
    date = new Date(+y, +m - 1, +d)
  } else {
    date = new Date(dateStr)
  }
  const today = new Date()
  today.setHours(0, 0, 0, 0)
  return Math.floor((date.getTime() - today.getTime()) / (1000 * 60 * 60 * 24))
}

export function isOverdue(dateStr: string, status: string): boolean {
  if (!dateStr || status === 'Paid' || status === 'Cancelled') return false
  return daysUntil(dateStr) < 0
}

export function getStatusColor(status: string): string {
  const map: Record<string, string> = {
    'Paid': 'text-emerald-700 bg-emerald-50 border-emerald-200',
    'Approved': 'text-emerald-700 bg-emerald-50 border-emerald-200',
    'Completed': 'text-emerald-700 bg-emerald-50 border-emerald-200',
    'Active Project': 'text-emerald-700 bg-emerald-50 border-emerald-200',
    'Overdue': 'text-red-700 bg-red-50 border-red-200',
    'Lost': 'text-red-700 bg-red-50 border-red-200',
    'Rejected': 'text-red-700 bg-red-50 border-red-200',
    'Expired': 'text-red-700 bg-red-50 border-red-200',
    'Sent': 'text-amber-700 bg-amber-50 border-amber-200',
    'Quote Sent': 'text-amber-700 bg-amber-50 border-amber-200',
    'Partially Paid': 'text-amber-700 bg-amber-50 border-amber-200',
    'Draft': 'text-stone-600 bg-stone-50 border-stone-200',
    'Pending': 'text-amber-700 bg-amber-50 border-amber-200',
    'New Lead': 'text-blue-700 bg-blue-50 border-blue-200',
    'Contacted': 'text-blue-700 bg-blue-50 border-blue-200',
    'On Hold': 'text-stone-600 bg-stone-50 border-stone-200',
    'Converted': 'text-purple-700 bg-purple-50 border-purple-200',
  }
  return map[status] || 'text-stone-600 bg-stone-50 border-stone-200'
}

export function pluralise(count: number, singular: string, plural?: string): string {
  return `${count} ${count === 1 ? singular : (plural || singular + 's')}`
}
