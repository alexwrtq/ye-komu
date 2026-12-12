# Imported application audit

Source: user-provided `ye-komu.zip`. Archive documentation describes the imported app; it
is reference material, not authorization to deploy, configure cloud services or contact Telegram.
Source files are imported into `frontend/`. Git history, node_modules and generated builds are
not copied. The original GPL-3.0-only license and attribution are preserved in frontend/LICENSE.
The earlier foundation is preserved in `docs/archive/foundation-before-react.zip`.

## Observed implementation

- React + TypeScript + Vite + Tailwind + TanStack Router, with Ukrainian UI.
- Routes: `/`, `/create`, `/match?id=...`, `/order?id=...`, `/helper`.
- Screens cover relative request creation, helper selection, visit progress, receipt, demo payment
  acknowledgement and review. There is no coordinator screen in the imported application.
- Default data source: browser localStorage (`yekomu.orders.v2`), synchronized through storage events.
- Optional original cloud path: Supabase database, Realtime and receipt storage. Not configured
  or tested by this import. This is separate from the planned Spring in-memory backend.
- Telegram profile comes from initDataUnsafe; no trusted server identity verification exists here.
- Helper directory, ratings, verification badges and distances are demo data, not live checks.
- The payment button sets paidAt; it does not perform a financial transaction.
- The optional Vercel webhook is not part of the local Spring application and is not deployed.

## Contract differences from the previous foundation

| Concern | Previous Java skeleton | Imported application |
| --- | --- | --- |
| Primary resource | HelpRequest / /api/requests | Order / proposed /api/orders |
| IDs | numeric | strings: UUID order, guest-/tg- relative, h-* helper |
| Roles | beneficiary, volunteer, coordinator | relative, helper |
| Categories | SHOPPING, TECHNOLOGY, COMPANIONSHIP, HOUSEHOLD | groceries, errands, tech, company |
| Lifecycle | OPEN -> ASSIGNED -> COMPLETED | open -> accepted -> on_the_way -> arrived -> done |
| Cancellation | OPEN or ASSIGNED | open or accepted only |
| Create fields | title, district, durationMinutes, beneficiaryId | category, address, preferredTime, comment |
| Extras | none | acceptedAt, arrivedAt, receipt, paidAt, review |
| Matching | skills/minutes/district formula | static HELPERS directory and manual selection |

Do not silently map unknown duration/district to fabricated values. The previous 60/30/10
matching formula cannot run on the current form without new inputs and helper eligibility data.

## Integration work

Use action endpoints for lifecycle changes, rather than trusting arbitrary Partial<Order>
patches or client-generated status timestamps. Derive requester identity on the server.
Preserve the local demo while the Java contract is implemented. A future Spring data mode
must not silently fall back to localStorage when an API request fails.

## Polish backlog identified in source inspection

- Loading, retry, empty and failure states for all mutations (including cancel/review/payment).
- Do not show successful optimistic writes before persistence succeeds; handle storage quota errors.
- Prevent simultaneous assignment of one helper to multiple active requests on the server.
- Replace static matches with server results; retain IDs compatible with helper profiles.
- Replace pseudo-distance/live/vetting claims with explicit demo labels until real data exists.
- Label receipt confirmation as demo-only; no real payment gateway exists.
- Allow pinch zoom; verify focus, modal keyboard behavior, touch targets and mobile layouts.
- Agree palette changes with the team: the imported UI contains green success accents.
- Verify direct route reloads in the packaged Spring app after SPA integration.
