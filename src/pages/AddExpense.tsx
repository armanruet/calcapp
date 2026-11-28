import { useNavigate } from 'react-router'
import ExpenseForm from '../ExpenseForm'
import { newExpenseId } from '../id'
import { tryLoadExpenses, trySaveExpenses } from '../storage'
import type { SaveOutcome } from '../storage'
import type { ExpenseDraft } from '../expense'

export default function AddExpense() {
  const navigate = useNavigate()

  // The id is created here, in the submit handler, not during render: StrictMode
  // renders twice in development, and only the handler runs once per submit.
  // DES-004: the outcome is returned to the form, which owns the failure message;
  // navigation happens only on a successful save.
  function handleAdd(draft: ExpenseDraft): SaveOutcome {
    const expense = { ...draft, id: newExpenseId() }
    const loaded = tryLoadExpenses()
    const existing = loaded.ok ? loaded.expenses : []
    const outcome = trySaveExpenses([...existing, expense])
    if (!outcome.ok) return outcome
    navigate('/')
    return { ok: true }
  }

  return (
    <main className="app">
      <h1>Add Expense</h1>
      <ExpenseForm onAdd={handleAdd} />
    </main>
  )
}
