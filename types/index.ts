// ─── Core business types shared across the entire system ──────────────────────

export type InvoiceStatus = 'Draft' | 'Sent' | 'Partially Paid' | 'Paid' | 'Overdue' | 'Cancelled'
export type QuoteStatus = 'Draft' | 'Sent' | 'Approved' | 'Rejected' | 'Expired' | 'Converted'
export type LeadStatus = 'New Lead' | 'Contacted' | 'Quote Sent' | 'Active Project' | 'Completed' | 'Lost' | 'On Hold'
export type ExpenseStatus = 'Pending' | 'Paid' | 'Overdue'
export type ExpenseCategory = 'Materials' | 'Labour - Subcontractor' | 'Equipment' | 'Vehicle' | 'Professional Services' | 'Insurance' | 'Marketing' | 'Office' | 'Overhead' | 'Other'

export interface Invoice {
  id: string
  invoiceNumber: string
  clientName: string
  clientEmail: string
  projectDescription: string
  invoiceType: 'Deposit' | 'Progress Claim' | 'Final' | 'Variation' | 'Materials Only'
  stageNumber: number
  subtotalExGST: number
  gstAmount: number
  totalIncGST: number
  amountPaid: number
  amountOutstanding: number
  status: InvoiceStatus
  issuedDate: string
  dueDate: string
  paidDate?: string
  reminderCount: number
  driveUrl?: string
  notes?: string
}

export interface Quotation {
  id: string
  quoteNumber: string
  clientName: string
  clientEmail: string
  projectDescription: string
  location: string
  areaSqm: number
  finishType: string
  subtotalExGST: number
  gstAmount: number
  totalIncGST: number
  status: QuoteStatus
  sentDate?: string
  validUntil: string
  followupCount: number
  lastFollowupDate?: string
  driveUrl?: string
  notes?: string
}

export interface Client {
  id: string
  name: string
  email: string
  phone: string
  address: string
  suburb: string
  status: LeadStatus
  source: string
  projectType: string
  estimatedValue: number
  notes: string
  firstContactDate: string
  lastContactDate: string
  assignedQuoteNumber?: string
}

export interface Expense {
  id: string
  date: string
  supplierName: string
  invoiceNumber: string
  category: ExpenseCategory
  subtotalExGST: number
  gstAmount: number
  totalIncGST: number
  dueDate?: string
  paidDate?: string
  status: ExpenseStatus
  source: string
  projectReference?: string
  driveUrl?: string
  notes?: string
}

export interface FinancialSummary {
  // This period (month)
  monthRevenue: number
  monthRevenueExGST: number
  monthExpenses: number
  monthExpensesExGST: number
  monthProfit: number
  profitMargin: number
  // GST
  gstCollected: number
  gstCredits: number
  netGSTPayable: number
  // Outstanding
  totalOutstanding: number
  totalOverdue: number
  overdueCount: number
  // Pipeline
  pendingQuotesValue: number
  pendingQuotesCount: number
  // Week
  weekRevenue: number
  weekExpenses: number
  // Expected
  expectedThisWeek: number
  expectedNextWeek: number
  // Period label
  periodLabel: string
}

export interface PendingApproval {
  id: string
  type: 'quote' | 'invoice' | 'email' | 'reminder'
  title: string
  description: string
  amount?: number
  clientName: string
  createdAt: string
  reference: string
  draftContent?: string
}

export interface DailyReport {
  date: string
  invoicesSent: number
  paymentsReceived: number
  paymentsReceivedAmount: number
  newLeads: number
  quotesGenerated: number
  expensesRecorded: number
  expensesAmount: number
  overdueInvoices: number
  overdueAmount: number
  highlights: string[]
}

// ─── n8n API response wrapper ──────────────────────────────────────────────────
export interface N8NResponse<T> {
  success: boolean
  data: T
  error?: string
  timestamp: string
}

// ─── Dashboard state ───────────────────────────────────────────────────────────
export interface DashboardData {
  financial: FinancialSummary
  invoices: Invoice[]
  quotations: Quotation[]
  clients: Client[]
  expenses: Expense[]
  approvals: PendingApproval[]
  lastUpdated: string
}
