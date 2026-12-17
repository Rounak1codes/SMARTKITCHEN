# Product

<!-- impeccable:product-schema 1 -->

## Platform

web

## Users

Inferred from README and the 2026-12-17 business plan (not interviewed):
- **Store staff** on a shared kitchen tablet or phone, often with wet or gloved hands, issuing stock and logging deliveries during service.
- **Kitchen managers** at a desk or office PC planning menus, checking forecasts and placing orders.
- **Administrators** who set up the organization, invite the team and review the audit log.

Customers are institutional kitchens: hostel messes, school and college canteens, corporate cafeterias and hospital kitchens. Restaurants are not the target.

## Product Purpose

Forkcast (formerly KitchenIQ / SmartKitchen) tracks every delivery as a batch with its own expiry date, tells staff which batch to use first (FEFO), forecasts what the kitchen will need, and suggests what to order and when. Success means fewer stockouts, less over-buying of perishables and less expired stock thrown away.

## Positioning

Batch-level stock plus FEFO pick lists mapped to storage bays, with per-ingredient demand forecasts (baseline, Ridge, Random Forest and Gradient Boosting compared per item) feeding reorder quantities. The name joins "fork" (food) and "forecast".

## Operating Context

Replaces paper registers and spreadsheets. Used during service (fast, glanceable, touch) and at planning time (tables, charts, CSV exports).

## Capabilities and Constraints

Routes: login, signup (new organization or invite code), dashboard, station home (staff), inventory, FEFO issuing, consumption, expiry alerts, wastage log, menu planning, forecasts, reorders, impact, reports, settings (team, invites, audit), 403 and 404 pages.
Roles: administrator, kitchen manager, store staff. Multi-tenant: each organization's data is isolated.
Stack: React 19, TypeScript, Vite, Tailwind 3, Recharts, lucide-react; FastAPI backend.
Theme: light only. The app clears any legacy dark-mode setting on load (`App.tsx`); there is no dark theme.
Internal identifiers (database names, Docker volume, `kitcheniq.db`, seed account emails) keep the old name so existing data and logins keep working.

## Brand Commitments

Name: **Forkcast** (confirmed by the user 2026-12-17). Palette: **cookies and cream** across the whole site (chocolate, cream, biscuit, with coral kept for "use first" and turmeric for expiring). The user said they don't like green (2026-12-17), so no green anywhere. A public landing page sits in front of login. Voice: practical, calm, trustworthy; no hype.

## Evidence on Hand

No customer testimonials, logos, prices or benchmarks. Do not invent statistics: every dashboard number must come from the API.

## Product Principles

1. The oldest batch goes out first: the UI should always point at what to use next.
2. Fast during service, thorough at planning time.
3. Real data only. Empty states over fake numbers.
4. Works on a shared tablet: big touch targets, readable at arm's length.

## Accessibility & Inclusion

Target WCAG 2.2 AA. Respect prefers-reduced-motion. Keep keyboard navigation and password-manager autofill working.
