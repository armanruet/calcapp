import { isCategory, parseExpenseDate } from './expense'
import type { ExpenseDraft } from './expense'

export const STORAGE_KEY = 'calcapp.expenses'
// DS-03: where a read parks a raw blob it had to drop rows from, so a rejected
// history is never destroyed silently by the next write.
export const REJECTED_KEY = 'calcapp.expenses.rejected'

// What lives in storage: a draft plus the id the add flow gives it. The id is
// optional because saveExpenses also accepts bare drafts (plan T3), and the read
// guard mirrors the write contract rather than inventing a stricter one.
export type Expense = ExpenseDraft & { id?: string }

// DES-002: the boundary returns outcomes so the UI can render a failure.
export type LoadOutcome =
  | { ok: true; expenses: Expense[] }
  | { ok: false; reason: 'unavailable' | 'unreadable' }

export type SaveOutcome = { ok: true } | { ok: false; reason: 'unavailable' }

const MAX_DATE_LENGTH = 10
const MAX_ID_LENGTH = 64

// Mirrors the rules validateExpense applies on the way in, and re-validates the
// date with the same parseExpenseDate the form uses (DS-01), so a poisoned store
// cannot smuggle a row the UI would silently ignore.
function isStoredExpense(value: unknown): value is Expense {
  if (typeof value !== 'object' || value === null) return false

  const expense = value as Record<string, unknown>

  return (
    (expense.id === undefined ||
      (typeof expense.id === 'string' &&
        expense.id !== '' &&
        expense.id.length <= MAX_ID_LENGTH)) &&
    typeof expense.amount === 'number' &&
    Number.isFinite(expense.amount) &&
    expense.amount > 0 &&
    isCategory(expense.category) &&
    typeof expense.date === 'string' &&
    expense.date.length <= MAX_DATE_LENGTH &&
    parseExpenseDate(expense.date).ok
  )
}

function backupRejected(raw: string): void {
  try {
    // Keep the first rejected blob: it is the closest to the original state.
    if (localStorage.getItem(REJECTED_KEY) === null) {
      localStorage.setItem(REJECTED_KEY, raw)
    }
  } catch {
    // Best effort — a full or blocked store must not break the read.
  }
}

export function tryLoadExpenses(): LoadOutcome {
  let raw: string | null
  try {
    raw = localStorage.getItem(STORAGE_KEY)
  } catch {
    return { ok: false, reason: 'unavailable' }
  }

  if (raw === null) return { ok: true, expenses: [] }

  let parsed: unknown
  try {
    parsed = JSON.parse(raw)
  } catch {
    // v0.1 contract: unparseable JSON reads as an empty list, not an error.
    return { ok: true, expenses: [] }
  }

  // Valid JSON that is not a list is a different failure: it means the store
  // holds something the app cannot read at all (UX-02).
  if (!Array.isArray(parsed)) {
    return { ok: false, reason: 'unreadable' }
  }

  const expenses = parsed.filter(isStoredExpense)
  if (expenses.length < parsed.length) backupRejected(raw)

  return { ok: true, expenses }
}

export function trySaveExpenses(expenses: readonly ExpenseDraft[]): SaveOutcome {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(expenses))
    return { ok: true }
  } catch {
    return { ok: false, reason: 'unavailable' }
  }
}

// v0.1 signatures kept for the existing suite (DEC-010). New UI code uses the
// try* functions; these throw so their contract is unchanged.
export function loadExpenses(): Expense[] {
  const outcome = tryLoadExpenses()
  if (!outcome.ok) throw new Error('storage unavailable')
  return outcome.expenses
}

export function saveExpenses(expenses: readonly ExpenseDraft[]): void {
  const outcome = trySaveExpenses(expenses)
  if (!outcome.ok) throw new Error('storage unavailable')
}
