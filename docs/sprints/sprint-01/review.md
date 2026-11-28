---
gse:
  type: review
  sprint: 1
  branch: gse/sprint-01/integration
  traces:
    implements: []
  status: draft
  created: "2026-11-28"
  updated: "2026-11-28"
---

# Review — Sprint 1

## Summary

| Severity | Count | Resolved | Remaining |
|----------|-------|----------|-----------|
| CRITICAL | 0     | 0        | 0         |
| HIGH     | 0     | 0        | 0         |
| MEDIUM   | 1     | 1        | 0         |
| LOW      | 3     | 2        | 1         |
| **Total**| 4     | 3        | 1         |

_No HIGH findings → `/gse:produce` is **not** blocked (spec §6.5, TST-SPEC tier)._

## TST-SPEC review pass (spec §6.5 — `[TST-SPEC]`)

_Auto-triggered because ≥ 20 TST- artefacts were drafted (22). Reviewer: `test-strategist`.
Sources reviewed: `test-strategy.md`, `reqs.md`, `design.md`, `.gse/decisions.md`, `tests/`.
The `[STRATEGY]` tier did not trigger (domain not security-sensitive, budget 10 ≤ 15, no flag)._

### RVW-001 [MEDIUM] [TST-SPEC] — TST-007 did not exercise REQ-003 AC2 end-to-end

- **Status:** resolved (strategy amended)
- **Location:** `test-strategy.md §TST-007`
- **Detail:** TST-007 declared "Validates: REQ-003 (AC2)" but only called `newExpenseId()` at
  unit level. AC2 is an integration assertion ("the stored id is exactly the value the spy
  returned"); the end-to-end crypto-present path was materialized nowhere (TST-017 deletes
  `crypto.randomUUID`, TST-015 does not assert the id value).
- **Coverage impact:** REQ-003 AC2 (`must`) had no integration-level assertion.
- **Resolution:** added **TST-019** (integration) for REQ-003 AC2; TST-007 kept as the
  unit-level check of the same criterion. Coverage map updated.

### RVW-002 [LOW] [TST-SPEC] — trace coherence and AC over-attribution

- **Status:** resolved (strategy amended)
- **Location:** `test-strategy.md §TST-005`, `§TST-006`, `§TST-009`, `§TST-018`
- **Detail:** (a) TST-006 pointed `implements` at an unnumbered `design.md ## Data Model`
  anchor — no DES- ID exists for the v0.1 amount rule; (b) TST-006 mis-attributed the amount
  rule to REQ-001 (whose ACs are date-scoped); (c) TST-005 claimed AC3, which TST-004 covers;
  TST-009 / TST-018 claimed REQ-002 AC2 but verify the DS-01 / DS-03 security amendments.
- **Resolution:** TST-005 → AC4 only; TST-006 → `validates: —` + section-anchor note;
  TST-009 / TST-018 → re-labelled as verification tests (`implements: DES-002`).
- **Remaining:** the section-anchor trace on TST-006 and TST-030 cannot be resolved by ID
  (the referenced sections carry no DES- ID) — accepted, LOW.

### RVW-003 [LOW] [TST-COVERAGE] — 0 of 22 declared TSTs implemented (expected)

- **Status:** accepted (expected at strategy time — no action)
- **Location:** `tests/` (7 files, 41 tests), `src/**/__tests__/`
- **Detail:** the deterministic cross-check finds no `TST-NNN` string in the test tree. This
  is the expected state: `testing.strategy: auto` (ATDD) materializes each acceptance test on
  the task branch at `/gse:produce` Step 3.1, and no task has been produced yet.
- **Coverage impact:** none at this tier — the strategy is a specification, not evidence.
- **Action:** re-run this cross-check at REVIEW (`[IMPL]` tier) once the three task branches
  are merged, where a non-zero match is required. PRODUCE must name each executable test after
  its TST-NNN (stated in `test-strategy.md` Notes).

## Findings raised during PRODUCE

### RVW-004 [LOW] [TST-SPEC] — TST-010's spaced-date scenario is not UI-reachable

- **Status:** resolved (test re-specified; wording to be reconciled at REVIEW)
- **Location:** `test-strategy.md §TST-010`
- **Detail:** REQ-001 AC1 says the date *field* holds `" 2026-11-10 "`, but the control is a
  native `type="date"`, which cannot hold surrounding spaces (the same limitation REQ-001 AC2
  acknowledges). The scenario is therefore not reachable through the DOM.
- **Resolution:** the executable test asserts the reachable path (a submitted date is stored
  and counted in the month total); the trim rule itself stays at unit level (TST-001, TST-005),
  exactly as REQ-001 AC4 states.
- **Remaining:** the `test-strategy.md` wording for TST-010 still says "spaced date"; reconcile
  it at REVIEW (strategy-tier edit, not a produce-time change).

## PRODUCE summary (TASK-001..003 + test infrastructure)

- **TASK-001** (REQ-001): `parseExpenseDate` (trim → shape → calendar round-trip) + focus
  management. 41 → 64 tests.
- **TASK-002** (REQ-002): `tryLoadExpenses`/`trySaveExpenses` outcomes, distinct dashboard
  read-error state, guarded delete, rejected-blob backup. 64 → 72 tests.
- **TASK-003** (REQ-003): `src/id.ts` fallback id. 72 → 78 tests.
- **Test infrastructure** (no owning TASK): TST-006 (amount boundary), TST-030/031 (policy),
  TST-040 (performance, median 44.1 ms < 200 ms). 78 → 93 tests.
- **Re-specified existing tests** (REQ-102 AC2, recorded in commit bodies): storage non-list
  JSON → `unreadable`; ExpenseForm mocks → widened `onAdd`; `Date is required` → `Enter a date`.
- **Deterministic TST cross-check:** 22/22 declared TSTs implemented.
