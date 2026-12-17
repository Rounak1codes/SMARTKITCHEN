<p>
  <img src="../frontend/assets/brand/logo-wordmark.svg" alt="Forkcast" height="48" />
</p>

# Forkcast Brand Usage Guide

## 1. The mark

The mark lives at [`frontend/assets/brand/logo.svg`](../frontend/assets/brand/logo.svg): a forest-green rounded tile holding an ivory fork. Its four tines rise left to right like a small bar chart, and the tallest tine is coral. It means "the oldest batch goes out first" (the fork) and "demand, forecast ahead" (the rising bars).

In React code, import from [`frontend/src/components/ui/Logo.tsx`](../frontend/src/components/ui/Logo.tsx): `ForkcastLogoMark` for the icon, `ForkcastLogo` for the lockup. Don't paste the SVG inline anywhere else.

---

## 2. Palette

| Token | Hex | Role |
| :--- | :--- | :--- |
| `forest-600` | `#1F5A40` | Mark tile, primary buttons, links, focus rings |
| Rail | `#0F2A1F` | Sidebar rail, auth stage, dark lockup background |
| Ivory | `#F4F6EF` | Fork in the mark, text on forest |
| Canvas | `#EEF1EA` | Page background |
| `tray-900` (charcoal) | `#17201B` | Headings and body text |
| `coral-400` | `#F16C4B` | The fourth tine; "use first" batches |
| `turmeric-400` | `#E1A129` | Expiring within 7 days |

Full scales (50 to 950) for forest, tray, leaf, coral and turmeric are in [`frontend/tailwind.config.js`](../frontend/tailwind.config.js).

Coral is reserved: in the product it marks only the batch to use first and critical states. Don't use it for decoration.

---

## 3. Type

- **Display / wordmark**: Bricolage Grotesque Variable, bold, tracking about `-0.02em` (`@fontsource-variable/bricolage-grotesque`).
- **Body / UI**: Hanken Grotesk Variable (`@fontsource-variable/hanken-grotesk`).
- The wordmark is a single word, "Forkcast", in one colour (charcoal on light, ivory on dark).

---

## 4. Sizing and rules

- **Minimum sizes**: 16px for favicons; 28px in UI chrome; 40 to 48px on auth screens.
- **Clear space**: at least a quarter of the mark's width on every side.
- Keep the 1:1 ratio. Don't stretch, rotate, outline or add drop shadows.
- Don't recolour the tile or swap the coral tine to another colour. On one-colour print, use `logo-mono.svg`.

---

## 5. Asset files

| File | Use |
| :--- | :--- |
| `logo.svg` | Icon-only master (64×64 viewBox) |
| `logo-wordmark.svg` / `logo-light-bg.svg` | Horizontal lockup for light surfaces |
| `logo-dark-bg.svg` | Lockup for dark surfaces (ivory wordmark) |
| `logo-mono.svg` | Single-colour version for print and stamps |
| `favicon.svg`, `favicon.ico`, `favicon-16.png`, `favicon-32.png` | Browser tab icons |
| `apple-touch-icon.png` | 180×180 iOS home-screen icon |
| `icon-192.png`, `icon-512.png`, `icon-512-maskable.png` | PWA manifest icons (maskable has safe padding) |
| `og-image.png` | 1200×630 share card |

Copies used by the web app live in `frontend/public/`; the backend serves `frontend/assets/brand/`. Keep both in sync when the mark changes.
