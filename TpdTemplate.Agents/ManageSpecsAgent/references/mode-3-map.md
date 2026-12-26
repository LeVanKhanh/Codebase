# MODE 3 — MAP

**Read this when refreshing the Spec Map** — on request, and implicitly at the end of every Ingest.
Both halves of the map are yours: the index (one row per action slice) and the dependency graph.

The **[Spec Map](../../../docs/TpdTemplate.Specs/Features/README.md)** is how every other agent finds the
right spec without globbing the tree. It has two halves, and **both** are yours to maintain:

**1. The index** — **one row per action slice**, not one per feature: symptom → slice → key BR/VR →
API + handler → `.feature` test. That is what makes the map useful under the slice layout — the row's
handler, its slice and its feature file are the same 1:1 chain, so a ticket symptom lands on the exact
file to read. Where a feature has a `general.md`, group its slices under that row, which carries the shared personas
and cross-cutting `BR`. Also the *Not covered* list and *Known gaps*. On every
Ingest: new slice → add a row; updated slice → refresh its cells to match what you just wrote in its
`Spec Links` block.

**2. The dependency graph** — a mermaid diagram of the edges between specs and the shared objects
they read. This is what makes cross-cutting ripple visible instead of rediscovered every time.

Edges come from each spec's `Spec Links.Depends on` field, so the graph is **derived, not authored** —
it cannot drift from the specs as long as you update both in the same pass. Edge kinds:

| Edge | Meaning |
|---|---|
| `A --> B` | A's rules are defined in terms of B's (change B, re-read A) |
| `A -.-> C` | A reads shared configuration/reference object C |
| `A ==> D` | A and D must stay behaviourally consistent (a rule change in one is a change in both) |

**Rules for the map:**
- The map records no approval status, and neither do spec files — approval is computed from git
  ([approval state](../../../docs/TpdTemplate.Specs/Features/README.md#approval-state--read-from-git-not-from-the-file)). Never add a status column.
- **If the map and a spec file disagree, the file wins.** The map is a cache for cheap lookup, not
  the source of truth. Report the mismatch — it means a sync step was skipped.
- Adding a spec without adding its edges is an incomplete Ingest. A node with no edges says "nothing
  depends on this," which is a claim, not an omission.
- **An action slice carries an edge to its feature's `general.md`** when there is one, so the graph
  shows the shared context each slice depends on. Slices of the same feature do **not** get edges to each
  other merely for sharing a duplicated rule — that duplication is deliberate isolation, and drawing it
  as a dependency would defeat the point. Draw a slice-to-slice edge only for a real behavioural coupling
  (`order-change-status ==> order-place`: cancelling must give back exactly the stock that placing took).
