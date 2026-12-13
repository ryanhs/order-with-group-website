# order-with-group-website

Static Next.js 16 + React 19 + Tailwind + shadcn/ui interactive demo for `order-with-group`, deployed to `order-with-group.insanasia.id`.

- Companion library repo: `../order-with-group`

## Commands

- `npm run dev` — `next dev`
- `npm run typecheck` — TypeScript check (`tsc --noEmit`)
- `npm run build` — `next build` (static export to `./out`)
- `npm run deploy` — builds and uploads `./out` to Cloudflare R2 (`order-with-group-website` bucket) and purges `insanasia.id` cache via `scripts/deploy-r2.mjs`; **never run without explicit user confirmation**
- `npm run deploy:dry-run` — builds and runs `scripts/deploy-r2.mjs --dry-run`

## Structure

- `src/app/page.tsx` — entry page rendering `<OWGDemo />`
- `src/components/owg-demo/`
  - `types.ts` — `DemoItem` (`OWG_Item<number>`) and simulation metadata types
  - `examples.ts` — preset scenarios (Annealing, Production Kitchen, HACCP Checklist, Production Batches)
  - `index.tsx` — main demo shell, traversal controls, mode toggle, and API Reference grid
  - `tree-view.tsx` — interactive tree highlighting selected, siblings, prev, and next items
  - `info-panel.tsx` — live API output (`getItem`, `isFirst`/`isLast`, `getSiblings`, `getPrevItem`/`getNextItem`, `getParent`, `getChildren`, `getAncestors`, `hasAncestor`)
  - `simulation-view.tsx` — animated process simulations
- `src/components/ui/` — shadcn/ui primitives

## Key Conventions

- **Static export only:** `next.config.ts` sets `output: "export"` and `images: { unoptimized: true }`. Do not introduce server-only Next.js features (API routes, SSR, server actions).
- **Use library helpers directly:** `DemoItem` aliases `OWG_Item<number>` from `order-with-group`; prefer `owg.*` helpers (`getAncestors`, `getPrevItem`, `getParent`, `getChildren`, etc.) over hand-rolled tree queries.
- **Version & API sync:** when bumping `order-with-group`, keep `package.json`, the version badge in `src/components/owg-demo/index.tsx`, `InfoPanel`, `TreeView`, and the API Reference cards in sync.
