# Locator Maps — TestingAgent (Workflow C, E2E)

One file per feature: `<Feature>.md`, named after the spec folder it verifies (e.g. `Orders.md`,
`Products.md`). A **committed** cache of selectors and endpoints discovered while driving a deployed UI, so
repeat E2E runs skip full `read_page`/`find` discovery.

Distinct from the sibling `TestRunResults/` folder, which is gitignored and holds per-run evidence.
Locator Maps are shared knowledge and belong in the repo.

Each entry records: the element's role in the journey, its selector (or the endpoint it triggers), the
page/route it lives on, and the **date last verified**. When a cached selector no longer matches,
correct the entry with today's date rather than leaving it stale — that maintenance is what keeps the
cache worth consulting.

| Element / step | Route | Selector or endpoint | Last verified |
|---|---|---|---|
| _example_ · "Place order" button | `/orders` | `button[data-testid="place-order"]` | yyyy-mm-dd |
