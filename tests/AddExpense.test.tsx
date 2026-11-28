import { StrictMode } from 'react'
import { fireEvent, render, screen } from '@testing-library/react'
import { createMemoryRouter, RouterProvider } from 'react-router'
import { vi } from 'vitest'
import { routes } from '../src/App'
import { loadExpenses, STORAGE_KEY } from '../src/storage'

// Render the real routes at /add inside StrictMode: the double render in
// development must not save the expense twice.
function renderAddPage() {
  const router = createMemoryRouter(routes, { initialEntries: ['/add'] })
  return render(
    <StrictMode>
      <RouterProvider router={router} />
    </StrictMode>,
  )
}

function fillAndAdd(amount = '42.5') {
  fireEvent.change(screen.getByLabelText('Amount'), { target: { value: amount } })
  fireEvent.change(screen.getByLabelText('Category'), { target: { value: 'Food' } })
  fireEvent.change(screen.getByLabelText('Date'), { target: { value: '2026-11-10' } })
  fireEvent.click(screen.getByRole('button', { name: 'Add' }))
}

describe('add expense flow', () => {
  it('TST-015 stores the submitted expense once and returns to the dashboard', () => {
    renderAddPage()

    fireEvent.change(screen.getByLabelText('Amount'), { target: { value: '42.5' } })
    fireEvent.change(screen.getByLabelText('Category'), { target: { value: 'Food' } })
    fireEvent.change(screen.getByLabelText('Date'), { target: { value: '2026-11-10' } })
    fireEvent.click(screen.getByRole('button', { name: 'Add' }))

    expect(screen.getByRole('heading', { name: 'CalcApp' })).toBeInTheDocument()

    const stored = loadExpenses()
    expect(stored).toHaveLength(1)
    expect(stored[0]).toEqual({
      id: expect.any(String),
      amount: 42.5,
      category: 'Food',
      date: '2026-11-10',
    })
  })

  // TST-010 — REQ-001 AC1: a submitted date is stored and counts in the month
  // total. (A native `type="date"` control cannot hold surrounding spaces, so the
  // trim rule itself is asserted at unit level in TST-001 / TST-005.)
  it('TST-010 stores the submitted date and counts it in the current month total', () => {
    vi.useFakeTimers()
    vi.setSystemTime(new Date('2026-11-10T12:00:00Z'))
    try {
      renderAddPage()

      fireEvent.change(screen.getByLabelText('Amount'), { target: { value: '42.50' } })
      fireEvent.change(screen.getByLabelText('Category'), { target: { value: 'Food' } })
      fireEvent.change(screen.getByLabelText('Date'), { target: { value: '2026-11-10' } })
      fireEvent.click(screen.getByRole('button', { name: 'Add' }))

      const stored = loadExpenses()
      expect(stored).toHaveLength(1)
      expect(stored[0].date).toBe('2026-11-10')
      expect(screen.getByText('Total: 42.50 €')).toBeInTheDocument()
    } finally {
      vi.useRealTimers()
    }
  })

  // TST-012 — REQ-002 AC1 / DES-004: a refused write keeps the user on the form
  // with what they typed, and loses nothing.
  it('TST-012 keeps the user on the form with the typed values when the save fails', () => {
    const spy = vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => {
      throw new Error('quota')
    })

    try {
      renderAddPage()

      fireEvent.change(screen.getByLabelText('Amount'), { target: { value: '42.50' } })
      fireEvent.change(screen.getByLabelText('Category'), { target: { value: 'Food' } })
      fireEvent.change(screen.getByLabelText('Date'), { target: { value: '2026-11-10' } })
      fireEvent.click(screen.getByRole('button', { name: 'Add' }))

      expect(screen.getByRole('heading', { name: 'Add Expense' })).toBeInTheDocument()
      expect(screen.getByRole('alert')).toHaveTextContent(
        'Could not save this expense — nothing was lost, try again.',
      )
      expect(screen.getByLabelText('Amount')).toHaveValue(42.5)
      expect(screen.getByLabelText('Category')).toHaveValue('Food')
      expect(screen.getByLabelText('Date')).toHaveValue('2026-11-10')
      expect(localStorage.getItem(STORAGE_KEY)).toBeNull()
    } finally {
      spy.mockRestore()
    }
  })

  // TST-017 — REQ-003 AC1: adding still works when the browser has no secure id
  // generator (old Safari / plain HTTP), and two ids stay distinct.
  it('TST-017 adds without crypto.randomUUID and keeps two ids distinct', () => {
    vi.stubGlobal('crypto', {})
    try {
      const first = renderAddPage()
      fillAndAdd()
      first.unmount()

      renderAddPage()
      fillAndAdd('7.5')

      const stored = loadExpenses()
      expect(stored).toHaveLength(2)
      expect(typeof stored[0].id).toBe('string')
      expect(stored[0].id).not.toBe('')
      expect(stored[0].id).not.toBe(stored[1].id)
      expect(screen.getByRole('heading', { name: 'CalcApp' })).toBeInTheDocument()
    } finally {
      vi.unstubAllGlobals()
    }
  })

  // TST-019 — REQ-003 AC2: when crypto.randomUUID is present, its value is what
  // gets stored.
  it('TST-019 stores exactly the id crypto.randomUUID returned', () => {
    vi.stubGlobal('crypto', { randomUUID: () => 'uuid-from-spy' })
    try {
      renderAddPage()
      fillAndAdd()

      expect(loadExpenses()[0].id).toBe('uuid-from-spy')
    } finally {
      vi.unstubAllGlobals()
    }
  })
})
