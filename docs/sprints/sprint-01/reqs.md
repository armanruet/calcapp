---
gse:
  type: requirement
  sprint: 1
  branch: gse/sprint-01/integration
  elicitation_summary: "User (beginner learner, own words): 'The app already does what I need for now — I add an expense, I see the list, I delete one. What I want this round is that it doesn't break. If I type a date with a space in it, or something silly like yesterday, it should tell me instead of quietly dropping my expense from the month total. If the browser refuses to save (I once saw a quota exceeded message), I don't want to lose what I just typed. And on my old iPad at home, adding an expense crashed the page. Also: I'd like that with a thousand expenses the list still opens fast — under 200 ms.' Agent reformulation: 5 themes — (1) dates validated and normalised, (2) storage failures reported, never silent loss, (3) add flow works without crypto.randomUUID, (4) dashboard lists 1,000 expenses in < 200 ms, (5) error messages say what to do next."
  traces:
    derives_from: [PLN-001]
    decided_by: [DEC-003, DEC-006, DEC-012]
  status: approved
  created: "2026-11-28"
  updated: "2026-11-28"
---

# Requirements — Sprint 1

> ID convention: REQ-001..REQ-099 for functional requirements, REQ-101..REQ-199
> for non-functional requirements.

Sprint goal (PLN-001): *v0.2 — make the add-expense path robust*. Scope: the three
MEDIUM code findings left open by the v0.1 review, on the path
form → validation → storage → dashboard.

Validation order (v0.1 rule, now explicit): **amount → category → date**; the field
reported is the first one that fails.

## Functional Requirements

### REQ-001 — Expense dates are validated and normalised

- **Type:** functional
- **Actor:** the single user of the app (me)
- **Capability:** the app trims a date I type and refuses a value that is not `YYYY-MM-DD`
- **Rationale:** v0.1 stores `" 2026-11-10 "` and `"yesterday"` unchanged, so the expense is silently excluded from the month total (review RVW-3, RVW-4).
- **Priority:** Must
- **Acceptance Criteria:**
  1. **Given** the date field holds `" 2026-11-10 "` (leading and trailing spaces), **when** I submit the form, **then** the expense is stored with date exactly `"2026-11-10"` and it counts in the current month total (test freezes the clock with `vi.setSystemTime` on a date inside that month).
  2. **Given** the date field is left empty, **when** I submit the form with an otherwise valid amount and category, **then** nothing is stored, the date field has `aria-invalid="true"`, the other fields do not, focus moves to the date input, and the message reads `Enter a date` (amended after the UX pass: a native `type="date"` control cannot produce a malformed value, so "empty" is the only reachable UI failure).
  3. **Given** any date v0.1 accepted — a string matching `^\d{4}-\d{2}-\d{2}$` — **when** I submit it, **then** it is still accepted and listed exactly as before (regression guard; the accepted set for v0.2 is the shape only).
  4. **Given** `validateExpense` receives a raw value, **when** it is `" 2026-11-10 "`, **then** the returned date is the trimmed `"2026-11-10"`; when it is `"yesterday"` or `"2026-02-30"`, **then** it fails on the date field (unit-level: the widget cannot produce these, the storage boundary and any future import path can).
- **Open technical questions:**
  - Calendar validity of a well-shaped date (`2026-02-30`, `2026-13-01`) — rejected or accepted? → `OQ-001`, resolved in DESIGN.
- **Traces:** derives_from (TASK-001) | tested_by (—)

### REQ-002 — Storage failures never lose an expense silently

- **Type:** functional
- **Actor:** the single user of the app
- **Capability:** the app tells me when the browser refuses to save or to read, and keeps my typed values and stored data reachable
- **Rationale:** v0.1 neither guards `getItem` nor `setItem`; a storage error in the add flow throws before returning to the dashboard and loses the expense (review RVW-5).
- **Priority:** Must
- **Acceptance Criteria:**
  1. **Given** `localStorage.setItem` throws (quota exceeded, private mode), **when** I submit a valid expense, **then** the URL stays `/add`, the form still shows the amount, category and date I typed, a `role="alert"` message reads `Could not save this expense — nothing was lost, try again.`, and storage is unchanged.
  2. **Given** `localStorage.getItem` throws, **or** the stored value is present but unreadable (invalid JSON, or not an array), **when** the dashboard loads, **then** it renders a distinct error state — `role="alert"` reading `Could not read your expenses — your data is still in this browser. Open CalcApp in a normal window.` — with **no fabricated total**, and it does not reuse the genuine `No expenses yet` empty state (amended after the UX pass: "reload" was a recovery loop, and unreadable data was being shown as empty).
  3. **Given** storage works normally, **when** I submit a valid expense, **then** exactly one expense is stored and the app lands on `/` with it listed (regression guard — v0.1 behaviour preserved).
  4. **Given** `localStorage.setItem` throws while deleting, **when** I confirm the delete, **then** the row stays listed and a `role="alert"` reads `Could not delete this expense — it is still listed.` (added after the UX pass: delete was the one unguarded write).
- **Open technical questions:**
  - Is a `role="alert"` message enough, or must the failure retry automatically once? → Gate before PRODUCE.
- **Traces:** derives_from (TASK-002) | tested_by (—)

### REQ-003 — Adding an expense works without `crypto.randomUUID`

- **Type:** functional
- **Actor:** the single user of the app on an older browser or over plain HTTP
- **Capability:** I can still add an expense when the browser does not provide `crypto.randomUUID`
- **Rationale:** `crypto.randomUUID()` requires a secure context; over `vite preview --host 0.0.0.0` or older Safari it is `undefined` and submitting throws (review RVW-6).
- **Priority:** Must
- **Acceptance Criteria:**
  1. **Given** `window.crypto.randomUUID` is `undefined`, **when** I submit a valid expense, **then** one expense is stored with a non-empty string `id`, two successive expenses get different `id`s, and after a reload (re-read from storage) the ids are still distinct — and the app navigates to `/`.
  2. **Given** `window.crypto.randomUUID` exists (spied), **when** I submit a valid expense, **then** the stored `id` is exactly the value the spy returned.
- **Open technical questions:**
  - Fallback shape: timestamp + random suffix, or a counter persisted in storage? → `OQ-003`, resolved in DESIGN.
- **Traces:** derives_from (TASK-003) | tested_by (—)

## Non-Functional Requirements

### REQ-101 — Performance: 1,000 expenses listed in less than 200 ms

- **Type:** non-functional
- **Category:** performance
- **Metric:** elapsed time to render the dashboard list with 1,000 stored expenses
- **Target:** **< 200 ms** for the full list render, median of 5 runs
- **Load conditions:** 1,000 expenses in `localStorage` under `calcapp.expenses`, one page load, list sorted newest-first, current-month total computed
- **Measurement:** an automated test seeds 1,000 expenses, renders the dashboard, and measures with `performance.now()` around the render; median of 5 runs; threshold 200 ms; the figure and the runner are recorded in the test report. The measurement environment is fixed in DESIGN (`OQ-002`) **before** the test is written in TESTS.
- **Priority:** Must
- **Acceptance Criteria:**
  1. **Given** 1,000 stored expenses, **when** the dashboard renders, **then** all 1,000 rows are present and the measured elapsed time is **< 200 ms**.
  2. **Given** the same data, **when** the measurement is repeated 5 times, **then** the median is reported (not the best run) and it is < 200 ms.
- **Ownership:** no dedicated backlog TASK — the measurement is produced by the sprint's `tests` activity; a failure raises a fix TASK (see `DEC-006`).
- **Traces:** derives_from (PLN-001) | tested_by (—)

### REQ-102 — No regression in the existing suite

- **Type:** non-functional
- **Category:** maintainability
- **Metric:** Vitest suite result
- **Target:** the 41 tests passing at sprint start still pass; no existing assertion is weakened or deleted (`AGENTS.md` rule 2)
- **Measurement:** `npm run test:run` at every task's green commit and at REVIEW; `npm run lint` clean
- **Priority:** Must
- **Acceptance Criteria:**
  1. **Given** the sprint's changes, **when** `npm run test:run` executes, **then** all previously existing tests pass and the total count is ≥ 41.
  2. **Given** a test that must change because behaviour legitimately changed, **when** it is edited, **then** the diff shows a strengthened or re-specified assertion, recorded in the task's commit message.
- **Traces:** derives_from (AGENTS.md rule 2) | tested_by (—)

## Traceability Matrix

| Req ID  | Design | Tests | Status |
|---------|--------|-------|--------|
| REQ-001 | —      | —     | draft  |
| REQ-002 | —      | —     | draft  |
| REQ-003 | —      | —     | draft  |
| REQ-101 | —      | —     | draft  |
| REQ-102 | —      | —     | draft  |

## Quality Coverage Matrix

_Results of the ISO 25010-inspired quality assurance checklist (Step 7 of `/gse:reqs`)._

| Quality Dimension | Covered? | Requirements | Gaps / Deferred |
|-------------------|----------|--------------|-----------------|
| Performance       | Yes      | REQ-101       | Stress conditions beyond 1,000 rows, and the ~5 MB `localStorage` quota ceiling: not specified (deferred to a future sprint) |
| Security          | Partial  | —             | No auth by design (local-only, no backend). HTML-escaping of stored category/date is React's default and was not re-tested this sprint (deferred) |
| Reliability       | Yes      | REQ-002       | Recovery after a failed write is a manual retry (no auto-retry) — accepted |
| Usability         | Yes      | REQ-001/002/003 (messages) | Keyboard polish and announcement timing deferred |
| Maintainability   | Yes      | REQ-102       | Coverage target 60 % from `config.yaml` applies; no new target set here |
| Accessibility     | Partial  | REQ-001 (`aria-invalid`), REQ-002 (`role="alert"`) | WCAG level not declared (deferred); no screen-reader pass in this sprint |
| Compatibility     | Yes      | REQ-003       | Older Safari / non-secure context is the explicit case; no browser matrix |

**Deferred gaps accepted for sprint 1** (recorded, not dropped): quota-exceeded sizing,
XSS/escaping re-test, WCAG level, auto-retry policy, browser matrix. Each returns in a
later sprint's PLAN via the pool.

## Open Questions

- **OQ-001** — Should a well-shaped but impossible date (`2026-02-30`, `2026-13-01`) be rejected, or does shape-only validation suffice for v0.2?
  - resolves_in: DESIGN
  - impact: behavioral
  - status: resolved
  - raised_at: REQ-001
  - resolved_at: "2026-11-28"
  - resolved_in: DESIGN
  - answer: "Rejected: a ^\\d{4}-\\d{2}-\\d{2}$ string must also be a real calendar date; 2026-02-30 and 2026-13-01 fail with the same message."
  - answered_by: agent
  - confidence: High
  - traces: [DEC-007]

- **OQ-002** — Which environment carries REQ-101's 200 ms threshold: jsdom in Vitest (CI, slower than a browser) or a real browser run? The target is a product requirement; jsdom is a proxy.
  - resolves_in: DESIGN
  - impact: behavioral
  - status: resolved
  - raised_at: REQ-101
  - resolved_at: "2026-11-28"
  - resolved_in: DESIGN
  - answer: "Vitest + jsdom, render measured with performance.now(), median of 5 runs, threshold 200 ms; jsdom is accepted as a proxy with the overhead risk recorded (DES-005)."
  - answered_by: agent
  - confidence: Moderate
  - traces: [DEC-008]

- **OQ-003** — Id fallback shape for REQ-003: timestamp + random suffix, or a persisted counter? Uniqueness must survive a browser restart.
  - resolves_in: DESIGN
  - impact: architectural
  - status: resolved
  - raised_at: REQ-003
  - resolved_at: "2026-11-28"
  - resolved_in: DESIGN
  - answer: "crypto.randomUUID when available, else Date.now().toString(36) + '-' + 8 random base-36 chars (src/id.ts); no persisted counter."
  - answered_by: agent
  - confidence: High
  - traces: [DEC-009]