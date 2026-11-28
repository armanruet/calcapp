---
gse:
  type: design
  sprint: 1
  branch: gse/sprint-01/integration
  traces:
    derives_from: [PLN-001]
    implements: [REQ-001, REQ-002, REQ-003, REQ-101, REQ-102]
    tested_by: []
    decided_by: [DEC-007, DEC-008, DEC-009, DEC-010]
  status: approved
  created: "2026-11-28"
  updated: "2026-11-28"
---

# Design Decisions — Sprint 1

## Architecture Overview

The sprint touches the **add-expense path only**: form → validation → storage → dashboard.
No routing change, no new dependency, no styling.

Three framework-free modules already carry the logic (`src/expense.ts`, `src/money.ts`,
`src/storage.ts`); React appears only in `src/pages/` and `src/ExpenseForm.tsx`. The
sprint keeps that boundary: every new rule (date validation, id generation, storage
outcome) lands in a framework-free module and is tested without a DOM.

```
  ExpenseForm (React)          AddExpense (React)           Home (React)
        |                            |                         |
        |  validateExpense           |  newExpenseId            |  tryLoadExpenses
        v                            v                         v
  expense.ts (domain)  <----  id.ts (domain)          storage.ts (browser boundary)
        ^                                                      |
        |______________________ isCategory() __________________|
```

Dependency direction is volatile → stable (React → boundary → domain). No component
imports another component; no domain module imports React or `localStorage`.

## Design Decisions

### DES-001 — Date validation is trim → shape → calendar round-trip

- **Context:** REQ-001. v0.1 trims only to test emptiness and returns the untrimmed string; any non-empty value passes.
- **Options Considered:**
  1. Shape-only regex — cheapest; accepts `2026-02-30`, which the month total silently ignores.
  2. Regex + calendar round-trip via `Date.UTC` and component comparison — no dependency, no timezone drift.
  3. `new Date(value)` + `isNaN` — timezone- and locale-dependent; `new Date('2026-02-30')` rolls over silently.
- **Decision:** Option 2, in a new exported helper `parseExpenseDate`, called by `validateExpense` after the amount and category checks.
- **Rationale:** It is the only option that rejects impossible dates (DEC-007) without adding a dependency and without depending on the host timezone.
- **Trade-offs:** ~12 lines instead of 1. The `ValidationResult` union is unchanged, so `ExpenseForm` needs no change for this requirement.
- **Implements:** REQ-001
- **Status:** accepted

### DES-002 — The storage boundary returns outcomes; v0.1 signatures survive as wrappers

- **Context:** REQ-002 needs a failure the UI can render; REQ-102 forbids weakening the existing suite, which calls `loadExpenses()` and expects an array.
- **Options Considered:**
  1. Change `loadExpenses`/`saveExpenses` to result unions everywhere — 8+ existing tests rewritten, high risk of weakening them.
  2. Additive: `tryLoadExpenses`/`trySaveExpenses` return outcomes; the old functions become thin wrappers.
  3. Throw a custom error class and `try/catch` in components — pushes boundary handling into React.
- **Decision:** Option 2.
- **Rationale:** Additive change keeps every existing contract intact and puts the decision (what to show) in the component, not in the storage module.
- **Trade-offs:** Two ways to call storage. Rule for PRODUCE and REVIEW: **UI code must use the `try*` functions; the wrappers exist for the existing tests only.**
- **Security amendment (DS-01, DS-03):** `isStoredExpense` also calls `parseExpenseDate` (stored data is re-validated with the same rule as user input) and bounds `date` to 10 and `id` to 64 characters. When a read drops ≥ 1 row, the raw blob is copied to `calcapp.expenses.rejected` before the first later write, so a rejected history is never destroyed silently.
- **Implements:** REQ-001, REQ-002, REQ-102
- **Status:** accepted

### DES-003 — One id factory with injected clock and randomness

- **Context:** REQ-003 and RVW-6 — `crypto.randomUUID()` is undefined outside a secure context.
- **Options Considered:**
  1. Fallback inline in `AddExpense` — untestable without a DOM.
  2. New framework-free `src/id.ts` exporting `newExpenseId({ now, random })`.
  3. Persisted counter in `localStorage`.
- **Decision:** Option 2; `crypto.randomUUID()` when present, else `Date.now().toString(36) + '-' + 8 base-36 chars` from `Math.random`.
- **Rationale:** Injectable `now`/`random` make the fallback deterministic in tests; the module is trivially unit-testable (DEC-009).
- **Trade-offs:** Collision is probabilistic (~36^8) rather than guaranteed; acceptable while ids stay inside one browser.
- **Implements:** REQ-003
- **Status:** accepted

### DES-004 — The form learns about save failures through its `onAdd` return value

- **Context:** REQ-002 AC1 — the user must stay on `/add` with the typed values when a write fails.
- **Options Considered:**
  1. `onAdd` keeps returning `void`; `AddExpense` navigates only on success by catching internally → the form can never show the message.
  2. `onAdd` returns `SaveOutcome`; the form renders a fixed literal in `role="alert"` on failure and keeps its state.
  3. A second callback `onError` — two props for one event.
- **Decision:** Option 2.
- **Rationale:** One return value carries both outcomes; the form owns its own alert region (it already owns `error` state for validation).
- **Trade-offs:** `onAdd`'s type widens; `ExpenseForm`'s tests gain a new case. The message is a literal string, not user content — no escaping concern.
- **Implements:** REQ-002
- **Status:** accepted

### DES-005 — The dashboard distinguishes "read failed" from "empty", and memoises the derived list

- **Context:** REQ-002 AC2 and REQ-101 (1,000 rows, < 200 ms).
- **Options Considered:**
  1. Treat a read error as an empty list — indistinguishable from "no expenses yet", hides existing data (the RQ-03 defect).
  2. A distinct error state with `role="alert"` and no total; `useMemo` for the sorted list and the month total.
  3. Move the list into a virtualised table — a rendering library is out of scope (pinned stack).
- **Decision:** Option 2, with the copy fixed by the UX pass: `Could not read your expenses — your data is still in this browser. Open CalcApp in a normal window.` The **delete path uses `trySaveExpenses`** too, and on failure keeps the row listed with `Could not delete this expense — it is still listed.`
- **Rationale:** The error state is the requirement; memoisation is what keeps a 1,000-row re-render from re-sorting on every keystroke elsewhere.
- **Trade-offs:** Two early returns in `Home`; no pagination or virtualisation, so REQ-101's budget rests on a single sort + map pass. The total keeps no period label in this sprint (UX-04 deferred to REVIEW, because relabelling re-specifies an existing assertion).
- **Implements:** REQ-002, REQ-101
- **Status:** accepted

### DES-006 — Performance is measured by a dedicated jsdom test

- **Context:** REQ-101 needs an executable number (DEC-008).
- **Options Considered:**
  1. Measure inside `tests/Home.test.tsx` — mixes correctness and timing, makes the suite flaky.
  2. A separate `tests/perf.test.ts`: seed 1,000 rows, time the render with `performance.now()`, median of 5 runs, threshold 200 ms.
  3. Browser harness (Playwright) — new dependency, refused for this sprint.
- **Decision:** Option 2.
- **Rationale:** Isolation keeps the functional suite stable; the median dampens CI noise; the environment (jsdom, Node version, runner) is printed in the test report.
- **Trade-offs:** jsdom is not a browser — the number is a proxy, recorded as a risk in `plan.yaml`.
- **Implements:** REQ-101
- **Status:** accepted

## Component Diagram

```
C5 ExpenseForm ──uses──> C1 expense.ts (validateExpense, parseExpenseDate)
      ▲                        ▲
      │ onAdd                  │ isCategory
C4 AddExpense ──uses──> C3 id.ts (newExpenseId)
      │                       
      └──uses──> C2 storage.ts (trySaveExpenses, tryLoadExpenses)
                        ▲
C6 Home ──uses──────────┘   (tryLoadExpenses, trySaveExpenses for delete)
   └──uses──> money.ts (formatAmount, monthTotal)
```

| Component | Responsibility | Files | Requirements |
|---|---|---|---|
| C1 Validation core | amount → category → date rules; trimming; calendar validity | `src/expense.ts` | REQ-001 |
| C2 Storage boundary | read/write with outcomes; row filtering on read | `src/storage.ts` | REQ-002, REQ-102 |
| C3 Id factory | secure-context-free id generation | `src/id.ts` (new) | REQ-003 |
| C4 Add flow | compose id + save; navigate only on success | `src/pages/AddExpense.tsx` | REQ-002, REQ-003 |
| C5 Expense form | collect input, render validation and save alerts | `src/ExpenseForm.tsx` | REQ-001, REQ-002 |
| C6 Dashboard | load, sort, total, empty vs error state, delete | `src/pages/Home.tsx` | REQ-002, REQ-101 |

No circular dependency: C4 → C5 → C1, C4 → C2 → C1, C4 → C3, C6 → C2/C1(money), and no
domain module imports React or the DOM.

## Interface Contracts

### Interface: `parseExpenseDate` (C1 → C4/C5)

- **Contract:** `parseExpenseDate(value: string) -> { ok: true; date: string } | { ok: false; message: string }`
- **Input:** any string from the form (may carry spaces)
- **Output:** the **trimmed** date on success
- **Errors:** `{ ok: false, message: 'Date must be YYYY-MM-DD' }` for empty-after-trim, wrong shape, or impossible calendar date
- **Invariants:** a returned `date` always matches `^\d{4}-\d{2}-\d{2}$` and round-trips through `Date.UTC` unchanged; never throws; never consults the local timezone
- **Side effects:** none

### Interface: `validateExpense` (C1 → C5)

- **Contract:** `validateExpense(input: ExpenseInput) -> ValidationResult` (union unchanged from v0.1)
- **Order:** amount → category → date (regression: v0.1 reported only the first offending field)
- **Errors:** `{ ok: false, field, message }` for the first field that fails
- **Invariants:** on success, `value.date` is trimmed and calendar-valid
- **Side effects:** none

### Interface: `tryLoadExpenses` / `trySaveExpenses` (C2 → C4/C6)

- **Contract:**
  - `tryLoadExpenses() -> { ok: true; expenses: Expense[] } | { ok: false; reason: 'unavailable' | 'unreadable' }`
    (`unavailable` = a `getItem` exception; `unreadable` = the key holds something that is not a JSON array)
  - `trySaveExpenses(list: readonly ExpenseDraft[]) -> { ok: true } | { ok: false; reason: 'unavailable' }`
- **Output:** `expenses` is filtered — rows failing `isStoredExpense` are dropped, never thrown
- **Errors:** any exception from `getItem`/`setItem`/`JSON.parse` becomes `{ ok: false }`; a corrupt-JSON read stays `{ ok: true, expenses: [] }` (v0.1 contract)
- **Invariants:** never throws; a failed save leaves the stored value untouched
- **Side effects:** writes `calcapp.expenses`

### Interface: `loadExpenses` / `saveExpenses` (compatibility wrappers)

- **Contract:** v0.1 signatures (`-> Expense[]`, `-> void`); they delegate to the `try*` functions and **throw** `new Error('storage unavailable')` when the outcome is `{ ok: false }`
- **Consumer:** the existing test suite only (rule for PRODUCE: no new UI call site)

### Interface: `newExpenseId` (C3 → C4)

- **Contract:** `newExpenseId(deps?: { now?: () => number; random?: () => number }) -> string`
- **Output:** `crypto.randomUUID()` when available; otherwise `${now.toString(36)}-${8 base-36 chars}`
- **Invariants:** non-empty string; two calls in the same millisecond differ (random part); never throws when `crypto` is absent
- **Side effects:** none

### Interface: `ExpenseForm` props (C5)

- **Contract:** `onAdd: (draft: ExpenseDraft) => { ok: true } | { ok: false; reason: 'unavailable' }`
- **Behaviour:** on `{ ok: false }` render `role="alert"` with `Could not save this expense — nothing was lost, try again.`, keep the field values, do not navigate (navigation belongs to `AddExpense`). On a validation failure, **focus moves to the offending input** (UX-05: with no styling, the native focus ring is the only visible marker)

## Data Model

| Entity | Key fields | Rules |
|---|---|---|
| `Expense` | `amount: number`, `category: Category`, `date: string`, `id?: string` | amount finite > 0; category in the fixed list; date `YYYY-MM-DD` and a real calendar date; id, when present, a non-empty string |

Storage key unchanged: `calcapp.expenses`, an array of `Expense`. No migration: rows written
by v0.1 remain valid (an id-less draft is accepted on read, as today).

## Shared State

| Name | Scope (components) | Mechanism | Rationale | Traces |
|---|---|---|---|---|
| `expenses` | C4 AddExpense, C6 Home | `localStorage` key `calcapp.expenses`, read on mount; no in-memory store | One persisted list must be the single source of truth — otherwise the dashboard and the add flow diverge | REQ-002, REQ-101 |
| `save outcome` | C5 ExpenseForm ← C4 AddExpense | return value of `onAdd` | The alert and the "stay on the page" decision must agree on the same result | REQ-002 |

**Known limitation (accepted, deferred):** two open tabs do not sync — `Home` reads once on
mount. Cross-tab synchronisation (`storage` event) is out of scope for this sprint.

## Security Notes

_Design-layer security pass (Step 5.5 of `/gse:design`), OWASP Top 10 + CWE. Threat model: single user, no backend, no auth, no network, no secrets; the only untrusted input boundary is **stored data read back on every mount**._

| ID | Sev | Finding (CWE) | Disposition |
|---|---|---|---|
| DS-01 | MEDIUM | Stored rows validated weaker than form input (CWE-20/1284) — a poisoned `date` bypasses DES-001 | **Amended** in DES-002: `isStoredExpense` calls `parseExpenseDate`; `date` ≤ 10 chars, `id` ≤ 64 |
| DS-02 | MEDIUM | Unbounded store consumption (CWE-400) — up to ~5 MB / N-thousand rows, breaching REQ-101 | **Accepted with DEC-011** (deferred; a cap needs its own requirement) |
| DS-03 | MEDIUM | Silent destructive repair (CWE-703) — dropped rows rewritten without backup | **Amended** in DES-002: raw blob copied to `calcapp.expenses.rejected` before the first overwrite |
| DS-04 | LOW | Add path after a failed load can overwrite an unreadable-but-present store (CWE-693) | Inform: navigation only happens on a successful save; a failed load leaves the form usable. Re-check at REVIEW |
| DS-05 | LOW | `Math.random` id fallback can collide (CWE-338) — wrong-row delete risk, no authz depends on ids | Inform: 36^8 per millisecond; delete ignores rows without an id. Re-check if ids ever leave the browser |
| DS-06 | LOW | React escaping is the only XSS barrier (A05/CWE-1021) | Deferred to DEPLOY: add `Content-Security-Policy: script-src 'self'` and `X-Content-Type-Options: nosniff` at nginx |

**Positive controls confirmed:** strict date pattern + UTC round-trip; fixed literal strings in `role="alert"`; no `dangerouslySetInnerHTML`; ids used only as React keys and delete selectors; absence of authn/authz/CSRF/SQL-injection surface is by design, not a gap.

## Usability Follow-ups (from the preview UX pass)

| ID | Finding | Where it goes |
|---|---|---|
| UX-03 | A flat 1,000-row list with no search/filter makes rows hard to locate; ~2,000 tab stops for keyboard users | **TASK-008** in the pool (search/filter first, windowing second) |
| UX-04 | `Total: 42.50 €` has no period scope while the list shows every month | REVIEW (IMPL tier) — relabelling re-specifies an existing assertion |
| UX-08 | "try again" offers no durable path when the cause is persistent (quota, private window) | REVIEW — needs a cause-specific message policy |

## Inform-tier Decisions

Recorded at closure (Step 7) — accepted as-is:

1. The id helper lives in a **new `src/id.ts`** rather than being folded into `expense.ts` — keeps the validation module about validation.
2. `parseExpenseDate` is **exported from `expense.ts`** and reused by `storage.ts`, rather than creating a `date.ts` module — one more file would not pay for itself at this size.
3. The component diagram is **ASCII**, not Mermaid — the docs pipeline has no renderer.
4. The 200 ms threshold is timed **around the render call only**, excluding test setup and data seeding.
5. **No virtualisation or pagination** — one memoised sort + map pass, per REQ-101.
6. The three security amendments were **folded into DES-002** rather than opening new DES entries — they harden an existing boundary, they do not add one.