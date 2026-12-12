<!-- OWNER: DEV 3; TASK: PR-01; STATUS: PARTIAL.
RESPONSIBILITIES: Refine product and demo claims around the imported relative/helper flow; DEPENDENCIES: frontend source and Java contracts.
ACCEPTANCE CRITERIA: accurate implementation status and actionable handoff. -->
# Product — Є кому

Relatives arrange everyday help for elderly family members in Zhytomyr. Helpers can accept a visit,
mark departure and arrival, upload a purchase receipt and finish. The relative sees progress,
acknowledges the demo reimbursement and leaves a review.

## Existing journey

Home -> create (groceries/errands/tech/company, address, preferred time, comment) -> select helper
or wait for acceptance -> track visit -> receipt for purchases -> completion -> review.
Cancellation is allowed before departure. No coordinator interface exists in this version.

## MVP backend scope

Server-owned orders and identities; atomic helper assignment; six-step lifecycle; receipt amount
and demo image storage in memory; one review per completed order; polling between demo clients.
No database, production login, real money transfer, geolocation or new matching inputs.

## TODO PR-01

- Finalize relative/helper personas and clear Ukrainian onboarding.
- Explain which ratings, verification badges, distances and data are fictional fixtures.
- Label receipt acknowledgement as simulated; current paidAt is not proof of a bank transfer.
- Keep SOS/contact interactions described accurately; do not imply monitored emergency dispatch.
- Agree final UI copy with DEV 2 and review flow rules with DEV 1 before API integration.
- Present a 90-second story around care for a relative and visible visit progress.
