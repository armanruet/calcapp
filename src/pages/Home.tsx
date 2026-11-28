import { useMemo, useState } from 'react'
import { formatAmount, monthTotal } from '../money'
import { tryLoadExpenses, trySaveExpenses } from '../storage'
import type { Expense } from '../storage'

// "This month" is the current calendar month in local time, matching the dates
// read from the date input.
function currentMonth(): string {
  const now = new Date()
  return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}`
}

export default function Home() {
  const [loaded] = useState(() => tryLoadExpenses())
  const [expenses, setExpenses] = useState<Expense[]>(() => (loaded.ok ? loaded.expenses : []))
  const [deleteFailed, setDeleteFailed] = useState(false)

  // DES-005: memoise the derived list and total so a 1,000-row dashboard does not
  // re-sort on every unrelated render.
  const newestFirst = useMemo(
    () => [...expenses].sort((a, b) => b.date.localeCompare(a.date)),
    [expenses],
  )
  const total = useMemo(() => monthTotal(expenses, currentMonth()), [expenses])

  function handleDelete(id: string | undefined) {
    // A stored row without an id cannot be told apart from another one, so there
    // is nothing safe to delete.
    if (id === undefined) return
    if (!window.confirm('Delete this expense?')) return

    const remaining = expenses.filter((expense) => expense.id !== id)
    const outcome = trySaveExpenses(remaining)
    if (!outcome.ok) {
      setDeleteFailed(true)
      return
    }
    setDeleteFailed(false)
    setExpenses(remaining)
  }

  // REQ-002 AC2 / DES-005: a read failure is its own state — never the genuine
  // empty state, and never a fabricated total.
  if (!loaded.ok) {
    return (
      <main className="app">
        <h1>CalcApp</h1>
        <p role="alert">
          Could not read your expenses — your data is still in this browser. Open CalcApp in a
          normal window.
        </p>
      </main>
    )
  }

  return (
    <main className="app">
      <h1>CalcApp</h1>
      <p>Total: {formatAmount(total)}</p>
      {deleteFailed && <p role="alert">Could not delete this expense — it is still listed.</p>}
      {expenses.length === 0 ? (
        <p>No expenses yet</p>
      ) : (
        <ul>
          {newestFirst.map((expense) => (
            <li key={expense.id}>
              {formatAmount(expense.amount)} — {expense.category} — {expense.date}{' '}
              <button type="button" onClick={() => handleDelete(expense.id)}>
                Delete
              </button>
            </li>
          ))}
        </ul>
      )}
    </main>
  )
}
