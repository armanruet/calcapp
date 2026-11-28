---
gse:
  type: test
  sprint: 1
  branch: gse/sprint-01/integration
  traces:
    derives_from: [PLN-001]
    implements: [REQ-001, REQ-002, REQ-003, REQ-101, REQ-102, DES-001, DES-002, DES-003, DES-004, DES-005, DES-006]
    decided_by: [DEC-007, DEC-008, DEC-009, DEC-010, DEC-012]
  status: draft
  created: "2026-11-28"
  updated: "2026-11-28"
---

# Test Definitions — Sprint 1

> ID convention: TST-001..TST-009 unit · TST-010..TST-019 integration ·
> TST-020..TST-029 E2E · TST-030..TST-039 policy · TST-040..TST-049 performance
> (the last range is added by this sprint; see the Notes).
> In this single-document form, each TST's `**Level:**` bullet is authoritative.

## Test Strategy

- **Domain:** web
- **Pyramid target (domain calibration):** Unit 50% / Integration 30% / E2E-Visual 15% / Policy 5%
- **Sprint 1 planned distribution:** Unit 9 / Integration 10 / Performance 1 / Policy 2 (22 TST)
- **Coverage target:** 60% (from `config.yaml → testing.coverage.minimum`)
- **Framework:** vitest 4 + @testing-library/react + jsdom (already installed; no `--setup` needed)
- **Runner:** `npm run test:run` (41 tests green at sprint start — the REQ-102 baseline)

### Derivation

- **Validation (acceptance) tests ← REQS acceptance criteria.** Every Given/When/Then in
  `reqs.md` becomes at least one TST with `traces.validates: [REQ-NNN]`. These answer "does
  the app do what the user asked?".
- **Verification tests ← DESIGN decisions.** Each DES rule becomes a TST with
  `traces.implements: [DES-NNN]`. These answer "is the code built correctly?".
- **Policy tests ← structural rules in `design.md` and `decisions.md`.** Static, no runtime.

### Inform-tier deviations from the domain pyramid

1. **E2E = 0 this sprint.** The domain target reserves ~15% for a browser harness, but the
   stack is pinned by `AGENTS.md` and DEC-008 explicitly refuses a new Playwright
   dependency in this one-day sprint. The full user journeys (form → storage → dashboard)
   are exercised as **integration** tests through the real router in jsdom instead — a
   weaker but dependency-free proxy. Revisit when UI work grows.
2. **Policy ≈ 10% (above the 5% baseline).** Justified by two explicit structural rules
   already recorded in `design.md` and DEC-010: the framework-free domain boundary and the
   "UI uses the `try*` storage functions only" rule. Both are cheap to enforce and both
   guard a documented regression trigger.
3. **Performance is a declared level** (TST-040) rather than folded into E2E — REQ-101 is
   owned by a dedicated `tests/perf.test.ts` (DES-006), not a browser run.

## Unit Tests

### TST-001 — parseExpenseDate trims surrounding spaces

- **Validates:** REQ-001 (AC4)
- **Implements:** DES-001
- **Component:** `src/expense.ts` (`parseExpenseDate`)
- **Given:** the raw value `" 2026-11-10 "` (leading and trailing spaces)
- **When:** `parseExpenseDate` is called
- **Then:** `{ ok: true, date: '2026-11-10' }` — the returned date is exactly 10 characters, trimmed
- **Edge cases:** tabs/newlines around the value; internal spaces (`"2026 11 10"`) are **not** normalised and must fail
- **Level:** unit

### TST-002 — parseExpenseDate rejects anything that is not YYYY-MM-DD

- **Validates:** REQ-001 (AC4)
- **Implements:** DES-001
- **Component:** `src/expense.ts` (`parseExpenseDate`)
- **Given:** `'yesterday'`, `'10/11/2026'`, `'2026-1-1'`, `''`, `'   '`
- **When:** `parseExpenseDate` is called
- **Then:** `{ ok: false, message: 'Date must be YYYY-MM-DD' }` for every input
- **Edge cases:** a 10-char string with the right shape but non-digits (`'abcd-ef-gh'`)
- **Level:** unit

### TST-003 — parseExpenseDate rejects impossible calendar dates

- **Validates:** REQ-001 (AC4)
- **Implements:** DES-001
- **Decided by:** DEC-007
- **Component:** `src/expense.ts` (`parseExpenseDate`)
- **Given:** `'2026-02-30'`, `'2026-13-01'`, `'2026-04-31'`, `'2025-02-29'`
- **When:** `parseExpenseDate` is called
- **Then:** `{ ok: false }` with the same message (shape-only validation is not enough)
- **Edge cases:** `'2024-02-29'` (real leap day) **accepted**; `'2026-02-29'` rejected
- **Level:** unit

### TST-004 — parseExpenseDate accepts every v0.1 shape unchanged and is timezone-independent

- **Validates:** REQ-001 (AC3)
- **Implements:** DES-001
- **Component:** `src/expense.ts` (`parseExpenseDate`)
- **Given:** `'2026-01-01'`, `'2026-11-10'`, `'2026-12-31'`
- **When:** `parseExpenseDate` is called
- **Then:** `ok: true` and `date === input` (no day shift)
- **Edge cases:** run the test under `TZ=America/Los_Angeles` and `TZ=Pacific/Kiritimati` — the result must not change (the UTC round-trip is the point)
- **Level:** unit

### TST-005 — validateExpense reports the date field and returns the trimmed date

- **Validates:** REQ-001 (AC4)
- **Implements:** DES-001
- **Component:** `src/expense.ts` (`validateExpense`)
- **Given:** a valid amount + category, with date `" 2026-11-10 "` / `''` / `'yesterday'`
- **When:** `validateExpense` is called
- **Then:** the spaced value succeeds with `value.date === '2026-11-10'`; the others fail with `field: 'date'`
- **Edge cases:** invalid amount **and** invalid date → the amount is reported first (order regression, v0.1 rule)
- **Level:** unit

### TST-006 — amount boundary rule

- **Validates:** — (v0.1 rule; no sprint-1 REQ covers the amount)
- **Implements:** `design.md ## Data Model` (amount finite > 0) — section anchor; the v0.1 amount rule has no DES- ID (TST-SPEC RVW-002a)
- **Component:** `src/expense.ts` (`validateExpense`)
- **Given:** amounts `0`, `0.01`, `-0.01`, `-1`, `'abc'`, `NaN`, `Infinity`
- **When:** `validateExpense` is called
- **Then:** `0.01` is accepted; `0`, `-0.01`, `-1`, `'abc'`, `NaN`, `Infinity` all fail on `field: 'amount'`
- **Edge cases:** a string amount `'0.01'` is normalised to the number `0.01`
- **Note:** `0` and `-1` are already asserted in `tests/expense.test.ts`; `0.01` and the non-finite cases are **new**.
- **Level:** unit

### TST-007 — newExpenseId prefers crypto.randomUUID

- **Validates:** REQ-003 (AC2)
- **Implements:** DES-003
- **Component:** `src/id.ts` (`newExpenseId`)
- **Given:** `crypto.randomUUID` is spied and returns a fixed value
- **When:** `newExpenseId()` is called
- **Then:** the returned id is exactly the value the spy returned
- **Edge cases:** the spy is called once per id
- **Level:** unit

### TST-008 — newExpenseId falls back when crypto is absent

- **Validates:** REQ-003 (AC1)
- **Implements:** DES-003
- **Decided by:** DEC-009
- **Component:** `src/id.ts` (`newExpenseId`)
- **Given:** `crypto.randomUUID` is `undefined`, with injected `now` and `random`
- **When:** `newExpenseId()` is called twice in the same millisecond
- **Then:** a non-empty string matching `^[a-z0-9]+-[a-z0-9]{8}$`; the two ids differ; the result is deterministic for fixed injected deps
- **Edge cases:** `crypto` entirely absent (not only `randomUUID`); `random()` returning `0` still yields 8 characters
- **Level:** unit

### TST-009 — the stored-row guard re-validates dates and bounds lengths

- **Validates:** — (verification of the DS-01 security amendment, not an acceptance criterion)
- **Implements:** DES-002 (DS-01)
- **Component:** `src/storage.ts` (`isStoredExpense`, via `tryLoadExpenses`)
- **Given:** a store holding rows with an impossible date (`'2026-02-30'`), a date longer than 10 chars, an id longer than 64 chars, an unknown category, a non-finite amount, and a valid id-less draft
- **When:** `tryLoadExpenses` is called
- **Then:** every invalid row is dropped and the valid rows (with and without an id) are kept
- **Edge cases:** a whitespace-only date is dropped; a valid leap day is kept
- **Level:** unit

## Integration Tests

### TST-010 — a spaced date is stored trimmed and counted in the month total

- **Validates:** REQ-001 (AC1)
- **Components:** `ExpenseForm` → `AddExpense` → `storage.ts` → `Home`
- **Scenario:** the end-to-end acceptance criterion for REQ-001 AC1
- **Setup:** memory router at `/add`; clock frozen with `vi.setSystemTime` to `2026-11-10`
- **Steps:**
  1. Enter amount `42.50`, category `Food`, date `" 2026-11-10 "`
  2. Click Add
- **Expected:** lands on `/`; the stored row has date exactly `"2026-11-10"`; `Total: 42.50 €` is shown
- **Teardown:** `tests/setup.ts` clears `localStorage`
- **Level:** integration

### TST-011 — an empty date is the only UI-reachable failure

- **Validates:** REQ-001 (AC2)
- **Components:** `ExpenseForm` (focus + `aria-invalid`)
- **Scenario:** a native `type="date"` control cannot produce a malformed value, so "empty" is the reachable case
- **Setup:** valid amount + category, date left empty
- **Steps:**
  1. Click Add
- **Expected:** nothing is stored; `aria-invalid="true"` on **Date only**; focus is on the date input; the message reads `Enter a date`
- **Teardown:** standard
- **Level:** integration

### TST-012 — a failed save keeps the user on the form with the typed values

- **Validates:** REQ-002 (AC1)
- **Implements:** DES-004
- **Components:** `ExpenseForm` ← `AddExpense` → `storage.ts`
- **Scenario:** `localStorage.setItem` throws (quota / private mode)
- **Setup:** `setItem` stubbed to throw; a valid form
- **Steps:**
  1. Click Add
- **Expected:** the URL stays `/add`; the amount, category and date keep their values; `role="alert"` reads `Could not save this expense — nothing was lost, try again.`; storage is unchanged
- **Teardown:** restore the stub
- **Level:** integration

### TST-013 — a read failure renders a distinct error state

- **Validates:** REQ-002 (AC2)
- **Implements:** DES-005
- **Components:** `Home` → `storage.ts`
- **Scenario:** `localStorage.getItem` throws
- **Setup:** `getItem` stubbed to throw
- **Steps:**
  1. Render the dashboard
- **Expected:** `role="alert"` with `Could not read your expenses — your data is still in this browser. Open CalcApp in a normal window.`; no rows; **no total**; the `No expenses yet` state is absent
- **Teardown:** restore the stub
- **Level:** integration

### TST-014 — a present-but-unreadable store is not shown as empty

- **Validates:** REQ-002 (AC2)
- **Implements:** DES-005
- **Decided by:** DEC-012 (UX-02)
- **Components:** `Home` → `storage.ts`
- **Scenario:** the key holds invalid JSON, or valid JSON that is not an array
- **Setup:** `localStorage.setItem(STORAGE_KEY, '{"amount":')` / `'"hello"'`
- **Steps:**
  1. Render the dashboard
- **Expected:** the same error state as TST-013; **not** the genuine empty state; no fabricated `0.00 €`
- **Teardown:** standard
- **Level:** integration

### TST-015 — a normal save stores exactly one expense and returns to the dashboard

- **Validates:** REQ-002 (AC3)
- **Components:** the full add flow (regression of v0.1 behaviour)
- **Setup:** working storage
- **Steps:**
  1. Fill a valid form and click Add
- **Expected:** exactly one expense is stored; the app lands on `/` with it listed
- **Teardown:** standard
- **Level:** integration

### TST-016 — a failed delete keeps the row listed

- **Validates:** REQ-002 (AC4)
- **Implements:** DES-005
- **Decided by:** DEC-012 (UX-07)
- **Components:** `Home` (delete path)
- **Setup:** two stored rows; `window.confirm` returns `true`; `setItem` stubbed to throw
- **Steps:**
  1. Click Delete on one row
- **Expected:** the row stays listed; the total is unchanged; `role="alert"` reads `Could not delete this expense — it is still listed.`; storage is unchanged
- **Teardown:** restore the stub
- **Level:** integration

### TST-017 — adding an expense works without crypto.randomUUID

- **Validates:** REQ-003 (AC1)
- **Components:** `AddExpense` → `id.ts` → `storage.ts`
- **Scenario:** the older-browser / non-secure-context case (RVW-6)
- **Setup:** `window.crypto.randomUUID` deleted for the duration of the test
- **Steps:**
  1. Submit a valid expense
  2. Read storage; submit a second valid expense
  3. Re-read storage after a remount
- **Expected:** each add stores exactly one row with a non-empty string `id`; the two ids differ and stay distinct after re-reading; the app navigates to `/`
- **Teardown:** restore `crypto.randomUUID`
- **Level:** integration

### TST-018 — dropped rows are backed up before the first later write

- **Validates:** — (verification of the DS-03 security amendment, not an acceptance criterion)
- **Implements:** DES-002 (DS-03)
- **Components:** `storage.ts` (read guard + write path)
- **Scenario:** a read drops ≥ 1 row; the raw blob must survive in `calcapp.expenses.rejected`
- **Setup:** a store of 3 rows where 1 is invalid
- **Steps:**
  1. Call `tryLoadExpenses`
  2. Perform a later write (save or delete)
- **Expected:** `calcapp.expenses.rejected` holds the original raw blob (byte-for-byte), written before the overwrite
- **Teardown:** standard
- **Level:** integration

### TST-019 — the stored id is exactly the value crypto.randomUUID returned

- **Validates:** REQ-003 (AC2)
- **Components:** `AddExpense` → `id.ts` → `storage.ts`
- **Scenario:** the crypto-present end-to-end path (added after TST-SPEC RVW-001)
- **Setup:** `crypto.randomUUID` spied to return a fixed value; working storage
- **Steps:**
  1. Submit a valid expense
- **Expected:** the stored row's `id` equals the spy value exactly; the app navigates to `/`
- **Teardown:** restore the spy
- **Level:** integration

## Performance Tests

### TST-040 — 1,000 expenses render in under 200 ms

- **Validates:** REQ-101 (AC1, AC2)
- **Implements:** DES-006
- **Decided by:** DEC-008
- **Component:** `Home` (sorted list + month total), in a dedicated `tests/perf.test.ts`
- **Given:** 1,000 expenses seeded in `localStorage` under `calcapp.expenses`
- **When:** the dashboard renders, measured with `performance.now()` around the render call only (setup and seeding excluded), repeated 5 times
- **Then:** all 1,000 rows are present and the **median** elapsed time is `< 200 ms`
- **Edge cases:** the report prints the environment (jsdom, Node version, vitest version) because jsdom is a proxy, not a browser
- **Level:** performance

## Policy Tests

> Enforce structural rules on the codebase via static analysis (no runtime).
> Derived from `design.md` (Architecture Overview) and DEC-010. Tool: the project's existing
> ESLint 9 flat config (`no-restricted-imports` / `no-restricted-globals`) — no new dependency.

### TST-030 — domain modules stay framework-free

- **Enforces:** `src/expense.ts`, `src/money.ts` and `src/id.ts` must not import `react`/`react-router`, and must not reference `window`, `document` or `localStorage`
- **Source:** `design.md ## Architecture Overview` ("no domain module imports React or `localStorage`") + DEC-010
- **Tool:** ESLint `no-restricted-imports` + `no-restricted-globals` (overrides scoped to those files)
- **Traces:**
  - enforces: [DEC-010, design.md#Architecture-Overview]
- **Level:** policy

### TST-031 — UI code uses the `try*` storage functions only

- **Enforces:** files under `src/pages/**` and `src/ExpenseForm.tsx` must not import `loadExpenses` / `saveExpenses` (the throwing v0.1 wrappers); they import `tryLoadExpenses` / `trySaveExpenses`
- **Source:** DEC-010 ("the wrappers exist for the existing tests only") + `design.md ### DES-002` rule for PRODUCE and REVIEW
- **Tool:** ESLint `no-restricted-imports` (named-import restriction, overrides scoped to the UI files)
- **Traces:**
  - enforces: [DEC-010, DES-002]
- **Level:** policy

## Test Data

| Dataset              | Purpose                                                     | Location                                   |
|----------------------|-------------------------------------------------------------|--------------------------------------------|
| valid drafts         | happy paths across levels                                   | inline fixtures per test                   |
| spaced / impossible dates | REQ-001 boundary and calendar rules                    | inline fixtures                            |
| wrong-shape JSON     | REQ-002 read-guard cases (`'{}'`, `'"hello"'`, `'42'`, `'null'`) | inline, via `STORAGE_KEY`              |
| throwing storage     | REQ-002 save/read/delete failures                           | `vi.spyOn(Storage.prototype, …)`           |
| 1,000-row seed       | REQ-101 performance measurement                             | generated in `tests/perf.test.ts`          |
| rejected-blob store  | DS-03 backup-before-overwrite                               | inline, via `STORAGE_KEY`                  |

## Coverage Map

| Requirement | Unit                | Integration    | Performance | Policy         | Risk Level |
|-------------|---------------------|----------------|-------------|----------------|------------|
| REQ-001     | TST-001..006        | TST-010, TST-011 | —         | —              | high       |
| REQ-002     | —                   | TST-012..016, TST-018 | —     | —              | high       |
| REQ-003     | TST-007, TST-008    | TST-017, TST-019 | —         | —              | medium     |
| REQ-101     | —                   | —              | TST-040     | —              | high       |
| REQ-102     | existing 41 tests (regression baseline) | — | —    | TST-030, TST-031 | medium  |

**Requirements coverage plan:** all five `must` REQs have at least one planned TST (100% of
`must`). REQ-102's verification is the existing suite plus the two policy tests.

## Notes

- **Environment:** jsdom (Vitest 4.0.18, Node ≥ 20.19); `tests/setup.ts` clears `localStorage`
  and restores mocks after every test. REQ-101's jsdom number is a proxy for a browser figure
  (DEC-008); the report prints the environment.
- **ATDD link:** with `testing.strategy: auto`, the acceptance tests of each code TASK are
  written and seen failing **before** the code, on the task branch (`/gse:produce` Step 3.1).
  The TSTs above are the declared specifications; their executable form lands in
  `tests/` during PRODUCE. TST-NNN appears in the test name or a comment so the
  deterministic TST-implementation check (spec §6.5) can match declaration to implementation.
- **Strategy review pass (`[STRATEGY]`, spec §6.5):** **not triggered** — the domain is not
  security-sensitive, `complexity.budget_per_sprint` is 10 (not > 15), and no `--review-strategy`
  / `--deep-review` flag was passed. The strategy is trusted as drafted.
- **Dependency audit (`npm audit`, 2026-11-28):** 2 critical, 8 moderate — all in dev-only
  packages (`vitest`, `@vitest/coverage-v8`); already recorded in DEC-005 and scoped by pool
  TASK-007. Not in the shipped bundle. No new action from TESTS.
- **Existing-suite contract (REQ-102 / `AGENTS.md` rule 2):** the 41 tests passing at sprint
  start must still pass; no assertion is weakened or deleted. A test may change only if the
  behaviour legitimately changed, with a strengthened or re-specified assertion recorded in
  the task's commit message.
- **TST ownership (coach, activity closure):** TST-040 is owned by this **TESTS** activity
  (DEC-006 — REQ-101 carries no backlog TASK). TST-030 / TST-031 are materialized once during
  PRODUCE as a small test-and-config addition (ESLint flat-config overrides +
  `tests/policy.test.ts`) — no product code; recorded as an Inform-tier decision. Every other
  TST is materialized by the task that owns its REQ (TASK-001 → REQ-001, TASK-002 → REQ-002,
  TASK-003 → REQ-003).
- **Risk-based priority:** REQ-001 and REQ-002 are `must` + security-adjacent (untrusted
  stored data re-validated on read, DS-01) → comprehensive coverage (unit + integration).
  REQ-003 is `must` but lower risk (no authz depends on ids, DS-05) → unit + one integration.
