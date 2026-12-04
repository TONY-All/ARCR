# ARCR.cc

A clean **ARC Raiders** viewer frontend — the foundational shell, design system, universal
modals, and universal filters are complete; game data is intentionally left as reserved,
well-typed slots for later.

Built with **Next.js 16 (App Router)**, **React 19**, **TypeScript**, and **Tailwind CSS 4**,
carrying over the Material 3 Expressive architecture (dynamic HCT color, trilingual routing,
accessible overlay stack) while removing every trace of the original Project SEKAI content,
data, terminology, and background art.

## Quick start

```bash
npm install            # installs the workspace + the `web` package
npm run dev            # http://localhost:3000  (binds 0.0.0.0 for previews)
npm run build          # production build (type-checks + static export of metadata routes)
npm run start          # serve the production build
npm run lint           # ESLint + i18n key-parity check
```

Everything is inside `web/`; the root `package.json` only forwards scripts with `--prefix web`.

## Routes

All content routes are locale-prefixed (`/zh-cn/`, `/en-us/`, `/ja-jp/`); `/` redirects to the
visitor's preferred locale via cookie → `Accept-Language` → `zh-cn`.

| Route | Purpose |
| --- | --- |
| `/` | Home: module directory, architecture notes, live status card (section order is user-customizable) |
| `/items` | Flagship catalog demo: `FilterDrawer` (docked rail / side sheet / bottom sheet) + `BaseFilters` + boolean query syntax + universal `Modal` & `ImagePreviewModal` |
| `/loadout` | 6-slot loadout builder demonstrating the universal `SelectorModal` with category pre-filtering, boolean search, and live weight/salvage totals |
| `/arcs` `/maps` `/traders` `/tracker` | **Reserved modules** — `ReservedModuleView` mounts the filter system + schema-inspector modal as ready-to-fill templates |
| `/design-system` | Interactive lab for every universal modal, inline `BaseFilters` (`variant="card"`), MD3 Expressive primitives, and live Dynamic Color roles |
| `/about` | Architecture overview |
| `/leave` | External-link confirmation gate (validates `http`/`https` targets) |
| `/breadcrumb-database` `/breadcrumb-tools` `/breadcrumb-system` | Breadcrumb group hubs |
| `/manifest.webmanifest` `/robots.txt` `/sitemap.xml` `/internal-healthz` | App metadata + ops endpoints |

## Architecture

```
web/src
├── app/                 # App Router routes (each page + "use client" view)
├── components/
│   ├── md3/             # Material 3 Expressive primitives + generated icon registry
│   ├── common/          # Universal Modal, SelectorModal, ImagePreviewModal, BaseFilters, FallbackImage
│   └── …                # AppShell, MainNavbar, Sidebar, FilterDrawer, CommandPalette, SettingsPanel
├── contexts/            # Theme, i18n, QuickFilter, Sidebar, Breadcrumb
├── lib/                 # i18n dictionaries, search parser, navigation, SEO, color scheme, motion
├── styles/              # arc-tokens.css (ARC palette/roles/scale), md3-schemes.css + md3-tokens.css (MD3 → ARC aliases)
└── proxy.ts             # Locale negotiation, canonical redirects, cache policy
```

### Universal overlays

`Modal`, `Dialog`, `SideSheet`, `BottomSheet`, `SelectorModal`, `ImagePreviewModal`, `Menu`,
and `Select` all share one `useOverlay` stack: nested focus traps, scroll locking, layered
`Escape` dismissal, and History Back unwinding (Back closes the newest layer only).

### Universal filters

A page calls `useQuickFilter(title, node)`. `BaseFilters` renders the same controls in all three
presentations: a **docked rail** at `xlarge` (≥1600px), a **floating side sheet** below that, and
a **swipeable bottom sheet** on compact windows — plus a shrinking extended FAB
(`FilterTabHandle`) as the single entry point. The shared `searchQuery` engine supports boolean
terms, quoted phrases, field filters (`tier:3-5`), ranges, and wildcards.

### Theming

- A fixed ARC-inspired palette (see `web/DESIGN.md`): dark (default), light, or follow the system.
  `web/src/styles/arc-tokens.css` holds the palette, the dark/light role colors (`--ar-c-*`), the
  layer ladder, `data-surface="card"` / `"inverse"` contexts, sizes scaled by `--ar-scale`, the
  hover glow, and the `type-ar-*` scale. Fonts are Prompt, Urbanist, Barlow and JetBrains Mono
  (Fontsource, latin subset); CJK uses the platform fonts at 400/700.
- The MD3 utilities pages already use (`bg-surface-container`, `text-on-surface-variant`,
  `rounded-md3-*`, `type-*` …) are static aliases of the ARC roles (`md3-schemes.css`,
  `md3-tokens.css`); nothing is generated from seed colors any more.
- `npm run generate:md3` regenerates the Material Symbols icon subset.
- The ARCR wordmark (`BrandLogo`) is inline SVG driven by `currentColor`, so it follows light/dark
  mode automatically; `public/icon.svg` is the standalone app icon.
- A blocking inline script on `<html>` applies the stored theme and compact density
  (`data-density="compact"`) before first paint.

## Reserved data slots

`web/src/lib/sample-catalog.ts` holds 12 explicitly-labeled sample entries used **only** to
exercise filters, modals, and the loadout builder. Replace it with real ARC Raiders datasets; the
module pages already mount the filter/filter-drawer/modal scaffolding and only need a data hook.
