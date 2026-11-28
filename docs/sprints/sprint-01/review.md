---
gse:
  type: review
  sprint: 1
  branch: gse/sprint-01/integration
  traces:
    implements: [TASK-001, TASK-002, TASK-003]
  status: draft
  created: "2026-11-28"
  updated: "2026-11-28"
---

# Review — Sprint 1

**Review execution: isolated** (six perspectives as sub-agents; devil's advocate in a separate fresh context).

## Summary

| Severity | Count | Resolved | Refused | Remaining |
|----------|-------|----------|---------|-----------|
| CRITICAL | 0     | 0        | 0       | 0         |
| HIGH     | 1     | 0        | 0       | 1         |
| MEDIUM   | 8     | 1        | 1       | 6         |
| LOW      | 19    | 3        | 0       | 16        |
| **Total**| 28    | 4        | 1       | 23        |

_No CRITICAL. One HIGH is open (RVW-005) → `/gse:produce` and DELIVER are blocked until FIX or an explicit acceptance DEC._

## TST-SPEC review pass (spec §6.5 — `[TST-SPEC]`)

_Auto-triggered during `/gse:tests` because ≥ 20 TST- artefacts were drafted (22). Reviewer: `test-strategist`._

### RVW-001 [MEDIUM] [TST-SPEC] — TST-007 did not exercise REQ-003 AC2 end-to-end

- **Status:** resolved (TST-019 added; TST-007 kept as the unit-level check).

### RVW-002 [LOW] [TST-SPEC] — trace coherence and AC over-attribution

- **Status:** resolved (TST-005 → AC4 only; TST-006 / TST-009 / TST-018 re-labelled).

### RVW-003 [LOW] [TST-COVERAGE] — 0 of 22 declared TSTs implemented at strategy time

- **Status:** accepted (expected under ATDD); re-run at REVIEW — now 22/22 implemented.

## Findings raised during PRODUCE

### RVW-004 [LOW] [TST-SPEC] — TST-010's spaced-date scenario is not UI-reachable

- **Status:** resolved (test re-specified to the reachable path; trim stays unit-level).

## Standard review — six perspectives (Step 2)

_Diff reviewed: `main...gse/sprint-01/integration` (14 files, +718/−45). Test evidence: 93/93 pass, lint clean (Step 0)._

### RVW-005 [HIGH] — Invalid JSON renders the genuine empty state with a fabricated total

- **Severity:** HIGH
- **Perspectives:** requirements-analyst, architect, code-reviewer, security-auditor, devil-advocate (RVW-D2 — the design contract codifies the contradiction and passed the DESIGN Gate unchallenged: complaisance)
- **Location:** `src/storage.ts` (`tryLoadExpenses`, JSON.parse catch) · `reqs.md` REQ-002 AC2 · `design.md` interface contract
- **Finding:** REQ-002 AC2 (amended by DEC-012 / UX-02) requires a present-but-unreadable store — it names **invalid JSON** — to render the distinct `role="alert"` error state with **no fabricated total**. `tryLoadExpenses` maps a parse failure to `{ ok: true, expenses: [] }`, so `Home` renders `No expenses yet` and `Total: 0.00 €`. Only the valid-non-array case is routed to `unreadable`. `design.md`'s interface contract is self-contradictory here ("any exception from … `JSON.parse` becomes `{ ok: false }`; a corrupt-JSON read stays `{ ok: true, expenses: [] }`"), and TST-014 declares both scenarios but the shipped tests exercise only the non-array one.
- **Suggestion:** make a parse failure return `{ ok: false, reason: 'unreadable' }` (and back up the raw blob), re-specifying the v0.1 test per REQ-102 AC2; or amend REQ-002 AC2 to carve out invalid JSON. Remove the contradictory contract sentence either way.
- **Task:** TASK-002
- **Status:** open

### RVW-006 [MEDIUM] — The add flow overwrites an unreadable store with no backup

- **Severity:** MEDIUM
- **Perspectives:** code-reviewer, architect, security-auditor
- **Location:** `src/pages/AddExpense.tsx` (`handleAdd`) · `src/storage.ts` (`backupRejected`) · DS-03 / DS-04
- **Finding:** on a failed read, `const existing = loaded.ok ? loaded.expenses : []` degrades to an empty base and the next line saves `[new expense]`, replacing the stored blob. `backupRejected` only fires when a successful parse *drops rows*, so the `unreadable` blob is destroyed with no copy — the DS-03 guarantee ("a rejected history is never destroyed silently by the next write") does not hold, and DS-04 (flagged "Re-check at REVIEW") is confirmed still present.
- **Suggestion:** on `{ ok: false }` from `tryLoadExpenses`, do not write over the store — return `{ ok: false }` to the form (or back up the raw blob first).
- **Task:** TASK-002
- **Status:** open

### RVW-007 [MEDIUM] — reqs.md traceability matrix is stale and a requirement question shipped unresolved

- **Severity:** MEDIUM
- **Perspectives:** requirements-analyst
- **Location:** `docs/sprints/sprint-01/reqs.md` (Traceability Matrix; each REQ's `tested_by (—)`; REQ-002 open question)
- **Finding:** every matrix row reads "— / draft" and every REQ says `tested_by (—)`, although `design.md` and `test-strategy.md` carry the links. The requirements artefact is the traceability root (P6) and no longer reflects the sprint. REQ-002's open technical question ("`role="alert"` enough, or auto-retry once? → Gate before PRODUCE") carries no OQ id and no recorded resolution.
- **Suggestion:** populate Design/Tests/Status from the coverage map, set `tested_by`, and record a resolution (OQ/DEC) for REQ-002's question.
- **Task:** TASK-001..003
- **Status:** open

### RVW-008 [MEDIUM] [IMPL] — TST-004 claims timezone-independence but never runs under a non-UTC zone

- **Severity:** MEDIUM
- **Perspectives:** test-strategist
- **Location:** `tests/expense.test.ts` (TST-004)
- **Finding:** TST-004 is declared "timezone-independent" and its edge case is to run under a negative-offset zone, but it only asserts same-input→same-output in the ambient zone (UTC on CI). A mixed UTC/local regression would pass in UTC and fail elsewhere — the test cannot detect it, so its name overstates what it proves.
- **Suggestion:** add a TZ matrix (at least one negative-offset zone), or inject the clock, or drop the claim.
- **Task:** TASK-001
- **Status:** open

### RVW-009 [MEDIUM] — The validation error's reason is not associated with the field it marks

- **Severity:** MEDIUM
- **Perspectives:** ux-advocate
- **Location:** `src/ExpenseForm.tsx` (message / `focusField` / `ariaInvalid`)
- **Finding:** the reason is carried only by a top-of-form `role="alert"`; the offending control gets `aria-invalid="true"` but no `aria-describedby`. The alert is inserted and focus moved in the same commit, so the two announcements race; a user returning to the field hears "invalid entry" with no reason, and there is no styling to connect the text to the field.
- **Suggestion:** give the message an `id` and set `aria-describedby` on the offending control.
- **Task:** TASK-001
- **Status:** open

### RVW-010 [LOW] — The read guard does not enforce id uniqueness

- **Perspectives:** security-auditor · **Location:** `src/storage.ts` (`isStoredExpense`) · `src/pages/Home.tsx` (delete, `key`)
- **Finding:** a poisoned blob with two rows sharing an id passes the guard; delete then removes every matching row and React receives duplicate keys — one confirmed delete silently drops several rows.
- **Suggestion:** drop (and back up) duplicate ids on read, or key delete on a per-row unique value.
- **Task:** TASK-002 · **Status:** open

### RVW-011 [LOW] — Home keeps a one-shot read in `useState` and derives a second state from it

- **Perspectives:** code-reviewer · **Location:** `src/pages/Home.tsx`
- **Finding:** `const [loaded] = useState(() => tryLoadExpenses())` occupies a state slot for a value that never changes (setter discarded), then `expenses` is initialised from it — two cells for one read, and the setter-less form reads as if `loaded` were meant to update.
- **Suggestion:** use a `useRef`, or a single lazy state carrying the outcome.
- **Task:** TASK-002 · **Status:** open

### RVW-012 [LOW] — Untraced new behaviour: rejected-blob backup and stored-row hardening

- **Perspectives:** requirements-analyst · **Location:** `src/storage.ts` (`REJECTED_KEY` / `backupRejected`, `isStoredExpense`)
- **Finding:** a second persisted key, date re-validation on read and id/date length bounds are added with no REQ acceptance criterion — they trace only to design security amendments (DS-01/DS-03), which trace to no requirement. Defensible hardening, but observable behaviour outside the stated scope.
- **Suggestion:** capture it as a DEC (or a REQ-002 acceptance criterion).
- **Task:** TASK-002 · **Status:** open

### RVW-013 [LOW] — REQ-002 AC1's "URL stays /add" is asserted indirectly

- **Perspectives:** requirements-analyst · **Location:** `tests/AddExpense.test.tsx` (TST-012)
- **Finding:** AC1 requires the URL to stay `/add`; the test asserts the "Add Expense" heading instead. The behaviour is correct, but the assertion does not bind to the criterion.
- **Suggestion:** assert the router location.
- **Task:** TASK-002 · **Status:** open

### RVW-014 [LOW] — Policy enforcement is weaker than declared

- **Perspectives:** architect · **Location:** `tests/policy.test.ts` · `test-strategy.md` TST-030/031 · `eslint.config.js`
- **Finding:** the strategy declares ESLint `no-restricted-imports`/`no-restricted-globals` overrides; `eslint.config.js` has none. Enforcement exists only as a source-text regex in a Vitest test, which misses side-effect/dynamic imports and can false-positive on comments/strings. Correct for the three listed files today; an enforcement-strength gap, not a live violation.
- **Suggestion:** add the ESLint overrides as declared, or update the strategy to state the text-scan mechanism.
- **Task:** TASK-002 · **Status:** open

### RVW-015 [LOW] — The documented dependency graph omits the new C5 → C2 edge

- **Perspectives:** architect · **Location:** `src/ExpenseForm.tsx` · `design.md` Component Diagram
- **Finding:** `ExpenseForm` now imports `SaveOutcome` from `./storage`, adding a type-only edge absent from the diagram and the "no circular dependency" enumeration. Directionally sound, but the documented graph and the `onAdd` contract wording no longer match the code.
- **Suggestion:** update the diagram/enumeration; align the `onAdd` contract with `SaveOutcome`.
- **Task:** TASK-002 · **Status:** open

### RVW-016 [LOW] [IMPL] — The ExpenseForm unit suite never exercises the save-failure branch

- **Perspectives:** test-strategist · **Location:** `tests/ExpenseForm.test.tsx`
- **Finding:** the re-specified mocks always return `{ ok: true }`, so the `saveFailed` state and its alert are exercised only through the integration test (TST-012); the unit contract is not asserted where the logic lives.
- **Suggestion:** add one unit case returning `{ ok: false }` and assert the alert + retained values.
- **Task:** TASK-002 · **Status:** open

### RVW-017 [LOW] [IMPL] — TST-008's "crypto entirely absent" edge case is not covered

- **Perspectives:** test-strategist · **Location:** `tests/id.test.ts`
- **Finding:** the fallback tests stub `crypto` to `{}`; the `cryptoApi && …` undefined branch is never exercised.
- **Suggestion:** add a case stubbing `crypto` to `undefined`.
- **Task:** TASK-003 · **Status:** open

### RVW-018 [LOW] [IMPL] — Home's delete path for an id-less stored row is untested

- **Perspectives:** test-strategist · **Location:** `src/pages/Home.tsx` (delete early-return)
- **Finding:** the read guard keeps id-less drafts, so Home can render a row whose Delete handler returns early; no test seeds one.
- **Suggestion:** seed an id-less row and assert delete neither throws nor changes storage.
- **Task:** TASK-002 · **Status:** open

### RVW-019 [LOW] [IMPL] — No coverage evidence; the declared 60% floor is unverified

- **Perspectives:** test-strategist · **Location:** `test-strategy.md` · `docs/sprints/sprint-01/test-reports/`
- **Finding:** the strategy declares 60% coverage, but no sprint coverage artefact exists and `vite.config.ts` sets no thresholds, so nothing enforces or records the floor.
- **Suggestion:** run `npm run test:coverage` at the project root, store the summary under `test-reports/`, optionally wire thresholds.
- **Task:** TASK-001 · **Status:** open

### RVW-020 [LOW] — Amount error copy is misleading for an empty field

- **Perspectives:** ux-advocate · **Location:** `src/expense.ts`
- **Finding:** an empty amount yields "Amount must be a positive number" — the field is empty, not non-positive, and it is the first message on a blank submit. UX-06 amended the date copy for exactly this reason.
- **Suggestion:** "Enter an amount" for the empty case.
- **Task:** TASK-001 · **Status:** open

### RVW-021 [LOW] — The dashboard read-error alert is present at first render

- **Perspectives:** ux-advocate · **Location:** `src/pages/Home.tsx`
- **Finding:** the read outcome is computed in the initialiser, so the `role="alert"` node exists at first paint and screen readers generally do not announce it; focus is not moved to it, and the heading matches the empty state.
- **Suggestion:** insert the error after mount or focus it (`tabIndex={-1}`); optionally vary the heading.
- **Task:** TASK-002 · **Status:** open

### RVW-022 [LOW] — `aria-invalid` and the message persist after the field is corrected

- **Perspectives:** ux-advocate · **Location:** `src/ExpenseForm.tsx`
- **Finding:** no `onChange` clears the error, so a corrected field keeps `aria-invalid="true"` and the alert stays until the next submit — the screen reader is told the corrected field is still invalid.
- **Suggestion:** clear the field's error on change.
- **Task:** TASK-001 · **Status:** open

## AI Integrity Findings — devil's advocate (Step 3, P16)

_DA execution: isolated (separate fresh context). Reviewer: `devil-advocate`. All findings carry `confidence: High`._
_**P15 confidence integration:** no finding had an original Moderate/Low confidence, and no claim was presented as Verified-and-wrong — so no severity escalation and no CRITICAL was emitted._

### RVW-023 [MEDIUM] [AI-INTEGRITY] — Dates in years 0000–0099 are rejected; REQ-001 AC3 is violated

- **Location:** `src/expense.ts` (`parseExpenseDate` calendar round-trip)
- **Finding:** the round-trip uses `new Date(Date.UTC(year, month-1, day))`, and `Date.UTC` maps a 0–99 year to 1900–1999, so the component comparison can never match. Verified with node: `'0050-06-15'`, `'0099-12-31'`, `'0000-01-01'` all return `{ok:false}` while `'0100-01-01'` passes. REQ-001 AC3 guarantees that any `^\d{4}-\d{2}-\d{2}$` string v0.1 accepted is still accepted, and TST-004 asserts "every v0.1 shape is kept unchanged" — but no test covers year < 0100.
- **Suggestion:** fix the year construction (e.g. `date.setUTCFullYear(year)` before comparing) and add a TST-004 row; or scope years 0000–0099 out of DES-001 / REQ-001 AC3 explicitly.
- **Task:** TASK-001 · **Status:** open

### RVW-024 [MEDIUM] [AI-INTEGRITY] — "No migration: rows written by v0.1 remain valid" is false for the input class the sprint targets

- **Location:** `design.md` (Data Model) · `src/storage.ts` (`isStoredExpense`)
- **Finding:** design.md asserts unconditionally that v0.1 rows remain valid. v0.1 returned the date untrimmed (REQ-001 AC4 itself acknowledges `' 2026-11-10 '` and `'yesterday'` can be stored), and the new `isStoredExpense` drops any stored date longer than 10 characters or failing `parseExpenseDate`. Such a row is filtered on read, so the dashboard shows one fewer expense with no user-visible notice (only the silent `calcapp.expenses.rejected` copy) — the "quietly dropping my expense" defect, now applied to existing stored data.
- **Suggestion:** normalise stored dates on read (trim + re-parse, keep the row), or state the migration consequence in design.md and surface it.
- **Task:** TASK-002
- **Status:** **refused** — reason: *out of scope for this sprint* (user decision, recorded as DEC-013). Deferred.

### RVW-025 [MEDIUM] [AI-INTEGRITY] — DEC-010 claims the v0.1 wrapper contracts are untouched, but `loadExpenses()` now throws where it returned `[]`

- **Location:** `.gse/decisions.md` DEC-010 · `design.md` (compatibility wrappers) · `tests/storage.test.ts`
- **Finding:** DEC-010 says the wrappers exist "so the 41 existing tests and their contracts stay untouched". The v0.1 test asserted `loadExpenses() === []` for non-list JSON; the sprint re-specified it to expect `loadExpenses()` to **throw** (commit 7854907). The wrapper's observable contract therefore did change for exactly the input class it was meant to preserve. The re-specification is legitimate under REQ-102 AC2, but DEC-010's blanket "contracts untouched" claim is inaccurate and was not corrected.
- **Suggestion:** amend DEC-010 (or add a DEC) recording the `[] → throw` change with the REQ-102 AC2 justification.
- **Task:** TASK-002 · **Status:** open

### RVW-026 [LOW] [AI-INTEGRITY] — The rejected-blob backup is write-once and never cleared

- **Location:** `src/storage.ts` (`backupRejected` / `REJECTED_KEY`)
- **Finding:** `backupRejected` writes only when `REJECTED_KEY` is null and never clears it, so a later, different corruption is not backed up, and the stale blob persists indefinitely (unbounded key growth — DS-02's accepted quota risk). The inline comment "closest to the original state" holds only for the first corruption.
- **Suggestion:** refresh the backup when the store changes, or document the write-once semantics and its consequence.
- **Task:** TASK-002 · **Status:** open

### RVW-027 [LOW] [AI-INTEGRITY] — `test-strategy.md` declares fixtures/edge cases the implementations do not contain

- **Location:** `test-strategy.md` (TST-009, TST-018) vs `tests/storage.test.ts`
- **Finding:** TST-009's declared edge cases ("a whitespace-only date is dropped; a valid leap day is kept") are absent from the implementation (which uses a too-long date and an impossible date); TST-018 declares a 3-row fixture but the implementation uses 2. The authoritative TST surface overstates what is run.
- **Suggestion:** add the two missing rows and correct TST-018's description, or downgrade the declared edge cases.
- **Task:** TASK-002 · **Status:** open

### RVW-028 [LOW] [AI-INTEGRITY] — The `requirements_coverage` health comment overstates the metric

- **Location:** `.gse/status.yaml` (`health.dimensions.requirements_coverage`)
- **Finding:** the arithmetic is sound, but the comment "5/5 must REQs have passing tests" is computed before REVIEW and counts REQ-002 as covered although its AC2 has no passing test (RVW-005). The dimension measures "REQ has ≥ 1 passing test", not "REQ's ACs are met".
- **Suggestion:** reword the dimension comment to what it measures and recompute after REVIEW.
- **Task:** — (process) · **Status:** open

## Refusal record (user, this review)

- **Finding refused:** **RVW-024** [MEDIUM] [AI-INTEGRITY] — v0.1 rows with untrimmed dates are silently dropped on read.
- **Reason given by the user:** *"out of scope for this sprint."*
- **Effect:** the finding is closed as `refused` (not fixed, not carried as an open finding); it does not count toward `review_findings_open`. Recorded as **DEC-013**. The underlying migration concern is not captured as a pool TASK — the user's refusal is the record.

## PRODUCE summary (TASK-001..003 + test infrastructure)

- **TASK-001** (REQ-001): `parseExpenseDate` (trim → shape → calendar round-trip) + focus management. 41 → 64 tests.
- **TASK-002** (REQ-002): `tryLoadExpenses`/`trySaveExpenses` outcomes, distinct dashboard read-error state, guarded delete, rejected-blob backup. 64 → 72 tests.
- **TASK-003** (REQ-003): `src/id.ts` fallback id. 72 → 78 tests.
- **Test infrastructure** (no owning TASK): TST-006 (amount boundary), TST-030/031 (policy), TST-040 (performance, median 44.1 ms < 200 ms). 78 → 93 tests.
- **Re-specified existing tests** (REQ-102 AC2, recorded in commit bodies): storage non-list JSON → `unreadable`; ExpenseForm mocks → widened `onAdd`; `Date is required` → `Enter a date`.
- **Deterministic TST cross-check:** 22/22 declared TSTs implemented.
