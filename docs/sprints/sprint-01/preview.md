---
gse:
  type: preview
  sprint: 1
  branch: gse/sprint-01/integration
  preview_variant: static
  scaffold_path: ""
  traces:
    derives_from: [REQ-001, REQ-002, REQ-003, REQ-101, DES-001, DES-004, DES-005]
    implements: [REQ-001, REQ-002, REQ-003]
  status: approved
  created: "2026-11-28"
  updated: "2026-11-28"
---

# Preview — Sprint 1

## Preview Variant

- **Variant:** static
- **Rationale:** The variant Gate recommends `scaffold` for `project.domain: web`, because a scaffold's setup cost is recovered at PRODUCE. Here the app is **already scaffolded** (React 19 + Vite + 41 tests) and the sprint edits 4 existing files; a second minimal scaffold would be throwaway code on top of a working app, i.e. exactly what option 2 claims to avoid. Static previews of the three new screen states are therefore cheaper and more informative.
- **Scaffold path:** —

## UI Previews

### TASK-001 — Date validation message (Add Expense form)

```
┌──────────────────────────────────────────────┐
│  [Dashboard]  [Add Expense]                  │
├──────────────────────────────────────────────┤
│  Add Expense                                 │
│                                              │
│  ┌ Date must be YYYY-MM-DD ─────────────┐    │   ← role="alert", only field-level copy
│  └──────────────────────────────────────┘    │
│  Amount    [ 42.50        ]                  │
│  Category  [ Food      ▾ ]                   │
│  Date      [ yesterday    ]  ← aria-invalid  │   ← red outline + aria-invalid="true"
│  [ Add ]                                     │
└──────────────────────────────────────────────┘
```

Interactions:
- Submitting ` 2026-11-10 ` (spaces) navigates to `/` and stores `2026-11-10` — no message shown.
- Submitting `yesterday` keeps the values, sets `aria-invalid="true"` on **Date only**, shows the single alert above the fields.
- Submitting with an empty amount **and** a bad date reports the amount first (order amount → category → date).

### TASK-002a — Save failure on the Add page

```
┌──────────────────────────────────────────────┐
│  Add Expense                                 │
│                                              │
│  ┌ Could not save this expense — nothing was │
│  │ lost, try again. ──────────────────────── │    ← role="alert", stays on /add
│  └───────────────────────────────────────────┘
│  Amount    [ 42.50        ]   ← still there  │
│  Category  [ Food      ▾ ]                   │
│  Date      [ 2026-11-10    ]                 │
│  [ Add ]                                     │
└──────────────────────────────────────────────┘
```

Interactions: no navigation, no data loss from the form's point of view, retry is the same
Add button. This state is *not* reachable by normal use — it requires the browser to refuse
the write (quota, private mode).

### TASK-002b — Read failure on the Dashboard

```
Dashboard, read failed                    Dashboard, genuinely empty
┌───────────────────────────┐             ┌───────────────────────────┐
│  CalcApp                  │             │  CalcApp                  │
│  ┌ Could not read your ──┐│             │  Total: 0.00 €            │
│  │ expenses — your data  ││             │  No expenses yet          │
│  │ is still in this      ││             │                           │
│  │ browser. Open CalcApp ││             │                           │
│  │ in a normal window. ──┘│             │                           │
└───────────────────────────┘             └───────────────────────────┘
   role="alert", no rows                     the existing v0.1 empty state
```

Interactions: the two states never share copy — that is the REQ-002 AC2 rule (RQ-03 fix).
The recovery names a *cause-agnostic* next step instead of "reload", which would loop when
storage itself is blocked (UX-01). Present-but-unreadable data lands in the left state, not
the right one (UX-02).

### TASK-003 — Safe id (no UI surface)

No visual change is intended. Previewed as a behaviour trace only:

```
crypto.randomUUID present  → id = "3f2a…" (a UUID)
crypto.randomUUID absent   → id = "m4k2p1x9-a7f3k2q1" (timestamp + 8 base-36 chars)
two adds in the same ms    → different ids
```

## Feature Walkthroughs

### Walkthrough — TASK-001 (trim, then validate)

1. User opens `/add`, types `42.50`, picks `Food`, types ` 2026-11-10 `.
2. Submit → `parseExpenseDate` trims → `2026-11-10` → shape ok → calendar round-trip ok.
3. Expense stored with the trimmed date; app lands on `/`; the row appears under the
   current-month total.
4. Same flow with `yesterday` → alert, values kept, no navigation.

### Walkthrough — TASK-003 (old browser)

1. User on an old iPad opens `http://192.168.x.x:3000/` (no secure context).
2. Types an expense, submits → `crypto.randomUUID` is `undefined` → fallback id.
3. One row is stored, app lands on `/`, Delete removes exactly that row.
   (v0.1 crashed here — RVW-6.)

## API Previews

_Not applicable — no network surface in this sprint (static SPA, `localStorage` only)._

## UX Notes

_UX heuristic pass (Step 2.5 of `/gse:preview`): Nielsen + WCAG AA, 8 findings._

| ID | Sev | Finding | Disposition |
|---|---|---|---|
| UX-01 | HIGH | "reload the page" loops when storage is blocked | **Amended** — copy states the data is still in the browser and names a normal window |
| UX-02 | HIGH | Corrupt/unreadable storage rendered as the genuine empty state (fake `0.00 €`) | **Amended** — `{ok:false, reason:'unreadable'}` + the alert state above |
| UX-03 | HIGH | 1,000 flat rows, no search/filter → scroll or find only; ~2,000 tab stops | **Recorded** — pool TASK-008 (search/filter first, windowing second) |
| UX-04 | MEDIUM | `Total: 42.50 €` has no period scope while the list spans months | **Deferred** to REVIEW — relabelling re-specifies an existing assertion |
| UX-05 | MEDIUM | One error at a time, no visible styling → serial correction | **Amended** — focus moves to the offending input on submit |
| UX-06 | MEDIUM | The date alert described a format `type="date"` cannot produce | **Amended** — UI copy `Enter a date`; shape/calendar rules stay at the boundary (unit-tested) |
| UX-07 | MEDIUM | Delete write was unguarded, unlike Add | **Amended** — REQ-002 AC4 + alert `Could not delete this expense — it is still listed.` |
| UX-08 | LOW | "try again" has no durable path when the cause persists | **Deferred** to REVIEW — needs a cause-specific message policy |

**Accepted, not fixed in this sprint:** the app remains unstyled (no visual error styling) —
focus management replaces it as the visible affordance; WCAG level stays deferred.

## Inform-tier Decisions

Recorded at closure (Step 4) — accepted as-is:

1. **Static wireframes, not a scaffold** — the app is already scaffolded; a second minimal scaffold would be throwaway code (variant Gate deviation, justified above).
2. Error copy kept as **one sentence per state**, no illustration or icon — there is no styling layer to place them in.
3. The 1,000-row preview shows the **whole list**, not a truncated sample, so the REQ-101 budget is previewed at its real size.
4. TASK-003 was previewed as a **behaviour trace**, not a wireframe — it has no visual surface.