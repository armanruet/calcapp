import { CATEGORIES, parseExpenseDate, validateExpense } from '../src/expense'

describe('CATEGORIES', () => {
  it('is the fixed list from the plan', () => {
    expect(CATEGORIES).toEqual(['Food', 'Transport', 'Housing', 'Leisure', 'Other'])
  })
})

describe('validateExpense', () => {
  it('accepts a valid expense', () => {
    const result = validateExpense({ amount: 42.5, category: 'Food', date: '2026-11-10' })

    expect(result).toEqual({
      ok: true,
      value: { amount: 42.5, category: 'Food', date: '2026-11-10' },
    })
  })

  it('normalises an amount given as a string', () => {
    const result = validateExpense({ amount: '42.5', category: 'Food', date: '2026-11-10' })

    expect(result).toEqual({
      ok: true,
      value: { amount: 42.5, category: 'Food', date: '2026-11-10' },
    })
  })

  it.each([0, -1, 'abc'])('rejects the amount %j', (amount) => {
    const result = validateExpense({ amount, category: 'Food', date: '2026-11-10' })

    expect(result.ok).toBe(false)
    if (!result.ok) expect(result.message).toMatch(/amount/i)
  })

  // TST-006 — the amount boundary rule (v0.1 data model: finite and > 0).
  it('TST-006 accepts the smallest valid amount, 0.01', () => {
    const result = validateExpense({ amount: 0.01, category: 'Food', date: '2026-11-10' })

    expect(result).toEqual({
      ok: true,
      value: { amount: 0.01, category: 'Food', date: '2026-11-10' },
    })
  })

  it.each([0, -0.01, -1, 'abc', Number.NaN, Number.POSITIVE_INFINITY])(
    'TST-006 rejects the amount %j',
    (amount) => {
      const result = validateExpense({ amount, category: 'Food', date: '2026-11-10' })

      expect(result.ok).toBe(false)
      if (!result.ok) expect(result.field).toBe('amount')
    },
  )

  it('TST-006 normalises a string amount of 0.01', () => {
    const result = validateExpense({ amount: '0.01', category: 'Food', date: '2026-11-10' })

    expect(result).toEqual({
      ok: true,
      value: { amount: 0.01, category: 'Food', date: '2026-11-10' },
    })
  })

  it('rejects an empty category', () => {
    const result = validateExpense({ amount: 42.5, category: '', date: '2026-11-10' })

    expect(result.ok).toBe(false)
    if (!result.ok) expect(result.message).toMatch(/category/i)
  })

  it('rejects a category outside the fixed list', () => {
    const result = validateExpense({ amount: 42.5, category: 'Rent', date: '2026-11-10' })

    expect(result.ok).toBe(false)
    if (!result.ok) expect(result.message).toMatch(/category/i)
  })

  it('rejects an empty date', () => {
    const result = validateExpense({ amount: 42.5, category: 'Food', date: '' })

    expect(result.ok).toBe(false)
    if (!result.ok) expect(result.message).toMatch(/date/i)
  })

  it('reports the first offending field, amount before category', () => {
    const result = validateExpense({ amount: 0, category: '', date: '' })

    expect(result.ok).toBe(false)
    if (!result.ok) expect(result.message).toMatch(/amount/i)
  })
})

// REQ-001 — dates are trimmed, shaped and calendar-validated (DES-001).
describe('parseExpenseDate', () => {
  // TST-001 — trims surrounding spaces.
  it('TST-001 trims leading and trailing spaces', () => {
    expect(parseExpenseDate(' 2026-11-10 ')).toEqual({ ok: true, date: '2026-11-10' })
  })

  it('TST-001 does not normalise internal spaces', () => {
    expect(parseExpenseDate('2026 11 10').ok).toBe(false)
  })

  // TST-002 — anything that is not YYYY-MM-DD is rejected.
  it.each(['yesterday', '10/11/2026', '2026-1-1', '', '   ', 'abcd-ef-gh'])(
    'TST-002 rejects %j',
    (value) => {
      expect(parseExpenseDate(value)).toEqual({
        ok: false,
        message: 'Date must be YYYY-MM-DD',
      })
    },
  )

  // TST-003 — a well-shaped but impossible date is rejected (DEC-007).
  it.each(['2026-02-30', '2026-13-01', '2026-04-31', '2025-02-29'])(
    'TST-003 rejects the impossible date %s',
    (value) => {
      expect(parseExpenseDate(value).ok).toBe(false)
    },
  )

  it('TST-003 accepts a real leap day', () => {
    expect(parseExpenseDate('2024-02-29')).toEqual({ ok: true, date: '2024-02-29' })
  })

  // TST-004 — every v0.1 shape is kept unchanged (no timezone day shift).
  it.each(['2026-01-01', '2026-11-10', '2026-12-31'])(
    'TST-004 keeps %s unchanged',
    (value) => {
      expect(parseExpenseDate(value)).toEqual({ ok: true, date: value })
    },
  )
})

// REQ-001 — validateExpense reports the date field and returns the trimmed value.
describe('validateExpense date branch', () => {
  it('TST-005 returns the trimmed date on success', () => {
    const result = validateExpense({ amount: 42.5, category: 'Food', date: ' 2026-11-10 ' })

    expect(result).toEqual({
      ok: true,
      value: { amount: 42.5, category: 'Food', date: '2026-11-10' },
    })
  })

  it.each(['', '   ', 'yesterday', '2026-02-30'])(
    'TST-005 fails on the date field for %j',
    (date) => {
      const result = validateExpense({ amount: 42.5, category: 'Food', date })

      expect(result.ok).toBe(false)
      if (!result.ok) expect(result.field).toBe('date')
    },
  )
})
