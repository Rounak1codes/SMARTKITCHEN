<p>
  <img src="../frontend/assets/brand/logo-wordmark.svg" alt="KitchenIQ" height="48" />
</p>

# KitchenIQ Brand Usage Guide

## 1. Source of Truth

The single canonical brand mark lives at [`frontend/assets/brand/logo.svg`](../frontend/assets/brand/logo.svg) — an espresso rounded square containing a cream cooking pot with lid, handles, and three amber steam lines.

In React UI code, always import from [`frontend/src/components/ui/Logo.tsx`](../frontend/src/components/ui/Logo.tsx) (`KitchenIQLogo` and `KitchenIQLogoMark`). Never copy-paste inline SVG definitions elsewhere.

---

## 2. Color Palette

| Token | Hex | Role |
| :--- | :--- | :--- |
| Espresso Primary | `#7c4d2e` | Master icon background tile & primary interactive CTAs |
| Deep Espresso | `#3b2415` | `"Kitchen"` wordmark & primary text |
| Warm Cream | `#fbf3e8` | Pot silhouette, page backdrop base, dark-mode wordmark |
| Amber Steam | `#f5af65` | Rising steam paths in mark & dark-mode accents |
| Amber Gold | `#c9843f` | Gradient start for `"IQ"` (`#c9843f` -> `#7c4d2e`) |

---

## 3. Wordmark Typography

- **Font Family**: `Outfit` (bundled offline via `@fontsource/outfit`)
- **Weights**: `700` for `"Kitchen"` (`#3b2415`), `800` for `"IQ"` (`#c9843f` to `#7c4d2e` gradient)
- **Tracking**: `-0.02em` to `-0.03em`

---

## 4. Spacing, Sizing & Rules

- **Minimum Sizes**:
  - Browser favicons: `16px` (`favicon-16.png` / `favicon.ico`)
  - UI & Sidebar / Headers: `32px` minimum (`40px`–`48px` recommended on Auth & Splash screens)
- **Clear Space**: Maintain at least **1/4 (25%)** of the mark's width of empty breathing room on all four sides.
- **Aspect Ratio**: Always preserve `1:1` aspect ratio on the mark; never stretch, squash, rotate, or add drop-shadows that alter proportions.
- **No Recoloring**: Do not replace `#7c4d2e`, `#fbf3e8`, or `#f5af65` with unapproved colors.

---

## 5. Asset Variants

| File | Usage |
| :--- | :--- |
| `logo.svg` | Icon-only master vector (110×110 viewBox) |
| `logo-wordmark.svg` / `logo-light-bg.svg` | Full horizontal lockup for light/cream surfaces |
| `logo-dark-bg.svg` | Dark-surface lockup (lightened tile with `#fbf3e8` hairline rim & light wordmark) |
| `logo-mono.svg` | Single-color monochrome SVG for print reports and stamps |
| `favicon.svg`, `favicon.ico`, `favicon-16.png`, `favicon-32.png` | Browser tab & bookmark icons |
| `apple-touch-icon.png` | 180×180 iOS Home Screen icon |
| `icon-192.png`, `icon-512.png`, `icon-512-maskable.png` | PWA manifest icons (`icon-512-maskable.png` includes >=22% safe padding) |
| `og-image.png` | 1200×630 Open Graph / Twitter share card |
