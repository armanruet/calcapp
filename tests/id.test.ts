import { vi } from 'vitest'
import { newExpenseId } from '../src/id'

// REQ-003 — an id that works without a secure context (DES-003 / DEC-009).
describe('newExpenseId', () => {
  // TST-007 — when the browser provides crypto.randomUUID, use it.
  it('TST-007 returns exactly the value crypto.randomUUID produced', () => {
    vi.stubGlobal('crypto', { randomUUID: () => 'fixed-uuid-1234' })
    try {
      expect(newExpenseId()).toBe('fixed-uuid-1234')
    } finally {
      vi.unstubAllGlobals()
    }
  })

  // TST-008 — the fallback is a timestamp + 8 base-36 characters.
  it('TST-008 falls back when crypto.randomUUID is absent and two ids differ', () => {
    vi.stubGlobal('crypto', {})
    try {
      const first = newExpenseId()
      const second = newExpenseId()

      expect(first).toMatch(/^[a-z0-9]+-[a-z0-9]{8}$/)
      expect(second).toMatch(/^[a-z0-9]+-[a-z0-9]{8}$/)
      expect(first).not.toBe(second)
    } finally {
      vi.unstubAllGlobals()
    }
  })

  it('TST-008 is deterministic for fixed injected dependencies', () => {
    vi.stubGlobal('crypto', {})
    try {
      const sequence = [0.1, 0.2, 0.3, 0.4, 0.5, 0.6, 0.7, 0.8]
      let index = 0
      const random = () => sequence[index++ % sequence.length]

      const first = newExpenseId({ now: () => 1000, random })
      index = 0
      const second = newExpenseId({ now: () => 1000, random })

      expect(first).toBe(second)
      expect(first).toMatch(/^[a-z0-9]+-[a-z0-9]{8}$/)
    } finally {
      vi.unstubAllGlobals()
    }
  })

  it('TST-008 pads the suffix when random returns 0', () => {
    vi.stubGlobal('crypto', {})
    try {
      expect(newExpenseId({ now: () => 1, random: () => 0 })).toBe('1-00000000')
    } finally {
      vi.unstubAllGlobals()
    }
  })
})
