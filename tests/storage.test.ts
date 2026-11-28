import { vi } from 'vitest'
import type { ExpenseDraft } from '../src/expense'
import {
  loadExpenses,
  saveExpenses,
  STORAGE_KEY,
  REJECTED_KEY,
  tryLoadExpenses,
  trySaveExpenses,
} from '../src/storage'

const expenses: ExpenseDraft[] = [
  { amount: 42.5, category: 'Food', date: '2026-11-10' },
  { amount: 7.5, category: 'Transport', date: '2026-10-31' },
]

describe('saveExpenses and loadExpenses', () => {
  it('loads exactly what was saved', () => {
    saveExpenses(expenses)

    expect(loadExpenses()).toEqual(expenses)
  })

  it('loads an empty list after saving an empty list', () => {
    saveExpenses(expenses)
    saveExpenses([])

    expect(loadExpenses()).toEqual([])
  })

  it('returns an empty list when nothing was ever saved', () => {
    expect(loadExpenses()).toEqual([])
  })

  it('returns an empty list when the stored JSON is corrupt', () => {
    localStorage.setItem(STORAGE_KEY, '{"amount": 42.5, "category":')

    expect(loadExpenses()).toEqual([])
  })

  // Re-specified by REQ-002 AC2 / DES-002 (was: "returns an empty list"): valid
  // JSON that is not a list is *unreadable*, not empty — the dashboard must not
  // show a fabricated 0.00 € for it (UX-02). The v0.1 wrapper keeps its contract
  // by throwing.
  it.each(['{}', '"hello"', 'null', '42', '{"expenses": []}'])(
    'TST-014 treats non-list JSON as unreadable (%s)',
    (raw) => {
      localStorage.setItem(STORAGE_KEY, raw)

      expect(tryLoadExpenses()).toEqual({ ok: false, reason: 'unreadable' })
      expect(() => loadExpenses()).toThrow('storage unavailable')
    },
  )

  it('drops stored entries it cannot render and keeps valid drafts', () => {
    localStorage.setItem(
      STORAGE_KEY,
      JSON.stringify([
        { id: 'food', amount: 42.5, category: 'Food', date: '2026-11-10' },
        { id: 'no-amount', category: 'Food', date: '2026-11-10' },
        { id: 'string-amount', amount: '42.5', category: 'Food', date: '2026-11-10' },
        { id: 'zero-amount', amount: 0, category: 'Food', date: '2026-11-10' },
        { id: 'unknown-category', amount: 1, category: 'Rent', date: '2026-11-01' },
        { id: 'blank-date', amount: 1, category: 'Food', date: ' ' },
        null,
      ]),
    )

    expect(loadExpenses()).toEqual([
      { id: 'food', amount: 42.5, category: 'Food', date: '2026-11-10' },
    ])
  })

  // saveExpenses accepts a bare draft (plan T3), so the read side accepts one too:
  // the guard mirrors the write contract, it does not tighten it.
  it('keeps a valid draft that carries no id', () => {
    saveExpenses([{ amount: 7.5, category: 'Transport', date: '2026-10-31' }])

    expect(loadExpenses()).toEqual([{ amount: 7.5, category: 'Transport', date: '2026-10-31' }])
  })
})

// REQ-002 — the storage boundary reports outcomes instead of throwing (DES-002).
describe('tryLoadExpenses / trySaveExpenses', () => {
  // TST-013 (unit side) — a getItem exception is an outcome, not a crash.
  it('TST-013 reports unavailable when getItem throws', () => {
    const spy = vi.spyOn(Storage.prototype, 'getItem').mockImplementation(() => {
      throw new Error('blocked')
    })
    try {
      expect(tryLoadExpenses()).toEqual({ ok: false, reason: 'unavailable' })
    } finally {
      spy.mockRestore()
    }
  })

  // TST-012 (unit side) — a setItem exception leaves the stored value untouched.
  it('TST-012 reports unavailable when setItem throws and changes nothing', () => {
    localStorage.setItem(STORAGE_KEY, 'kept')
    const spy = vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => {
      throw new Error('quota')
    })
    try {
      expect(trySaveExpenses(expenses)).toEqual({ ok: false, reason: 'unavailable' })
    } finally {
      spy.mockRestore()
    }
    expect(localStorage.getItem(STORAGE_KEY)).toBe('kept')
  })

  // TST-009 — stored data is re-validated with the same rule as form input, and
  // lengths are bounded (DS-01).
  it('TST-009 drops rows that fail re-validation and keeps the valid ones', () => {
    localStorage.setItem(
      STORAGE_KEY,
      JSON.stringify([
        { id: 'ok', amount: 1, category: 'Food', date: '2026-11-10' },
        { amount: 1, category: 'Food', date: '2026-11-10' },
        { id: 'impossible', amount: 1, category: 'Food', date: '2026-02-30' },
        { id: 'too-long-date', amount: 1, category: 'Food', date: '2026-11-10 ' },
        { id: 'x'.repeat(65), amount: 1, category: 'Food', date: '2026-11-10' },
        { id: 'nan', amount: Number.NaN, category: 'Food', date: '2026-11-10' },
      ]),
    )

    expect(tryLoadExpenses()).toEqual({
      ok: true,
      expenses: [
        { id: 'ok', amount: 1, category: 'Food', date: '2026-11-10' },
        { amount: 1, category: 'Food', date: '2026-11-10' },
      ],
    })
  })

  // TST-018 — a read that drops rows backs up the raw blob before any later
  // write can overwrite it (DS-03).
  it('TST-018 copies the raw blob to calcapp.expenses.rejected when a read drops rows', () => {
    const raw = JSON.stringify([
      { id: 'ok', amount: 1, category: 'Food', date: '2026-11-10' },
      { id: 'bad', amount: 0, category: 'Food', date: '2026-11-10' },
    ])
    localStorage.setItem(STORAGE_KEY, raw)

    tryLoadExpenses()

    expect(localStorage.getItem(REJECTED_KEY)).toBe(raw)

    trySaveExpenses([{ amount: 1, category: 'Food', date: '2026-11-10' }])
    expect(localStorage.getItem(REJECTED_KEY)).toBe(raw)
  })
})