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
