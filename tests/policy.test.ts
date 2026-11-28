import { readFileSync } from 'node:fs'
import { dirname, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import { describe, expect, it } from 'vitest'

// Static policy checks — no runtime, no DOM. They guard the module boundaries
// recorded in design.md (Architecture Overview) and DEC-010.
const here = dirname(fileURLToPath(import.meta.url))
const readSource = (file: string) => readFileSync(resolve(here, '..', 'src', file), 'utf8')

// TST-030 — the framework-free domain modules never reach into React or the DOM.
describe('TST-030 domain modules stay framework-free', () => {
  it.each(['expense.ts', 'money.ts', 'id.ts'])(
    '%s does not import React and does not touch window/document/localStorage',
    (file) => {
      const code = readSource(file)

      expect(code).not.toMatch(/from\s+['"]react/)
      expect(code).not.toMatch(/\b(window|document|localStorage)\b/)
    },
  )
})

// TST-031 — the UI uses the outcome-returning storage functions, never the
// throwing v0.1 wrappers (DEC-010, DES-002).
describe('TST-031 UI uses the safe storage functions', () => {
  it.each(['pages/Home.tsx', 'pages/AddExpense.tsx', 'ExpenseForm.tsx'])(
    '%s does not import loadExpenses/saveExpenses',
    (file) => {
      const code = readSource(file)

      expect(code).not.toMatch(/\b(loadExpenses|saveExpenses)\b/)
    },
  )
})
