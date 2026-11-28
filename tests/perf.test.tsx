import { render, screen } from '@testing-library/react'
import { createMemoryRouter, RouterProvider } from 'react-router'
import { describe, expect, it } from 'vitest'
import { routes } from '../src/App'
import { saveExpenses } from '../src/storage'

// REQ-101 / DES-006 / DEC-008 — the dashboard lists 1,000 expenses in under
// 200 ms. Measured in jsdom (a proxy for a browser): the number is the median of
// 5 runs, timed around the render call only.
function seedThousand() {
  const expenses = Array.from({ length: 1000 }, (_, index) => ({
    id: `id-${index}`,
    amount: (index % 100) + 0.5,
    category: 'Food' as const,
    date: `2026-11-${String((index % 28) + 1).padStart(2, '0')}`,
  }))
  saveExpenses(expenses)
}

describe('TST-040 dashboard performance', () => {
  it('TST-040 renders 1,000 expenses in under 200 ms (median of 5 runs)', () => {
    const runs: number[] = []

    for (let run = 0; run < 5; run += 1) {
      localStorage.clear()
      seedThousand()

      const router = createMemoryRouter(routes, { initialEntries: ['/'] })
      const start = performance.now()
      const { unmount } = render(<RouterProvider router={router} />)
      runs.push(performance.now() - start)

      expect(screen.getAllByRole('listitem')).toHaveLength(1000)
      unmount()
    }

    const median = [...runs].sort((a, b) => a - b)[2]
    // Printed so the test report carries the figure and the environment.
    console.log(
      `TST-040 median ${median.toFixed(1)} ms (runs: ${runs
        .map((run) => run.toFixed(1))
        .join(', ')} ms) — jsdom, node ${process.version}`,
    )

    expect(median).toBeLessThan(200)
  })
})
