import { StrictMode } from 'react'
import { fireEvent, render, screen } from '@testing-library/react'
import { createMemoryRouter, RouterProvider } from 'react-router'
import { vi } from 'vitest'
import { routes } from '../src/App'
import { loadExpenses } from '../src/storage'

// Render the real routes at /add inside StrictMode: the double render in
// development must not save the expense twice.
function renderAddPage() {
  const router = createMemoryRouter(routes, { initialEntries: ['/add'] })
  render(
    <StrictMode>
      <RouterProvider router={router} />
    </StrictMode>,
  )
}

describe('add expense flow', () => {
  it('stores the submitted expense once and returns to the dashboard', () => {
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
})
