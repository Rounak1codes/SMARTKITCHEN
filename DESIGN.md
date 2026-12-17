# Forkcast design system

The source of truth for tokens is [`frontend/tailwind.config.js`](frontend/tailwind.config.js) and the `:root` block in [`frontend/src/index.css`](frontend/src/index.css). This file explains the intent behind them.

## World: the seed tray

A store room is a seed tray. Every storage bay is a cell; every batch ages from sage (just received) to forest (settled) to turmeric (expiring this week). The batch that must go out first turns coral and carries a fork. The same visual runs through the login scene (`SeedTrayScene`), the dashboard (`StoreTray`), the empty and error states (`EmptyTray`) and the logo.

Mode: **Operate**. Staff open this at a goods-in counter or a store-room tablet, often in a hurry. Scanability and consistency beat decoration.

## Colour

| Role | Token | Hex |
| --- | --- | --- |
| Canvas (page) | `--surface-canvas` | `#EEF1EA` |
| Card surface | `surface-card` | `#FBFCF9` |
| Text | `tray-900` | `#17201B` |
| Secondary text | `tray-600` | `#515B52` (passes 4.5:1 on canvas) |
| Borders | `tray-200` | `#DEE3DA` |
| Primary action | `forest-600` | `#1F5A40`, hover `forest-700` |
| Rail (sidebar, auth stage) | n/a | `#0F2A1F` |
| Healthy | `leaf-*` / `forest-*` | |
| Expiring within 7 days | `turmeric-400` | `#E1A129` |
| Use first / critical | `coral-400`, text `coral-700` | `#F16C4B`, `#9C311A` |

Rules:
- Coral means "act on this now". Don't use it for decoration, charts that aren't about risk, or brand flourishes.
- Old Tailwind names (`neutral`, `slate`, `emerald`, `rose`, `amber`, `brand`, `accent`) are aliased onto the new scales so older markup still renders on-palette. Prefer the new names in new code.
- Light theme only.

## Type

- Display: **Bricolage Grotesque Variable** (`font-display`) for page titles, card titles, KPI numbers and the wordmark.
- Body: **Hanken Grotesk Variable** (`font-sans`) for everything else.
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
- The signature scene pauses when the tab is hidden and has a visible pause button.

## Components

- Buttons: `.btn-primary` (forest), `.btn-secondary` (outlined), `.btn-ghost`, `.btn-destructive` (coral). The `Button` component in `components/ui` wraps them. Minimum target 36px on desktop, 44px for station actions.
- Inputs: `.input-field` / `Input`; focus is a 2px forest ring. Errors use coral text and an icon, never colour alone.
- Badges: `badge-healthy`, `badge-warning`, `badge-critical`, tinted fills with a dot.
- `PageHeader` owns the page title, description, actions and `document.title` (`<Title> · Forkcast`).
- `StatCard` shows a label, a value and an optional status dot. No sparkline unless it's real data.
- `EmptyTray` is the illustration for empty, 403 and 404 states.
- `.fc-loader` (three rising tines) is the inline loading indicator; `.fc-skeleton` is for content placeholders.

## Accessibility

- Text contrast is at least 4.5:1 (3:1 for large display text).
- Every interactive element has a visible focus ring (`focus-visible`).
- Popovers and modals close with Escape; modals trap focus and return it on close.
- Status is never colour-only: tray cells carry a days-left label and the use-first cell has the fork icon.
