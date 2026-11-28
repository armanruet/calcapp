export const CATEGORIES = ['Food', 'Transport', 'Housing', 'Leisure', 'Other'] as const

export type Category = (typeof CATEGORIES)[number]

export type ExpenseDraft = {
  amount: number
  category: Category
  date: string
}

export type ExpenseInput = {
  amount: number | string
  category: string
  date: string
}

export type ExpenseField = 'amount' | 'category' | 'date'

export type ValidationResult =
  | { ok: true; value: ExpenseDraft }
  | { ok: false; field: ExpenseField; message: string }

// Shared with src/storage.ts, so reading back what we stored applies the same
// category rule as accepting it in the form.
export function isCategory(value: unknown): value is Category {
  return typeof value === 'string' && (CATEGORIES as readonly string[]).includes(value)
}

const DATE_SHAPE = /^\d{4}-\d{2}-\d{2}$/

export type DateResult =
  | { ok: true; date: string }
  | { ok: false; message: string }

// DES-001: trim, then shape, then a calendar round-trip through Date.UTC. The
// component comparison is what rejects 2026-02-30 (which `new Date` would roll
// over) without depending on the host timezone.
export function parseExpenseDate(value: string): DateResult {
  const date = value.trim()

  if (!DATE_SHAPE.test(date)) {
    return { ok: false, message: 'Date must be YYYY-MM-DD' }
  }

  const [year, month, day] = date.split('-').map(Number)
  const utc = new Date(Date.UTC(year, month - 1, day))

  if (
    utc.getUTCFullYear() !== year ||
    utc.getUTCMonth() !== month - 1 ||
    utc.getUTCDate() !== day
  ) {
    return { ok: false, message: 'Date must be YYYY-MM-DD' }
  }

  return { ok: true, date }
}

export function validateExpense(input: ExpenseInput): ValidationResult {
  const amount = typeof input.amount === 'string' ? Number(input.amount) : input.amount

  if (!Number.isFinite(amount) || amount <= 0) {
    return { ok: false, field: 'amount', message: 'Amount must be a positive number' }
  }

  if (!isCategory(input.category)) {
    return { ok: false, field: 'category', message: 'Category is required' }
  }

  // An empty date is the only failure a native date control can produce, so it
  // gets the plain-language copy (REQ-001 AC2 / UX-06). Shape and calendar
  // errors are the boundary's concern (unit-tested in TST-002/TST-003).
  if (input.date.trim() === '') {
    return { ok: false, field: 'date', message: 'Enter a date' }
  }

  const parsed = parseExpenseDate(input.date)
  if (!parsed.ok) {
    return { ok: false, field: 'date', message: parsed.message }
  }

  return { ok: true, value: { amount, category: input.category, date: parsed.date } }
}
