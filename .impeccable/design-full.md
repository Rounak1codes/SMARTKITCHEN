# Forkcast design system

The source of truth for tokens is [`frontend/tailwind.config.js`](frontend/tailwind.config.js) and the `:root` block in [`frontend/src/index.css`](frontend/src/index.css). This file explains the intent behind them.

## World: the seed tray

A store room is a tray of cells. Every storage bay is a cell; every batch sits in biscuit (in date) until it turns turmeric (expiring this week). The batch that must go out first turns coral and carries a fork. The tray runs through the dashboard (`StoreTray`), the empty and error states (`EmptyTray`) and the logo.

Palette: **cookies and cream**, chosen by the owner, who doesn't want green anywhere. Chocolate for the brand and the dark stages, cream for surfaces, biscuit for healthy stock.

Mode: **Operate** for the app. Staff open this at a goods-in counter or a store-room tablet, often in a hurry. Scanability and consistency beat decoration. The landing page (`LandingPage`) is **Persuade**.

## Colors

| Role | Token | Hex |
| --- | --- | --- |
| Canvas (page) | `--surface-canvas` | `#F4ECDF` |
| Card surface | `surface-card` | `#FFFBF4` |
| Text | `cream-900` | `#221A13` |
| Secondary text | `cream-600` | `#5E5040`; `cream-500` `#74644F` is the lightest allowed (4.9:1 on canvas) |
| Borders | `cream-200` | `#EADFCD` |
| Primary action | `cocoa-600` | `#5C3B26`, hover `cocoa-700` |
| Rail (sidebar), dark stages | n/a | `#22160F`, text on it `#FBF5EA` |
| Healthy / in date | `cocoa-200` (biscuit) | `#D9BEA7` |
| Expiring within 7 days | `turmeric-400` | `#E1A129` |
| Use first / critical | `coral-400`, text `coral-700` | `#F16C4B`, `#9C311A` |

Rules:
- Coral means "act on this now". Don't use it for decoration, charts that aren't about risk, or brand flourishes.
- No green. Old Tailwind names (`brand`, `accent`, `emerald`, `green`, `leaf` → `cocoa`; `neutral`, `slate`, `stone`, `gray` → `cream`; `rose`, `amber`) are aliased onto the palette scales so older markup still renders on-palette. Prefer the new names in new code.
- Light theme only.

## Typography

- Display: **Bricolage Grotesque Variable** (`font-display`) for page titles, card titles, KPI numbers and the wordmark.
- Body: **Hanken Grotesk Variable** (`font-sans`) for everything else.
- Mono: **JetBrains Mono Variable** (`font-mono`) for the landing page's small uppercase section labels only.
- Numbers in tables and KPIs use `tabular-nums`.
- Page title 28 to 32px bold; card title 15px; body 14 to 15px; never below 11px.
- Sentence case for titles, buttons and labels ("Issue stock", not "Issue Stock").

## Space and shape

- Radii: `sm` 4 up to `3xl` 18. Cards use `rounded-2xl`, inputs and buttons `rounded-xl`, badges full pills.
- Cards are flat: 1px `tray-200` border on `surface-card`, no blur, no glow. Hover lifts by 2px with `shadow-elevated`.
- Main content is capped at 1440px with 16 / 32 / 40px side padding (mobile / tablet / desktop).

## Motion

| Token | Value | Use |
| --- | --- | --- |
| `--ease-out` | `cubic-bezier(0.16, 1, 0.3, 1)` | Default for everything |
| micro | 140ms | Press, hover, toggles |
| component | 240ms | Popovers, the sidebar pill, drawers |
| page | 380ms | Page and card entrances |
| entrance | 620ms | Login scene and dashboard first paint |

- Animate only `transform` and `opacity` (plus `clip-path` for the auth hand-off), so motion stays on the compositor.
- `prefers-reduced-motion: reduce` turns off entrances, the tray ageing loop, count-ups and the hand-off; content appears in its final state.
- The dashboard entrance plays once per visit, not on every navigation.
- `Forkcast3D` (three.js, lazy-loaded) draws the glossy 3D objects on the landing page and the login and signup stages: `fork`, `stack` (crates) and `bars` (forecast). It renders only while on screen and the tab is visible, draws one still frame under reduced motion, and falls back to the flat logo mark without WebGL.
  - All instances share one WebGL renderer, environment map and shader cache; each copies its frame into its own 2D canvas. Never give an instance its own renderer again: that froze the landing page on load.
  - The canvas is absolutely positioned inside its box, so its pixel size can't feed back into layout (an earlier version grew the canvases without end).
  - Materials are `MeshStandardMaterial` with low roughness, not `MeshPhysicalMaterial`.
- Landing sections reveal once on scroll (`data-reveal`), and the hero headline staggers in word by word.
- Landing signature moment: "A batch's life" (`BatchLife` in `LandingPage.tsx`), a sticky section where scrolling ages one example batch through Received → In date → Expiring → Use first, using the dashboard tray's colours. The stage names are buttons that scroll to that stage.
- The capability strip under the hero loops with CSS only, pauses on hover, and becomes a static wrapped list under reduced motion. The FAQ uses native `<details>` with an animated height where the browser supports `::details-content`.

## Components

- Buttons: `.btn-primary` (chocolate), `.btn-secondary` (outlined), `.btn-ghost`, `.btn-destructive` (coral). The `Button` component in `components/ui` wraps them. Minimum target 36px on desktop, 44px for station actions.
- Inputs: `.input-field` / `Input`; focus is a 2px chocolate ring. Errors use coral text and an icon, never colour alone.
- Badges: `badge-healthy`, `badge-warning`, `badge-critical`, tinted fills with a dot. The `Badge` component uses the same tints (biscuit / turmeric / coral pills); never white outlined chips, which can't be told apart.
- Workspace depth: the app area sits on `.app-backdrop` (a warm caramel glow from the top). Cards use `--surface-card-fill` (light at the top edge) and a two-layer `--shadow-card`. Primary buttons are a chocolate gradient, secondary a white-to-cream gradient. Table headers use `.fc-thead` (small caps, letter-spaced).
- Status colour carries meaning, not decoration: stat cards with a `statusDot` get a corner wash in that tone (`data-tone`), dashboard KPI rows get a left wash, and the expiry board column headers are tinted by urgency with solid count chips.
- Charts: chocolate line or bars with a caramel gradient, and a dark chocolate tooltip.
- `PageHeader` owns the page title, description, actions and `document.title` (`<Title> · Forkcast`).
- `StatCard` shows a label, a value and an optional status dot. No sparkline unless it's real data.
- `EmptyTray` is the illustration for empty, 403 and 404 states.
- `.fc-loader` (three rising tines) is the inline loading indicator; `.fc-skeleton` is for content placeholders.

## Accessibility

- Text contrast is at least 4.5:1 (3:1 for large display text).
- Every interactive element has a visible focus ring (`focus-visible`).
- Popovers and modals close with Escape; modals trap focus and return it on close.
- Status is never colour-only: tray cells carry a days-left label and the use-first cell has the fork icon.
