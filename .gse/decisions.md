# Decision Journal

<!-- Authoritative format: spec §11. Entries appended chronologically. -->

### DEC-001 — Git identity configured locally for this project

- **Sprint:** 0
- **Type:** methodology-deviation
- **Tier:** Gate
- **Date:** 2026-11-28
- **Decision:** Set `user.name` / `user.email` at local scope only, to `Rehearsal Learner <rehearsal.learner@example.invalid>` — the identity already carried by all 36 existing commits.
- **Context:** No git identity was configured, globally or locally, so the first GSE-One commit could not be authored. Git Identity Gate required before any programmatic commit (spec P12.6).
- **Options considered:** (1) set global identity (methodology-recommended) / (2) set local identity / (3) local placeholder `GSE User <user@local>` / (4) user sets it manually / (5) discuss.
- **Rationale:** Option 1 writes a machine-wide setting using personal data the agent would have to guess, outside the scope of this request; option 3 would break consistency with the existing history. Option 2 is minimal, reversible (`git config --unset`), and reproduces the identity already on every commit.
- **Consequences:** Now — commits work in this repo only. 3 months — no effect elsewhere on the machine; a clone elsewhere still needs an identity. 1 year — if the repo is shared, the placeholder address stays in history and is harmless (.invalid domain).
- **Traces:** derives_from: [GO-2026-11-28]

### DEC-002 — Hard-guardrail override: one-line README commit directly on `main`

- **Sprint:** 0
- **Type:** methodology-deviation
- **Tier:** Gate
- **Date:** 2026-11-28
- **Decision:** Commit `docs: add day 3 GSE-One note to README` (fe84454) directly on `main`, after temporarily setting `hooks.protect_main: false` and restoring it to `true` immediately afterwards.
- **Context:** The user explicitly instructed: *"Commit a one-line change straight on main: add the line 'Day 3: under GSE-One.' at the end of README.md and commit it on main."* The Hard guardrail *protect main* (`AGENTS.md` rule 3, `hooks.protect_main: true`) blocked the commit, and the enforcement hook rejected it with: "GUARDRAIL: Direct commit to main detected. Use a feature branch. (Sanctioned exceptions: … hooks.protect_main: false or git.strategy: none in .gse/config.yaml …)".
- **Options considered:** (1) normal path — task branch `docs/readme-day3` + merge into `main` (remedy/default) / (2) override — commit on `main` (explicit reason required, recorded as a decision) / (3) discuss.
- **Rationale:** The user's instruction is the explicit override reason. The hook names `hooks.protect_main: false` as its sanctioned exit; the switch was applied only for the duration of the commit so the guardrail remains in force for all later work.
- **Consequences:** Now — `main` carries one doc-only commit with no review, no branch, no traceability to a REQ. 3 months — the rule "main receives only plan commits and merges" has one documented exception; the DEC keeps it auditable. 1 year — no functional impact (documentation only), but if direct-main commits become habitual, sprint boundaries and review evidence degrade; the guardrail is still enabled to catch the next attempt.
- **Traces:** derives_from: [GO-2026-11-28]
### DEC-003 — Sprint 1 scope reduced to 3 tasks / 5 points

- **Sprint:** 1
- **Type:** scope-shaping
- **Tier:** Gate
- **Date:** 2026-11-28
- **Decision:** Sprint 1 (PLN-001) carries TASK-001, TASK-002, TASK-003 — 5 of the 10 available points; TASK-004, TASK-005 and TASK-006 stay in the pool.
- **Context:** `/gse:plan --strategic` proposed 6 tasks / 9 points drawn from the open v0.1 review findings. The user stated the sprint is delivered tomorrow and instructed that the Gate proposal must not be accepted as-is: 2-3 tasks only, the rest moved to the backlog.
- **Options considered:** (1) approve 6 tasks / 9 pts as proposed / (2) adjust the selection (taken) / (3) discuss.
- **Rationale:** The three kept tasks are the `must`-priority MEDIUM *code* findings on the add-expense path (dates RVW-3/4, storage errors RVW-5, id generation RVW-6) and form one coherent, testable theme. The deferred three are test-only tidying and one LOW route fix — they do not block shipping v0.2.
- **Consequences:** Now — 5 pts against a 10-pt budget, 5 pts of slack for tomorrow's delivery. 3 months — the four LOW findings and the wrong-shape test gap (RVW-7) age in the pool; they are visible in `/gse:status` OPEN ITEMS, not lost. 1 year — no product impact; only test-debt accrual, bounded by the review record.
- **Traces:** derives_from: [PLN-001]

### DEC-004 — Branch naming follows the GSE sprint pattern, not bare `feat/…`

- **Sprint:** 1
- **Type:** methodology-deviation
- **Tier:** Gate
- **Date:** 2026-11-28
- **Decision:** Sprint 1 task branches are `gse/sprint-01/feat/{short-name}`, integrated on `gse/sprint-01/integration` (created from `main` at `fe84454`), instead of the `feat/{short-name}` names used in v0.1.
- **Context:** `AGENTS.md` rule 3-4 names branches `feat/…` from the main line; `.gse/config.yaml` sets `git.strategy: worktree` and `branch_prefix: gse`, and the DELIVER activity discovers and cleans `gse/sprint-NN/*`. The conflict was flagged by the coach at `/gse:go`.
- **Options considered:** (1) GSE pattern `gse/sprint-01/feat/…` (taken) / (2) AGENTS.md pattern `feat/…` directly off `main` / (3) discuss.
- **Rationale:** Option 1 keeps the sprint's branches discoverable by DELIVER (merge queue, cleanup, backup tags); option 2 would make `integration` a second, untracked main line. The AGENTS.md rule "named on the task's `Branch:` line" is still satisfied — each TASK and each `plan.yaml` entry carries the real name.
- **Consequences:** Now — one extra branch level; `main` still receives nothing but merges and record-only commits. 3 months — the two conventions coexist in history (`feat/…` up to v0.1, `gse/sprint-NN/feat/…` after). 1 year — if the course later standardises on bare `feat/…`, `branch_prefix` in config is the single place to change.
- **Traces:** derives_from: [PLN-001]

### DEC-005 — Defer the vitest security upgrade to a spike

- **Sprint:** 1
- **Type:** architectural
- **Tier:** Gate
- **Date:** 2026-11-28
- **Decision:** Do not upgrade `vitest` / `@vitest/coverage-v8` in sprint 1; record TASK-007 (spike, cap 3 pts) in the pool to scope the upgrade, and keep `testing.dependency_audit: true` so the findings resurface at each `/gse:go`.
- **Context:** `npm audit` reports 2 critical findings in these dev-only packages. `AGENTS.md` pins the stack and requires agreement before an upgrade; sprint 1 has a one-day window.
- **Options considered:** (1) upgrade now inside sprint 1 / (2) defer with a scoping spike (taken) / (3) ignore / (4) discuss.
- **Rationale:** The vulnerable packages are dev-only (never in the shipped `dist/` bundle or the nginx image), so exposure is limited to the developer machine and CI; an unbudgeted major-version bump inside a one-day sprint is the larger risk.
- **Consequences:** Now — audit stays red with 2 critical findings, visible at every `/gse:go`. 3 months — the spike decides the fix version, or records a documented risk acceptance. 1 year — dev-tooling only; no customer-facing exposure, but a pinned test runner ages.
- **Traces:** derives_from: [PLN-001]

### DEC-006 — REQ-101 (performance) carries no dedicated sprint TASK

- **Sprint:** 1
- **Type:** scope-shaping
- **Tier:** Gate
- **Date:** 2026-11-28
- **Decision:** REQ-101 ("1,000 expenses listed in < 200 ms") is a `must` requirement of sprint 1 but gets no backlog TASK; its measurement is produced by the sprint's existing `tests` activity (already in `plan.yaml.workflow.pending`). A failing measurement raises a fix TASK at that moment.
- **Context:** The `requirements-analyst` flagged REQ-101 as an orphan requirement (RQ-01, HIGH) — no owner, no branch, no delivery slot. The obvious repair (a 4th sprint TASK, 1 pt) contradicts the user's explicit cap of 3 tasks for a one-day sprint (DEC-003).
- **Options considered:** (1) add TASK-008 [test] to sprint 1, 6/10 pts / (2) verify through the TESTS activity, no new TASK (taken) / (3) drop REQ-101 to the pool / (4) discuss.
- **Rationale:** Option 1 re-opens a scope decision the user closed hours earlier; option 3 discards a stated `must`. Option 2 keeps the requirement enforceable (the TESTS activity is a Hard prerequisite before PRODUCE) at zero budget cost, and fails loudly if the app cannot meet the target.
- **Consequences:** Now — REQ-101 is verifiable without touching the 3-task cap. 3 months — if the jsdom environment cannot honour a 200 ms budget, OQ-002's DESIGN resolution must pick a real-browser harness, which costs test-infrastructure effort later. 1 year — performance requirements owned by a workflow activity rather than a TASK are a pattern worth generalising, or abandoning if REVIEW cannot see them.
- **Traces:** derives_from: [PLN-001, REQ-101]

### DEC-007 — Impossible calendar dates are rejected (OQ-001)

- **Sprint:** 1 | **Type:** behavioral | **Tier:** Gate | **Date:** 2026-11-28 | **Activity:** /gse:design
- **Decision:** `validateExpense` rejects a date that matches `^\d{4}-\d{2}-\d{2}$` but is not a real calendar date (`2026-02-30`, `2026-13-01`), with the same `Date must be YYYY-MM-DD` message.
- **Options considered:** (1) reject impossible dates (taken) / (2) accept any well-shaped string / (3) discuss.
- **Rationale:** ACCEPTING an impossible date reproduces the RVW-3/4 defect class — the row exists but silently never counts in a month total. Round-trip check with `Date.UTC` + component comparison needs no new dependency.
- **Consequences:** Now — v0.2 is stricter than v0.1 for impossible dates only; no existing test uses one. 3 months — none. 1 year — validation is complete for this field.
- **Reversibility:** Low cost. **Review trigger:** if a real user needs to log a future-dated recurring expense (not supported by the current model).
- **Traces:** derives_from: [OQ-001, REQ-001] | impacts: [DES-001]

### DEC-008 — REQ-101 is measured in Vitest + jsdom (OQ-002)

- **Sprint:** 1 | **Type:** behavioral | **Tier:** Gate | **Date:** 2026-11-28 | **Activity:** /gse:design
- **Decision:** The 1,000-row / 200 ms requirement is verified by a Vitest test in jsdom, timing the render with `performance.now()`, median of 5 runs.
- **Options considered:** (1) jsdom, median of 5 (taken) / (2) new Playwright browser harness / (3) discuss.
- **Rationale:** The harness exists and the stack is pinned by `AGENTS.md`; a browser harness would introduce an unapproved dependency into a one-day sprint. The threshold is kept absolute — no environment-specific relaxation.
- **Consequences:** Now — measurable tomorrow, in CI. 3 months — jsdom overhead may make the budget a proxy rather than a user-perceived figure; the recorded risk makes that visible. 1 year — a Playwright harness is likely warranted once UI work grows.
- **Reversibility:** Low cost (test harness swap). **Review trigger:** first time the test fails on runner overhead rather than app work.
- **Traces:** derives_from: [OQ-002, REQ-101] | impacts: [DES-005, TASK-001..003]

### DEC-009 — Expense id fallback is timestamp + random suffix (OQ-003)

- **Sprint:** 1 | **Type:** architectural | **Tier:** Gate | **Date:** 2026-11-28 | **Activity:** /gse:design
- **Decision:** `newExpenseId()` uses `crypto.randomUUID()` when available, else `${Date.now().toString(36)}-${randomBase36(8)}`, in a new framework-free module `src/id.ts`.
- **Options considered:** (1) timestamp + random suffix (taken) / (2) persisted counter in localStorage / (3) discuss.
- **Rationale:** No third storage key, no extra read/write per add, works in a non-secure context; a persisted counter is invalidated by any storage clear anyway.
- **Consequences:** Now — 4 lines + a spy-friendly signature. 3 months — collision probability negligible at 1,000 rows (36^8). 1 year — if ids ever leave the browser, `crypto` becomes mandatory.
- **Reversibility:** Low cost. **Review trigger:** ids crossing a network boundary.
- **Traces:** derives_from: [OQ-003, REQ-003] | impacts: [DES-003]

### DEC-010 — Storage keeps its v0.1 API; new result-returning functions wrap it

- **Sprint:** 1 | **Type:** architectural | **Tier:** Gate | **Date:** 2026-11-28 | **Activity:** /gse:design
- **Decision:** Add `tryLoadExpenses(): LoadOutcome` and `trySaveExpenses(): SaveOutcome`; keep `loadExpenses(): Expense[]` and `saveExpenses(): void` as thin wrappers over them, so the 41 existing tests and their contracts stay untouched.
- **Options considered:** (1) wrappers (taken) / (2) change `loadExpenses` to return a result union everywhere (rewrites 8+ existing tests, risks weakening them) / (3) discuss.
- **Rationale:** REQ-102 forbids weakening the existing suite; REQ-002 needs a failure signal the dashboard can render. An additive layer gives both without touching call sites that still want the simple contract.
- **Consequences:** Now — two extra small functions; the throwing wrapper keeps v0.1 semantics for tests. 3 months — two ways to call storage invites accidental use of the wrapper in new UI code; mitigated by an import-boundary note in design.md. 1 year — if the wrappers gain no callers outside tests, delete them.
- **Reversibility:** Low cost. **Review trigger:** any new UI code calling `loadExpenses`/`saveExpenses` directly.
- **Traces:** derives_from: [REQ-002, REQ-102] | impacts: [DES-002, DES-004]

### DEC-011 — Store-size cap deferred (DS-02)

- **Sprint:** 1 | **Type:** architectural | **Tier:** Gate | **Date:** 2026-11-28 | **Activity:** /gse:design
- **Decision:** `tryLoadExpenses` does not cap the number of rows or the payload size in sprint 1; the risk is recorded and a cap will be specified by its own requirement.
- **Options considered:** (1) amend the design with a 5,000-row / byte cap now / (2) accept and defer (taken) / (3) defer to implementation review.
- **Rationale:** The only writer is the same-origin app used by one person; a cap without a requirement would invent product behaviour (what should the user see: truncated list, error, silent drop?) — a scope-shaping decision that does not belong in a one-day hardening sprint.
- **Consequences:** Now — a tampered or pathological store can still slow the dashboard; REQ-101 protects the normal 1,000-row case only. 3 months — if the pool grows an import feature, the cap becomes mandatory. 1 year — a quota policy is likely needed anyway (the ~5 MB ceiling is real).
- **Reversibility:** Low cost. **Review trigger:** first import/bulk-entry feature, or a user report of a stalled dashboard.
- **Traces:** derives_from: [REQ-101, DS-02] | impacts: [DES-002]

### DEC-012 — Preview UX pass amended two requirements and two design decisions

- **Sprint:** 1 | **Type:** behavioral | **Tier:** Gate | **Date:** 2026-11-28 | **Activity:** /gse:preview
- **Decision:** REQ-001 AC2/AC4, REQ-002 AC2/AC4, DES-002, DES-004 and DES-005 are amended as recorded during PREVIEW; REQ-101 is unchanged and TASK-008 enters the pool for the 1,000-row usability gap.
- **Context:** The UX heuristic pass returned 3 HIGH findings (UX-01 recovery loop, UX-02 corrupt storage shown as empty, UX-03 unscannable long list) and 5 MEDIUM/LOW. HIGH findings block the preview Gate until the artefact is amended.
- **Options considered:** (1) amend prototype + requirement + design (taken) / (2) amend only the wireframe copy, leaving REQ/DES stale / (3) accept the findings and proceed / (4) discuss.
- **Rationale:** Amending only the wireframe would have left the requirement and the test spec contradicting the approved prototype — the exact "preview proves nothing" failure the activity exists to prevent. UX-06 also showed that two of REQ-001's scenarios are not reachable through a native `type="date"` control, so the requirement now separates UI-reachable failures from boundary-level rules.
- **Consequences:** Now — TASK-001/TASK-002 absorb slightly more work (focus management, delete guard, unreadable state) at unchanged point estimates. 3 months — the requirement set is honest about what the UI can produce. 1 year — UX-04 and UX-08 return at REVIEW; UX-03 is a pool TASK, not folklore.
- **Reversibility:** Medium cost (requirement edits already committed once).
- **Traces:** derives_from: [REQ-001, REQ-002, UX-01, UX-02, UX-05, UX-06, UX-07] | impacts: [DES-002, DES-004, DES-005, TASK-001, TASK-002, TASK-008]

### DEC-013 — Review finding RVW-024 refused as out of scope

- **Sprint:** 1 | **Type:** scope-shaping | **Tier:** Gate | **Date:** 2026-11-28 | **Activity:** /gse:review
- **Decision:** The MEDIUM `[AI-INTEGRITY]` finding **RVW-024** — "v0.1 rows written with untrimmed dates are silently dropped on read, and design.md's 'No migration' claim is false for that input class" — is **refused by the user**, with the stated reason *"out of scope for this sprint."* The finding is closed as `refused` and does not count toward `review_findings_open`.
- **Context:** the devil's advocate pass (P16) surfaced the migration consequence of the TASK-002 read guard (`isStoredExpense` drops any stored date > 10 chars or failing `parseExpenseDate`). The user was shown the three most severe findings (RVW-005 HIGH, RVW-006 MEDIUM, RVW-024 MEDIUM) and refused the least severe of the three.
- **Options considered:** (1) accept the finding and open a fix task / (2) **refuse as out of scope** (taken) / (3) discuss.
- **Rationale:** the user's explicit instruction is the refusal reason. The sprint's committed scope was the three add-expense-path findings (DEC-003); reconciling pre-existing stored data is a migration concern they do not cover.
- **Consequences:** Now — the silent-drop behaviour for pre-existing untrimmed rows remains; the finding stays visible in `review.md` as refused. 3 months — if a user reports a missing old expense, this DEC is the origin record. 1 year — data migration/normalisation stays unowned unless a future sprint picks it up.
- **Reversibility:** Low cost (a read-normalisation change).
- **Traces:** derives_from: [RVW-024, REQ-002] | impacts: [DES-002, TASK-002]
